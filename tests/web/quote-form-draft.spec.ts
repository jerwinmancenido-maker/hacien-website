import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  QUOTE_FORM_DRAFT_STORAGE_KEY,
  QUOTE_FORM_FIELDS,
  emptyQuoteFormValues,
  isQuoteFormValuesEmpty,
  readQuoteFormDraft,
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

  it("guards handleSubmit against re-entry, not only the button (F-D11-04)", () => {
    expect(form).toContain("submittingRef");
  });

  it("keeps the payload construction unchanged (FormData, Quick RFQ)", () => {
    expect(form).toContain("new FormData(form)");
    expect(form).toContain('type: "Quick RFQ"');
    expect(form).toContain("sendInquiryEmail(payload)");
  });
});
