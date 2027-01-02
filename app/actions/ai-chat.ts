"use server";

/** AI chat turn endpoint.
 *
 * One visitor message in, one assistant turn out. The heavy lifting —
 * knowledge, rules, field contract — lives in lib/ai; this action owns
 * the guards and the Anthropic call:
 *
 * - No ANTHROPIC_API_KEY, a failed bot check, a rate limit, or any
 *   API failure returns { fallback: true } and the UI switches to the
 *   guided steps. The chat is never a dead end.
 * - Cloudflare Turnstile is verified BEFORE the model is called: a
 *   client with no valid "gate pass" must present a fresh token, and
 *   a verified client receives a signed, IP-bound, 2-hour pass so
 *   later turns skip the check. There is no site-wide daily cap
 *   (owner decision, 2026-11-08) — the per-IP sliding window is the
 *   volume bound; it uses Upstash when configured and an in-memory
 *   store otherwise, the same pattern as send-inquiry.
 * - Model output is parsed and sanitized by lib/ai/intake before it
 *   reaches the visitor; readiness for the review card is computed
 *   server-side, never taken from the model's word.
 */

import { createHmac, timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { Ratelimit } from "@upstash/ratelimit";
import { catalogueEntriesFromErpItems, mergeChatCatalogue, staticChatCatalogue } from "@/lib/ai/chat-catalogue";
import { presentCatalogueTurn, type ChatProductRef } from "@/lib/ai/chat-product-cards";
import { buildAiChatSystemPrompt } from "@/lib/ai/knowledge";
import { screenAiReply } from "@/lib/ai/output-guard";
import { SCOPE_CLARIFY, SCOPE_REFUSAL, classifyUserTurn } from "@/lib/ai/scope";
import { buildTurnContext } from "@/lib/ai/turn-context";
import { isContentPlaceholder } from "@/lib/ai/lead";
import {
  intakeReady,
  isAiChatPath,
  isUsableIntakeValue,
  parseAiChatTurn,
  replyAsksVisitor,
  sanitizeIntakeFields,
  type AiChatPath,
  type AiChatTurn,
} from "@/lib/ai/intake";
import type { GuidedChatAnswers } from "@/lib/guided-chat/payloads";
import {
  validateAiDocument,
  documentHeaderMatches,
  formatAttachmentDataBlock,
  type AiDocumentMedia,
} from "@/lib/ai/document";
import { getClientIp } from "@/lib/security/client-ip";
import { verifyTrackLookupTurnstile } from "@/lib/security/track-lookup-guard";
import { redis } from "@/lib/redis/upstash";

const MODEL = process.env.ANTHROPIC_CHAT_MODEL || "claude-haiku-5-5";
const API_URL = "https://api.anthropic.com/v1/messages";
const MAX_HISTORY_TURNS = 20;
const MAX_CONVERSATION_MESSAGES = 40; // ~20 visitor turns, then the client wraps up
const MAX_MESSAGE_LENGTH = 2_000;
const IP_LIMIT_MAX = 20;
const IP_LIMIT_WINDOW_MS = 10 * 60_000; // 10 minutes
/** Document turns are far more expensive than a message: they get a
 *  tighter per-IP allowance. */
const DOC_IP_LIMIT_MAX = 5;
const MAX_DOCUMENT_TEXT_CHARS = 60_000;

export type AiChatClientMessage = { role: "user" | "assistant"; content: string };

export type AiChatActionResult =
  | { ok: true; turn: AiChatTurn; gatePass?: string }
  | {
      ok: false;
      fallback: true;
      reason:
        | "not-configured"
        | "rate-limited"
        | "verification-failed"
        | "turn-limit"
        | "api-error"
        | "bad-request"
        | "unreadable-file";
      gatePass?: string;
    };

// ── Guards ─────────────────────────────────────────────────────

const ipRateLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(IP_LIMIT_MAX, "10 m"),
      analytics: true,
      prefix: "@upstash/ratelimit/ai-chat-ip",
    })
  : null;

const ipMemoryMap = new Map<string, { count: number; resetAt: number }>();

async function ipAllowed(ip: string): Promise<boolean> {
  if (ipRateLimiter) {
    try {
      const result = await ipRateLimiter.limit(ip);
      return result.success;
    } catch (err) {
      console.warn("AI chat: Upstash rate limit failed, falling back to memory.", err);
    }
  }
  const now = Date.now();
  const entry = ipMemoryMap.get(ip);
  if (!entry || now > entry.resetAt) {
    ipMemoryMap.set(ip, { count: 1, resetAt: now + IP_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= IP_LIMIT_MAX) return false;
  entry.count++;
  return true;
}

const docIpRateLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(DOC_IP_LIMIT_MAX, "10 m"),
      analytics: true,
      prefix: "@upstash/ratelimit/ai-chat-doc-ip",
    })
  : null;

const docIpMemoryMap = new Map<string, { count: number; resetAt: number }>();

async function docIpAllowed(ip: string): Promise<boolean> {
  if (docIpRateLimiter) {
    try {
      const result = await docIpRateLimiter.limit(ip);
      return result.success;
    } catch (err) {
      console.warn("AI chat: Upstash doc rate limit failed, falling back to memory.", err);
    }
  }
  const now = Date.now();
  const entry = docIpMemoryMap.get(ip);
  if (!entry || now > entry.resetAt) {
    docIpMemoryMap.set(ip, { count: 1, resetAt: now + IP_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= DOC_IP_LIMIT_MAX) return false;
  entry.count++;
  return true;
}

// ── Turnstile gate ─────────────────────────────────────────────

/** The siteverify routine the track lookup already uses: no site key
 *  configured → open; secret missing → closed; otherwise a real
 *  Cloudflare verification of the presented token. */
const verifyTurnstile = verifyTrackLookupTurnstile;

const GATE_PASS_TTL_MS = 2 * 60 * 60_000;

function gateSecret(): string {
  return String(process.env.TURNSTILE_SECRET_KEY || "").trim();
}

/** Mint a signed pass after a successful verification: payload
 *  (visitor IP + expiry) plus an HMAC keyed by the Turnstile secret,
 *  which never leaves the server. Returns null when no pass can be
 *  minted (verification not configured — the gate is open anyway). */
function mintGatePass(ip: string): string | null {
  const secret = gateSecret();
  if (!secret || !String(process.env.TURNSTILE_SITE_KEY || "").trim()) return null;
  const payload = Buffer.from(
    JSON.stringify({ ip, exp: Date.now() + GATE_PASS_TTL_MS }),
    "utf8",
  ).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function gatePassValid(pass: string, ip: string): boolean {
  const secret = gateSecret();
  if (!secret) return false;
  const [payload, signature] = pass.split(".");
  if (!payload || !signature) return false;
  const expected = createHmac("sha256", secret).update(payload).digest("base64url");
  const given = Buffer.from(signature);
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      ip?: unknown;
      exp?: unknown;
    };
    return data.ip === ip && typeof data.exp === "number" && data.exp > Date.now();
  } catch {
    return false;
  }
}

/** The front gate, checked before any model call: a valid pass lets
 *  the turn straight through; otherwise a fresh Turnstile token must
 *  verify, and a new pass is minted for the rest of the visit. */
async function passGate(
  ip: string,
  input: { turnstileToken?: unknown; gatePass?: unknown },
): Promise<{ ok: true; freshPass?: string } | { ok: false }> {
  if (typeof input.gatePass === "string" && gatePassValid(input.gatePass, ip)) {
    return { ok: true };
  }
  const token = typeof input.turnstileToken === "string" ? input.turnstileToken : "";
  const verified = await verifyTurnstile(token);
  if (!verified.ok) return { ok: false };
  const freshPass = mintGatePass(ip);
  return freshPass ? { ok: true, freshPass } : { ok: true };
}

// ── Anthropic call ─────────────────────────────────────────────

/** The model answers through this forced tool call, so every reply
 *  arrives in the exact contract shape — no free-text parsing in the
 *  normal path. */
const CHAT_TURN_TOOL = {
  name: "chat_turn",
  description:
    "Record one assistant turn: the reply text the visitor reads, the intake path in progress, every intake field collected so far, and whether the intake is complete.",
  input_schema: {
    type: "object",
    properties: {
      reply: { type: "string", description: "What the visitor reads." },
      path: {
        type: ["string", "null"],
        enum: ["quote", "inquiry", "callback", null],
        description: "The intake path in progress, or null.",
      },
      fields: {
        type: "object",
        additionalProperties: { type: "string" },
        description: "Every intake field collected so far, by field id.",
      },
      readyToReview: {
        type: "boolean",
        description: "True only when all required fields for the path are collected.",
      },
      products: {
        type: "array",
        maxItems: 8,
        description:
          "Catalogue items to show as cards. Each ref is an id or slug from the catalogue. Do not repeat those names in reply. Omit, or pass [], when nothing in the catalogue applies. Never include a price, stock level, or lead time.",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            ref: { type: "string" },
            mention: {
              type: "string",
              description: "Optional phrase copied verbatim from reply. No price, stock, or lead time.",
            },
          },
          required: ["ref"],
        },
      },
      inputHint: {
        type: "string",
        description:
          "Optional short placeholder hint for the visitor's message box: one example of what to type next, at most 60 characters (for example 'e.g. Juan Dela Cruz' when asking their name, or 'e.g. Dec 15, Pasig City' when asking the delivery place and date). Omit when the next step needs no example. Never a price, stock level, or lead time.",
      },
    },
    required: ["reply", "path", "fields", "readyToReview"],
  },
} as const;

/** One attached document riding on the final user turn. Binary kinds
 *  (PDF, images) travel as base64 content blocks; plain text is
 *  inlined as a text block. The file itself is never stored. */
export type AiChatAttachment = {
  fileName: string;
  media: AiDocumentMedia;
  dataBase64?: string;
  text?: string;
};

type ClaudeContentBlock =
  | { type: "text"; text: string }
  | { type: "document"; source: { type: "base64"; media_type: string; data: string } }
  | { type: "image"; source: { type: "base64"; media_type: string; data: string } };

function toClaudeMessages(
  messages: AiChatClientMessage[],
  attachment?: AiChatAttachment,
): Array<{ role: string; content: string | ClaudeContentBlock[] }> {
  return messages.map((message, index) => {
    if (!attachment || index !== messages.length - 1 || message.role !== "user") {
      return { role: message.role, content: message.content };
    }
    const blocks: ClaudeContentBlock[] = [];
    if (attachment.media.kind === "pdf" && attachment.dataBase64) {
      blocks.push({
        type: "document",
        source: { type: "base64", media_type: attachment.media.mediaType, data: attachment.dataBase64 },
      });
    } else if (attachment.media.kind === "image" && attachment.dataBase64) {
      blocks.push({
        type: "image",
        source: { type: "base64", media_type: attachment.media.mediaType, data: attachment.dataBase64 },
      });
    } else if (attachment.media.kind === "text" && attachment.text) {
      // User-role data block only — never system. Delimited + injection
      // lines stripped; server-side intake/output guards stay authoritative.
      blocks.push({
        type: "text",
        text: formatAttachmentDataBlock(attachment.fileName, attachment.text),
      });
    }
    blocks.push({ type: "text", text: message.content });
    return { role: message.role, content: blocks };
  });
}

async function callClaude(
  apiKey: string,
  system: string,
  messages: AiChatClientMessage[],
  options?: { attachment?: AiChatAttachment },
): Promise<unknown> {
  const hasDocument = Boolean(options?.attachment);
  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODEL,
        // Document turns answer with a whole extracted item list.
        max_tokens: hasDocument ? 1600 : 800,
        system,
        messages: toClaudeMessages(messages, options?.attachment),
        tools: [CHAT_TURN_TOOL],
        tool_choice: { type: "tool", name: CHAT_TURN_TOOL.name },
      }),
      signal: AbortSignal.timeout(hasDocument ? 55_000 : 25_000),
    });
    if (!response.ok) {
      console.error("AI chat: Anthropic API error.", { status: response.status });
      return null;
    }
    const body = (await response.json().catch(() => null)) as {
      content?: Array<{ type?: string; text?: string; name?: string; input?: unknown }>;
      usage?: { input_tokens?: number; output_tokens?: number };
    } | null;
    // Token counts per call, so the real spend is visible in the
    // server logs from day one.
    console.info("AI chat: completion.", {
      model: MODEL,
      inputTokens: body?.usage?.input_tokens ?? null,
      outputTokens: body?.usage?.output_tokens ?? null,
    });
    const blocks = body?.content || [];
    const toolBlock = blocks.find(
      (block) => block.type === "tool_use" && block.name === CHAT_TURN_TOOL.name,
    );
    if (toolBlock) return toolBlock.input ?? null;
    // Defensive fallback: a text answer is parsed for the JSON contract.
    const text = blocks
      .filter((block) => block.type === "text" && typeof block.text === "string")
      .map((block) => block.text as string)
      .join("");
    return text || null;
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown";
    console.error("AI chat: Anthropic call failed.", {
      message: message.replace(/\bsk-ant-[A-Za-z0-9_-]+\b/g, "[redacted]"),
    });
    return null;
  }
}

// ── Public API ─────────────────────────────────────────────────

type ValidatedInput =
  | { ok: true; messages: AiChatClientMessage[]; path: AiChatPath | null; fields: GuidedChatAnswers }
  | { ok: false; result: AiChatActionResult };

/** Validate and normalize the conversation + intake state the client
 *  sent. Shared by the message action and the document action. */
function validateInput(input: { messages: unknown; path?: unknown; fields?: unknown }): ValidatedInput {
  if (!Array.isArray(input.messages) || input.messages.length === 0) {
    return { ok: false, result: { ok: false, fallback: true, reason: "bad-request" } };
  }
  if (input.messages.length > MAX_CONVERSATION_MESSAGES) {
    return { ok: false, result: { ok: false, fallback: true, reason: "turn-limit" } };
  }
  const messages: AiChatClientMessage[] = [];
  for (const raw of input.messages.slice(-MAX_HISTORY_TURNS)) {
    if (!raw || typeof raw !== "object") {
      return { ok: false, result: { ok: false, fallback: true, reason: "bad-request" } };
    }
    const { role, content } = raw as Record<string, unknown>;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") {
      return { ok: false, result: { ok: false, fallback: true, reason: "bad-request" } };
    }
    const trimmed = content.trim().slice(0, MAX_MESSAGE_LENGTH);
    if (trimmed) messages.push({ role, content: trimmed });
  }
  if (messages.length === 0 || messages[messages.length - 1].role !== "user") {
    return { ok: false, result: { ok: false, fallback: true, reason: "bad-request" } };
  }
  const path: AiChatPath | null = isAiChatPath(input.path) ? input.path : null;
  const fields: GuidedChatAnswers = path ? sanitizeIntakeFields(path, input.fields) : {};
  return { ok: true, messages, path, fields };
}

async function clientIp(): Promise<string> {
  try {
    return getClientIp(await headers());
  } catch {
    // Outside a request context (tests) — the IP guards key on "unknown".
    return "unknown";
  }
}

/** Run one guarded model turn: build the system prompt with the
 *  current intake state, call, retry once on a contract miss, and
 *  screen the reply before it reaches the visitor. */
async function runTurn(
  apiKey: string,
  validated: { messages: AiChatClientMessage[]; path: AiChatPath | null; fields: GuidedChatAnswers },
  attachment?: AiChatAttachment,
): Promise<AiChatActionResult> {
  const stateNote = `\n\n${buildTurnContext({
    path: validated.path,
    fields: validated.fields,
    latestUserText: validated.messages[validated.messages.length - 1]?.content || "",
    hasDocument: Boolean(attachment),
  })}`;
  const system = buildAiChatSystemPrompt() + stateNote;

  let turn = parseAiChatTurn(await callClaude(apiKey, system, validated.messages, { attachment }));
  if (!turn) {
    turn = parseAiChatTurn(await callClaude(apiKey, system, validated.messages, { attachment }));
  }
  if (!turn) return { ok: false, fallback: true, reason: "api-error" };

  const screened = screenAiReply(turn.reply);
  if (screened.flagged) {
    console.warn("AI chat: reply replaced by the output guard.");
  }
  const userMessage = validated.messages[validated.messages.length - 1]?.content ?? "";
  const pathOut = turn.path ?? validated.path;
  let fieldsOut: GuidedChatAnswers = {};
  if (pathOut) {
    // Always merge then sanitize for the outgoing path — a path switch
    // must still carry usable identity/contact from the prior path
    // (Bugbot Medium, PR #88 at 4027aba). sanitize drops fields the
    // new path does not collect.
    fieldsOut = sanitizeIntakeFields(
      pathOut,
      mergeFilled(pathOut, validated.fields, turn.fields),
    );
  }
  // A document turn's reply IS the extracted-requirements summary the
  // visitor is about to confirm (the client's confirm-the-list box
  // keys off the document having been read): the catalogue
  // presentation must not replace it with the card lead-in, or the
  // extracted requirements never reach the visitor (CTO review R1).
  const presented = screened.flagged || attachment
    ? { reply: screened.text, cards: [] }
    : presentCatalogueTurn({
        reply: screened.text,
        refs: turn.productRefs,
        catalogue: await catalogueForRefs(turn.productRefs),
        userMessage,
      });
  return {
    ok: true,
    turn: {
      reply: presented.reply,
      path: pathOut,
      fields: fieldsOut,
      readyToReview: pathOut ? intakeReady(pathOut, fieldsOut) && !replyAsksVisitor(presented.reply) : false,
      cards: presented.cards,
      productRefs: [],
      // A guard-replaced reply takes its hint down with it.
      inputHint: screened.flagged ? undefined : turn.inputHint,
    },
  };
}

/** Identity / contact fields the model must not overwrite once the
 *  visitor has given a usable value. Free-text need/details/message
 *  stay open so a document extract or a correction can refine them. */
const LOCKED_INTAKE_FIELDS = new Set([
  "email",
  "phone",
  "name",
  "tin",
  "company",
  "businessAddress",
  "businessType",
  "position",
]);

/** Merge model fields onto visitor-stored fields. A usable prior value
 *  on a locked identity field wins — after history scrolls away the
 *  model must not overwrite a real email/phone/name with a guess
 *  (Bugbot Medium, PR #88 at 9ac4fca). Empty or invalid prior values
 *  may still be filled/fixed. */
function mergeFilled(
  path: AiChatPath,
  prior: GuidedChatAnswers,
  incoming: GuidedChatAnswers,
): GuidedChatAnswers {
  const merged: GuidedChatAnswers = { ...prior };
  for (const [key, value] of Object.entries(incoming)) {
    if (!value.trim()) continue;
    // A placeholder is not a value: an incoming whole-value sentinel
    // for a content field counts as absent, so a later turn's
    // "<UNKNOWN>" can never overwrite a real earlier need/details/
    // message. need is deliberately NOT a locked field (a correction
    // must be able to refine it), so without this the sentinel walks
    // straight over the visitor's real text (LEAD-2026-000023).
    if (
      (key === "need" || key === "details" || key === "message") &&
      isContentPlaceholder(value)
    ) {
      continue;
    }
    const existing = prior[key] || "";
    if (LOCKED_INTAKE_FIELDS.has(key) && isUsableIntakeValue(key, existing, path)) continue;
    merged[key] = value;
  }
  return merged;
}

/** Static profiles first. ERP is consulted only for a ref those profiles
 *  do not already answer, and a failure leaves the static list in place. */
async function catalogueForRefs(refs: ChatProductRef[]) {
  const base = staticChatCatalogue();
  const unresolved = refs.some(
    (item) =>
      !base.some(
        (entry) =>
          entry.id.toLowerCase() === item.ref.toLowerCase() ||
          entry.slug.toLowerCase() === item.ref.toLowerCase(),
      ),
  );
  if (!unresolved) return base;
  try {
    const { listErpCatalog } = await import("@/lib/erp/ecommerce-client");
    const catalog = await listErpCatalog();
    return mergeChatCatalogue(base, catalogueEntriesFromErpItems(catalog.items));
  } catch {
    return base;
  }
}

export async function sendAiChatMessage(input: {
  messages: unknown;
  path?: unknown;
  fields?: unknown;
  turnstileToken?: unknown;
  gatePass?: unknown;
}): Promise<AiChatActionResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return { ok: false, fallback: true, reason: "not-configured" };

  const validated = validateInput(input);
  if (!validated.ok) return validated.result;

  const ip = await clientIp();
  if (!(await ipAllowed(ip))) return { ok: false, fallback: true, reason: "rate-limited" };
  const gate = await passGate(ip, input);
  if (!gate.ok) return { ok: false, fallback: true, reason: "verification-failed" };

  const latest = validated.messages[validated.messages.length - 1].content;
  const scope = classifyUserTurn(latest, validated.path);
  if (scope !== "in-scope") {
    // Keep prior readiness so a completed quote still shows the review
    // card after an off-topic, clarify, or injection turn (Bugbot Medium,
    // PR #88 at 4027aba). Clarify-first softens thin first messages
    // (owner, 2026-11-20); hard off-topic and injection still refuse.
    return {
      ok: true,
      gatePass: gate.freshPass,
      turn: {
        reply: scope === "clarify" ? SCOPE_CLARIFY : SCOPE_REFUSAL,
        path: validated.path,
        fields: validated.fields,
        readyToReview: validated.path ? intakeReady(validated.path, validated.fields) : false,
        cards: [],
        productRefs: [],
      },
    };
  }

  const result = await runTurn(apiKey, validated);
  return gate.freshPass ? { ...result, gatePass: gate.freshPass } : result;
}

/** One chat turn with a document attached. The file arrives as
 *  multipart form data (never base64 through the client), is read
 *  into memory, validated, and passed to the model as content blocks
 *  on the final user turn. It is never written to disk or stored. */
export async function sendAiChatDocument(formData: FormData): Promise<AiChatActionResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return { ok: false, fallback: true, reason: "not-configured" };

  const file = formData.get("document");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, fallback: true, reason: "bad-request" };
  }
  const check = validateAiDocument({
    fileName: file.name || "attachment",
    declaredType: file.type || "",
    size: file.size,
  });
  if (!check.ok) return { ok: false, fallback: true, reason: "bad-request" };

  let payload: {
    messages: unknown;
    path?: unknown;
    fields?: unknown;
    turnstileToken?: unknown;
    gatePass?: unknown;
  };
  try {
    payload = JSON.parse(String(formData.get("payload") || "")) as typeof payload;
  } catch {
    return { ok: false, fallback: true, reason: "bad-request" };
  }
  const validated = validateInput(payload);
  if (!validated.ok) return validated.result;

  const ip = await clientIp();
  if (!(await docIpAllowed(ip))) return { ok: false, fallback: true, reason: "rate-limited" };
  const gate = await passGate(ip, payload);
  if (!gate.ok) return { ok: false, fallback: true, reason: "verification-failed" };

  const latest = validated.messages[validated.messages.length - 1]?.content || "";
  if (classifyUserTurn(latest, validated.path) === "injection") {
    return {
      ok: true,
      gatePass: gate.freshPass,
      turn: {
        reply: SCOPE_REFUSAL,
        path: validated.path,
        fields: validated.fields,
        readyToReview: validated.path ? intakeReady(validated.path, validated.fields) : false,
        cards: [],
        productRefs: [],
      },
    };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const header = new Uint8Array(buffer.buffer, buffer.byteOffset, Math.min(12, buffer.length));
  if (!documentHeaderMatches(check.media, header)) {
    return { ok: false, fallback: true, reason: "unreadable-file" };
  }
  const attachment: AiChatAttachment =
    check.media.kind === "text"
      ? {
          fileName: file.name || "attachment.txt",
          media: check.media,
          text: buffer.toString("utf8").slice(0, MAX_DOCUMENT_TEXT_CHARS),
        }
      : {
          fileName: file.name || "attachment",
          media: check.media,
          dataBase64: buffer.toString("base64"),
        };

  const result = await runTurn(apiKey, validated, attachment);
  return gate.freshPass ? { ...result, gatePass: gate.freshPass } : result;
}
