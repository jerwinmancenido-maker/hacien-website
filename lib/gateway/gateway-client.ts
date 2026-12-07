import { createHash } from "node:crypto";

// ── Gateway configuration ──────────────────────────────────────
// Shared connection details for the HACIEN API Gateway (the ERP
// leads intake, connect-direct contract). Every call carries the
// Bearer API key from HACIEN_GATEWAY_API_KEY: server-side only, it
// never reaches a browser and is never logged.

export function getGatewayBaseUrl(): string {
  let url = (
    process.env.HACIEN_GATEWAY_API_URL ||
    process.env.HACIEN_API_PUBLIC_URL ||
    "http://localhost:4101/api/v1"
  ).replace(/\/+$/, "");

  if (!url.endsWith("/api/v1")) {
    url = `${url}/api/v1`;
  }
  return url;
}

export function getGatewayApiKey(): string | null {
  const key = process.env.HACIEN_GATEWAY_API_KEY?.trim();
  return key ? key : null;
}

export function getGatewayAuthHeaders(): { authorization: string } | null {
  const key = getGatewayApiKey();
  return key ? { authorization: `Bearer ${key}` } : null;
}

// ── Submission idempotency ─────────────────────────────────────
// The intake requires an Idempotency-Key per visitor submission and
// replays the first response when the same key arrives again. The
// website's senders rebuild the payload on every attempt of the same
// submission (the builders stamp a fresh submittedAt, the Turnstile
// token is single-use), so no client-held identifier survives a
// retry. The key is therefore derived from what does identify one
// submission: its content plus the fill's start stamp (formStartedAt,
// which every sender sets once per fill and deliberately keeps across
// retries). The same submission always derives the same key (a retry
// or a double-click replays instead of duplicating the lead); a new
// fill or any content change derives a different key (a fresh
// submission is a new lead, never a key conflict).

// Payload keys rebuilt on every attempt of the same submission; they
// do not identify the submission and never take part in its key.
const VOLATILE_PAYLOAD_KEYS = new Set(["submittedAt", "turnstileToken"]);

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((entry) => canonicalize(entry));
  }
  if (value && typeof value === "object") {
    const source = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(source).sort()) {
      if (source[key] === undefined) continue;
      sorted[key] = canonicalize(source[key]);
    }
    return sorted;
  }
  return value;
}

export function deriveSubmissionIdempotencyKey(
  submissionType: string,
  payload: Record<string, unknown>,
  fillStartedAt?: unknown,
): string {
  const stablePayload: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (!VOLATILE_PAYLOAD_KEYS.has(key)) {
      stablePayload[key] = value;
    }
  }
  const fillStamp =
    typeof fillStartedAt === "string" || typeof fillStartedAt === "number"
      ? String(fillStartedAt)
      : null;
  const canonical = JSON.stringify(
    canonicalize({ submissionType, fillStartedAt: fillStamp, payload: stablePayload }),
  );
  return `web-${createHash("sha256").update(canonical).digest("hex")}`;
}

// ── Lead tracking reads ────────────────────────────────────────

export type GatewayTracking = {
  referenceNumber?: string;
  status?: string;
  receivedAt?: string;
  message?: string;
  history?: unknown;
};

export type TimelineTracking = {
  events?: Array<{
    id?: string;
    title?: string;
    description?: string;
    reason?: string;
    nextAction?: string;
    occurredAt?: string;
    at?: string;
  }>;
};

/**
 * Read one lead's tracking + timeline from the Gateway. Returns null
 * when the reference is unknown, the Gateway is unreachable, or no
 * API key is configured (fail closed: no unauthenticated call).
 */
export async function fetchLeadTracking(referenceNumber: string) {
  const authHeaders = getGatewayAuthHeaders();
  if (!authHeaders) return null;

  const gatewayUrl = getGatewayBaseUrl();
  const signal = AbortSignal.timeout(3000);

  try {
    const [gatewayResponse, timelineResponse] = await Promise.all([
      fetch(
        `${gatewayUrl}/gateway/submissions/${encodeURIComponent(referenceNumber)}/tracking`,
        { cache: "no-store", signal, headers: authHeaders },
      ),
      fetch(
        `${gatewayUrl}/timeline/public/references/${encodeURIComponent(referenceNumber)}`,
        { cache: "no-store", signal, headers: authHeaders },
      ),
    ]);

    if (!gatewayResponse.ok) return null;

    const gateway = (await gatewayResponse.json()) as GatewayTracking;
    const timeline = timelineResponse.ok
      ? ((await timelineResponse.json()) as TimelineTracking)
      : { events: [] };

    return { gateway, timeline };
  } catch {
    // Do not log reference numbers or client identifiers.
    console.error("Unable to load public tracking reference");
    return null;
  }
}
