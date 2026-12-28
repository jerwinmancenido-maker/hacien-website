/** Quote-lead checks. procurementType stays optional, as already decided.
 *  businessType, position, and businessAddress are optional too (owner
 *  decision, 2026-11-20) — when given they still travel in the Gateway
 *  payload; they must not block the review card.
 */

import type { GuidedChatAnswers } from "@/lib/guided-chat/payloads";

export const BUSINESS_TYPES = [
  "Private company",
  "Government agency or LGU",
  "School",
  "Sole proprietor",
] as const;

export type BusinessType = (typeof BUSINESS_TYPES)[number];

const TITLES = new Set(["mr", "mrs", "ms", "miss", "dr", "engr", "atty", "prof"]);

export const QUOTE_LEAD_LABELS: { id: string; label: string }[] = [
  { id: "businessType", label: "Business type" },
  { id: "position", label: "Position" },
  { id: "businessAddress", label: "Business address" },
  { id: "tin", label: "TIN (for the invoice)" },
  { id: "buyerReference", label: "RFQ or PR number" },
];

export function isCompletePersonName(value: string): boolean {
  const parts = value
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((raw) => ({ raw, name: raw.replace(/\./g, "") }))
    .filter(({ name }) => name && !TITLES.has(name.toLowerCase()));
  if (parts.length < 2) return false;
  // At least one full name word is required — initials alone
  // ("J. D.") are not a complete name.
  if (!parts.some(({ name }) => name.length >= 2)) return false;
  // A single letter in the middle is a middle initial, with or
  // without its period ("Juan C Dela Cruz"). At the first or last
  // position it counts only written as an initial, with the period
  // ("J. Dela Cruz", "Juan D.") — a bare edge letter ("Juan D",
  // "J Dela Cruz") does not (Bugbot, PR #88 at bd245d21 — the old
  // first/last length gate rejected initialled names outright).
  return parts.every(({ raw, name }, index) => {
    if (!/^[\p{L}][\p{L}'.-]{0,39}$/u.test(name)) return false;
    if (name.length >= 2) return true;
    const isEdge = index === 0 || index === parts.length - 1;
    return isEdge ? raw.includes(".") : true;
  });
}

export function isPhilippineMobile(value: string): boolean {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("63") && digits.length === 12) digits = `0${digits.slice(2)}`;
  else if (digits.startsWith("9") && digits.length === 10) digits = `0${digits}`;
  return /^09\d{9}$/.test(digits);
}

export function isTin(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  return digits.length === 9 || digits.length === 12;
}

/** Visitor placeholders for "no TIN" — treat as empty everywhere
 *  (readiness, usability, sanitize), never as a locked real value
 *  (Bugbot Medium at e14aa70). */
export function isTinPlaceholder(value: string): boolean {
  return /^(none|n\/?a|na|no tin|wala|not applicable|-+)$/i.test(value.trim());
}

/** Placeholder tokens standing in for real free-text content —
 *  "<UNKNOWN>", "n/a", "none", and their kin. A value counts as a
 *  placeholder only when the WHOLE trimmed value is the sentinel: a
 *  real sentence that merely contains the word "unknown" ("Brand
 *  unknown — any equivalent is fine") is content and must survive.
 *  Treat a placeholder as empty everywhere (sanitize, merge,
 *  readiness, submit validation), the same posture as
 *  isTinPlaceholder: the model once emitted "<UNKNOWN>" for an
 *  unfilled need and it passed every gate to the ERP as the
 *  customer's message (LEAD-2026-000023). */
export function isContentPlaceholder(value: string): boolean {
  // Trailing punctuation is stripped before matching: a sentinel
  // wearing a full stop or a bang ("<UNKNOWN>.", "Unknown.", "N/A!")
  // is the same non-answer (cold-review M1). The strip can only ever
  // expose a match when what remains IS a sentinel — a real sentence
  // ("We need 10 laptops.") never reduces to one.
  const trimmed = value.trim().replace(/[.!?,;:\s]+$/, "");
  return (
    /^<[^>]{1,40}>$/.test(trimmed) ||
    /^(unknown|n\/?a|none|not specified|not provided|-+)$/i.test(trimmed)
  );
}

export function isBusinessType(value: string): value is BusinessType {
  return (BUSINESS_TYPES as readonly string[]).includes(value);
}

export function normalizeBusinessType(value: string): BusinessType | "" {
  const trimmed = value.trim();
  if (isBusinessType(trimmed)) return trimmed;
  const text = trimmed.toLowerCase();
  if (!text) return "";
  // PhilGEPS is deliberately NOT a government marker: private bidders
  // register on PhilGEPS too, so a mere mention must not reclassify a
  // private buyer as government (which would force an RFQ/PR number).
  // "NGA" is a government marker ONLY as the standalone uppercase
  // acronym (checked case-sensitively on the original text) or as the
  // full phrase: the lowercase word "nga" is a Tagalog emphasis
  // particle ("private company nga po"), never an agency (Bugbot,
  // PR #88 at 68d0ff2).
  // Government markers run first so "government agency, not an NGO"
  // stays government. Affirmative NGO / non-government phrasing then
  // maps to private; "not an NGO" / "non-NGO" alone do not (Bugbot
  // Medium, PR #88 at cdaa1d4).
  const isNga = /\bNGA\b/.test(trimmed) || /national government agency/i.test(trimmed);
  if (
    isNga ||
    /(?<!non[\s-]?)(?<!non)\b(government|lgu|gocc|municipality|city hall|barangay|ahensya|gobyerno|munisipyo)\b/i.test(
      trimmed,
    )
  ) {
    return "Government agency or LGU";
  }
  if (/\b(non[\s-]?government|nongovernment)\b/i.test(trimmed)) {
    return "Private company";
  }
  if (/\bngo\b/i.test(trimmed) && !/\b(not\s+an?\s+ngo|non-?ngo)\b/i.test(trimmed)) {
    return "Private company";
  }
  if (/(school|university|college|academy|eskwela|paaralan)/.test(text)) return "School";
  if (/(sole|proprietor)/.test(text)) return "Sole proprietor";
  if (/(private company|private|corporate|bpo|corporation)/.test(text)) return "Private company";
  return "";
}

export function isGovernmentBuyer(value: string): boolean {
  return value.trim() === "Government agency or LGU";
}

const FILLED = ["company", "position", "businessAddress", "location", "need", "targetDate"] as const;
/** Optional lead fields: empty is fine; a present value must still be usable. */
const OPTIONAL_LEAD = ["businessType", "position", "businessAddress"] as const;

export function quoteLeadIssues(fields: GuidedChatAnswers): { missing: string[]; invalid: string[] } {
  const missing: string[] = [];
  const invalid: string[] = [];
  const required = [
    "need",
    "name",
    "company",
    "email",
    "phone",
    "location",
    "targetDate",
  ];
  for (const id of required) {
    const value = (fields[id] || "").trim();
    if (!value) {
      missing.push(id);
      continue;
    }
    if (id === "name" && !isCompletePersonName(value)) invalid.push(id);
    if (id === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) invalid.push(id);
    if (id === "phone" && !isPhilippineMobile(value)) invalid.push(id);
    if ((FILLED as readonly string[]).includes(id) && value.length < 2) invalid.push(id);
  }
  for (const id of OPTIONAL_LEAD) {
    const value = (fields[id] || "").trim();
    if (!value) continue;
    if (id === "businessType" && !isBusinessType(value)) invalid.push(id);
    if ((FILLED as readonly string[]).includes(id) && value.length < 2) invalid.push(id);
  }
  // The TIN is optional. A visitor without one often answers with a
  // placeholder ("none", "n/a", "wala") — the collected value can
  // never be cleared in-chat, so treating a placeholder as an invalid
  // TIN would block the quote review forever. Placeholders count as
  // "no TIN given"; a non-placeholder value must still be a real TIN.
  const tinRaw = (fields.tin || "").trim();
  const tin = isTinPlaceholder(tinRaw) ? "" : tinRaw;
  if (tin && !isTin(tin)) invalid.push("tin");
  // A placeholder in a required substance field is no answer at
  // all. It reads as filled in the loops above (non-empty, length
  // >= 2), so it is checked explicitly here, beside the TIN
  // placeholder rule: readiness must never pass on a sentinel
  // emitted for an unfilled field — need, company, location, or
  // targetDate alike (LEAD-2026-000023, cold-review M3). The
  // optional substance fields (position, businessAddress) are not
  // pushed to missing: they must not block the review card, a
  // placeholder there is simply no answer, and the sanitizer
  // already drops it on the AI path.
  for (const id of FILLED) {
    if (!required.includes(id)) continue;
    if (isContentPlaceholder(fields[id] || "") && !missing.includes(id)) {
      missing.push(id);
    }
  }
  // buyerReference is required only when the visitor gave a government
  // businessType — procurementType derivation never depends on
  // businessType being required (owner decision, 2026-11-20).
  if (isGovernmentBuyer(fields.businessType || "") && !(fields.buyerReference || "").trim()) {
    missing.push("buyerReference");
  }
  return { missing, invalid };
}

export function quoteLeadReady(fields: GuidedChatAnswers): boolean {
  const issues = quoteLeadIssues(fields);
  return issues.missing.length === 0 && issues.invalid.length === 0;
}
