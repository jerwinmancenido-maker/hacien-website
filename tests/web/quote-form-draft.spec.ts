import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-real-ip": "203.0.113.8" }),
}));

import { sendInquiryEmail } from "@/app/actions/send-inquiry";
import {
  QUOTE_FORM_DRAFT_STORAGE_KEY,
  QUOTE_FORM_FIELDS,
  emptyQuoteFormValues,
  isQuoteFormValuesEmpty,
  readQuoteFormDraft,
  readQuoteFormDraftStep,
  serializeQuoteFormDraft,
  type QuoteFormValues,
} from "@/lib/quote-form-draft";

const filled: QuoteFormValues = {
  requirementType: "Hardware procurement",
  budgetRange: "PHP 50,000 - PHP 250,000",
  timeline: "Within 2-4 weeks",
  message: "Ten laptops for the office.",
  name: "Maria Santos",
  company: "Santos Trading",
  email: "maria@example.com",
  phone: "+63 900 000 0000",
  industry: "Retail",
};

describe("quote form draft store", () => {
  it("uses the hacien session-storage key family", () => {
    expect(QUOTE_FORM_DRAFT_STORAGE_KEY).toBe("hacien-quote-form-v1");
  });

  it("covers exactly the nine QuoteRequestForm fields", () => {
    expect(QUOTE_FORM_FIELDS).toEqual([
      "requirementType",
      "budgetRange",
      "timeline",
      "message",
      "name",
      "company",
      "email",
      "phone",
      "industry",
    ]);
    expect(Object.keys(emptyQuoteFormValues())).toEqual([...QUOTE_FORM_FIELDS]);
    expect(isQuoteFormValuesEmpty(emptyQuoteFormValues())).toBe(true);
    expect(isQuoteFormValuesEmpty(filled)).toBe(false);
  });

  it("round-trips a filled draft through serialize + read", () => {
    expect(readQuoteFormDraft(serializeQuoteFormDraft(filled))).toEqual(filled);
    expect(readQuoteFormDraft(serializeQuoteFormDraft(emptyQuoteFormValues()))).toEqual(
      emptyQuoteFormValues(),
    );
  });

  it("fills missing fields with empty strings and ignores unknown keys", () => {
    const raw = JSON.stringify({ name: "Maria Santos", turnstileToken: "secret-ish" });
    const parsed = readQuoteFormDraft(raw);
    expect(parsed).not.toBeNull();
    expect(parsed?.name).toBe("Maria Santos");
    expect(parsed?.email).toBe("");
    expect(Object.keys(parsed ?? {})).toEqual([...QUOTE_FORM_FIELDS]);
  });

  it("rejects malformed drafts", () => {
    expect(readQuoteFormDraft(null)).toBeNull();
    expect(readQuoteFormDraft("")).toBeNull();
    expect(readQuoteFormDraft("not-json")).toBeNull();
    expect(readQuoteFormDraft("[]")).toBeNull();
    expect(readQuoteFormDraft('"text"')).toBeNull();
    expect(readQuoteFormDraft(JSON.stringify({ name: 42 }))).toBeNull();
    expect(readQuoteFormDraft(JSON.stringify({ message: "x".repeat(10_001) }))).toBeNull();
  });

  it("round-trips the wizard step beside the field values", () => {
    expect(readQuoteFormDraftStep(serializeQuoteFormDraft(filled, 2))).toBe(2);
    expect(readQuoteFormDraftStep(serializeQuoteFormDraft(filled, 1))).toBe(1);
    expect(readQuoteFormDraftStep(serializeQuoteFormDraft(filled))).toBe(1);
    // The field parser treats the step key like any other unknown key.
    expect(readQuoteFormDraft(serializeQuoteFormDraft(filled, 2))).toEqual(filled);
  });

  it("reads a missing or malformed step as no stored step", () => {
    expect(readQuoteFormDraftStep(null)).toBeNull();
    expect(readQuoteFormDraftStep("")).toBeNull();
    expect(readQuoteFormDraftStep("not-json")).toBeNull();
    expect(readQuoteFormDraftStep("[]")).toBeNull();
    expect(readQuoteFormDraftStep(JSON.stringify({ step: 3 }))).toBeNull();
    expect(readQuoteFormDraftStep(JSON.stringify({ step: "2" }))).toBeNull();
    expect(readQuoteFormDraftStep(JSON.stringify({ name: "Maria Santos" }))).toBeNull();
  });
});

describe("QuoteRequestForm draft wiring (F-D11-03)", () => {
  const form = readFileSync(
    join(process.cwd(), "components/QuoteRequestForm.tsx"),
    "utf8",
  );

  it("keeps every field's value in component state", () => {
    for (const field of QUOTE_FORM_FIELDS) {
      expect(form).toContain(`value={values.${field}}`);
    }
    expect(form).toContain("QUOTE_FORM_DRAFT_STORAGE_KEY");
    expect(form).toContain("readQuoteFormDraft");
    expect(form).toContain("serializeQuoteFormDraft");
  });

  it("persists the draft to sessionStorage and clears it on success", () => {
    expect(form).toContain("window.sessionStorage.setItem");
    expect(form).toContain("window.sessionStorage.removeItem");
    expect(form).toContain("window.sessionStorage.getItem");
  });

  it("returns from a failed submit without discarding the step or the fields", () => {
    // The old behaviour reset the wizard to step 1 on Try again, remounting
    // every field empty. The values now live in state, and the step stays.
    expect(form).not.toContain('setStatus("idle"); setStep(1)');
  });

  it("carries no submit re-entry guard — that is F-D11-04 scope, excluded by Errands' ruling on PR #113", () => {
    expect(form).not.toContain("submittingRef");
  });

  it("cannot write or clear the draft before the mount restore has applied (R2 restore race)", () => {
    // The persist effect is gated on draftReady, which flips only in the
    // same batch as the restored values — or after storage was read and
    // found empty — so the mount sequence itself can never wipe a
    // stored draft with the empty initial state.
    expect(form).toContain("if (!draftReady) return;");
    expect(form).toContain("setDraftReady(true)");
  });

  it("stores and restores the wizard step with the draft (R2)", () => {
    expect(form).toContain("serializeQuoteFormDraft(values, step)");
    expect(form).toContain("readQuoteFormDraftStep");
    expect(form).toContain("setStep(restoredStep)");
  });

  it("keeps the original fill start across a failed submit (R2 retry timing)", () => {
    // resetFormTiming is called on the success path only; the error
    // path must not restart the minimum-fill-time clock, and the
    // remounted hidden timing input is re-populated from the record.
    expect(form.match(/resetFormTiming\(\);/g)).toHaveLength(1);
    expect(form).toContain(
      "startedAtInputRef.current.value = String(formStartedAtRef.current)",
    );
  });

  it("keeps the payload construction unchanged (FormData, Quick RFQ)", () => {
    expect(form).toContain("new FormData(form)");
    expect(form).toContain('type: "Quick RFQ"');
    expect(form).toContain("sendInquiryEmail(payload)");
  });
});

describe("send timing gate — the other half of the retry fix", () => {
  it("rejects a fresh form submitted within 3 seconds of its start", async () => {
    const result = await sendInquiryEmail({
      type: "Contact Inquiry",
      website: "",
      formStartedAt: String(Date.now()),
      inquiryType: "Privacy request",
      name: "Example Person",
      email: "fresh-timing@example.com",
      message: "Please send a copy of my data.",
    });
    expect(result.success).toBe(false);
    expect(result.error).toBe("Please review your message and try again.");
  });

  it("lets a carried start time through the timing gate (a retry is not a bot)", async () => {
    const result = await sendInquiryEmail({
      type: "Contact Inquiry",
      website: "",
      formStartedAt: String(Date.now() - 10_000),
      inquiryType: "Not a listed type",
      name: "Example Person",
      email: "retry-timing@example.com",
      message: "Hello.",
    });
    // Past the timing gate: this payload is rejected later, by
    // inquiry-type validation — proving the carried start was accepted.
    expect(result.success).toBe(false);
    expect(result.error).toBe("Please choose a valid inquiry type.");
  });
});
