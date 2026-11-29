/**
 * Session draft for the public quote-request form (F-D11-03).
 *
 * QuoteRequestForm keeps the visitor's nine field values in component
 * state and mirrors them to sessionStorage under this key, so a failed
 * submit, a step change, or a page reload never discards what the
 * visitor typed. The wizard step the visitor was on rides along in the
 * same record, so a reload also returns them to that step. So does the
 * moment the visitor started filling the form (formStartedAt): the
 * server rejects a submit that arrives less than 3 seconds after that
 * start, so a restore that brought back the fields and the step but
 * not the start would make the first post-reload submit restart the
 * clock and submit in the same gesture — always rejected. The draft
 * is tab-scoped (sessionStorage), holds only the form's own fields,
 * and is cleared on a successful submit. There is no TTL by design:
 * sessionStorage dies with the tab, and a successful submit clears
 * the draft immediately.
 *
 * The parser is strict on purpose: a stored value that is not a JSON
 * object of known string fields parses to null and the form starts
 * empty rather than trusting whatever is in storage.
 */

export const QUOTE_FORM_DRAFT_STORAGE_KEY = "hacien-quote-form-v1";

export const QUOTE_FORM_FIELDS = [
  "requirementType",
  "budgetRange",
  "timeline",
  "message",
  "name",
  "company",
  "email",
  "phone",
  "industry",
] as const;

export type QuoteFormField = (typeof QUOTE_FORM_FIELDS)[number];

export type QuoteFormValues = Record<QuoteFormField, string>;

/** Sanity bound for a stored draft field; form validation lives elsewhere. */
const MAX_DRAFT_FIELD_LENGTH = 10_000;

export function emptyQuoteFormValues(): QuoteFormValues {
  return {
    requirementType: "",
    budgetRange: "",
    timeline: "",
    message: "",
    name: "",
    company: "",
    email: "",
    phone: "",
    industry: "",
  };
}

export function isQuoteFormValuesEmpty(values: QuoteFormValues): boolean {
  return QUOTE_FORM_FIELDS.every((field) => values[field] === "");
}

/** A stored fill start is a Date.now() epoch-milliseconds value: a
 *  positive integer. Anything else — a string, zero, a negative, a
 *  fraction — is not a value this code wrote and reads as absent,
 *  never coerced. */
function isValidFormStartedAt(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

export function serializeQuoteFormDraft(
  values: QuoteFormValues,
  step: number = 1,
  formStartedAt?: number | null,
): string {
  const draft: Partial<QuoteFormValues> & { step: number; formStartedAt?: number } = {
    step: step === 2 ? 2 : 1,
  };
  for (const field of QUOTE_FORM_FIELDS) {
    draft[field] = values[field];
  }
  if (isValidFormStartedAt(formStartedAt)) {
    draft.formStartedAt = formStartedAt;
  }
  return JSON.stringify(draft);
}

/** The fill start stored beside the field values (see the header
 *  comment). A missing or invalid value reads as null — "no stored
 *  start" — and the caller falls back to starting the clock at
 *  restore time; it is never guessed or coerced. */
export function readQuoteFormDraftStartedAt(raw: string | null): number | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return null;
  }
  const startedAt = (parsed as Record<string, unknown>).formStartedAt;
  return isValidFormStartedAt(startedAt) ? startedAt : null;
}

/** The wizard step stored beside the field values; anything but the
 *  numbers 1 or 2 reads as "no stored step" and the form starts at 1. */
export function readQuoteFormDraftStep(raw: string | null): 1 | 2 | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return null;
  }
  const step = (parsed as Record<string, unknown>).step;
  return step === 1 || step === 2 ? step : null;
}

export function readQuoteFormDraft(raw: string | null): QuoteFormValues | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return null;
  }
  const record = parsed as Record<string, unknown>;
  const values = emptyQuoteFormValues();
  for (const field of QUOTE_FORM_FIELDS) {
    const value = record[field];
    if (value === undefined) continue;
    if (typeof value !== "string" || value.length > MAX_DRAFT_FIELD_LENGTH) {
      return null;
    }
    values[field] = value;
  }
  return values;
}
