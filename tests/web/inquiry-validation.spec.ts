import { describe, expect, it } from "vitest";

import {
  buildCallbackPayload,
  buildInquiryPayload,
  buildQuotePayload,
} from "@/lib/guided-chat/payloads";
import type { QuoteRequirementInput } from "@/lib/quote-requirements";
import {
  INQUIRY_COMPOSED_FIELD_LENGTH_CAP,
  validateInquiryPayload,
} from "@/lib/validation/inquiry";

const META = {
  website: "",
  formStartedAt: String(Date.now() - 60_000),
  turnstileToken: "test-token",
};

const REQUIREMENT_BLOCK: QuoteRequirementInput = {
  categoryLabel: "Computers & Laptops",
  quantity: "25 units for the new office floor",
  brandPreference: "Dell or similar enterprise line",
  equivalentAccepted: "Yes, with equivalent warranty terms",
  deadline: "2026-12-01",
  deliveryLocation: "Ortigas Center, Pasig City",
  notes: "Include docking stations, monitors and three-year on-site warranty coverage.",
  fields: {
    "Screen size": "14 inch",
    Memory: "16 GB",
    Storage: "512 GB SSD",
  },
};

describe("validateInquiryPayload", () => {
  it("accepts a callback request, the flow that intentionally collects no email", () => {
    const payload = buildCallbackPayload(
      {
        name: "Example Person",
        phone: "+63 900 000 0000",
        bestTime: "Weekday mornings",
        topic: "Bulk pricing",
      },
      META,
    );
    expect(payload.email).toBe("");
    expect(validateInquiryPayload(payload)).toEqual({ ok: true });
  });

  it("still rejects a malformed email when a callback request carries one", () => {
    const payload = {
      type: "Callback Request",
      name: "Example Person",
      email: "not-an-email",
      phone: "+63 900 000 0000",
      message: "Please call me back.",
    };
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });

  it("still requires a valid email on every non-callback flow", () => {
    const payload = {
      type: "Contact Inquiry",
      name: "Example Person",
      email: "",
      message: "Hello.",
    };
    expect(validateInquiryPayload(payload)).toEqual({
      ok: false,
      error: "Please enter a valid email address.",
    });
  });

  it("accepts a quote whose composed requirement lines pass the single-field cap", () => {
    const payload = buildQuotePayload(
      {
        name: "Example Person",
        email: "buyer@example.com",
        need: "Office fit-out for a new floor",
      },
      [REQUIREMENT_BLOCK, REQUIREMENT_BLOCK, REQUIREMENT_BLOCK],
      META,
    );
    // The composed lines - not an original field - are what pass the cap.
    expect((payload.requirements as string).length).toBeGreaterThan(600);
    expect(validateInquiryPayload(payload)).toEqual({ ok: true });
  });

  it("rejects a quote payload whose free text is a placeholder sentinel (LEAD-2026-000023)", () => {
    const payload = buildQuotePayload(
      {
        name: "Example Person",
        email: "buyer@example.com",
        need: "<UNKNOWN>",
      },
      [],
      META,
    );
    // The builder mirrors the need into both notes and message; a
    // whole-value placeholder in either must fail the last website
    // gate before the Gateway.
    expect(payload.notes).toBe("<UNKNOWN>");
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });

  it("accepts a quote whose need is a real sentence containing the word unknown", () => {
    const payload = buildQuotePayload(
      {
        name: "Example Person",
        email: "buyer@example.com",
        need: "Brand unknown — any equivalent is fine",
      },
      [],
      META,
    );
    expect(validateInquiryPayload(payload)).toEqual({ ok: true });
  });

  it("rejects a quote payload whose free text is a punctuation-wearing sentinel (LEAD-2026-000023, M1)", () => {
    // The builder mirrors the need into notes and message; a sentinel
    // wearing trailing punctuation is the same non-answer and must
    // fail the last website gate just the same.
    for (const need of ["<UNKNOWN>.", "Unknown.", "N/A!"]) {
      const payload = buildQuotePayload(
        {
          name: "Example Person",
          email: "buyer@example.com",
          need,
        },
        [],
        META,
      );
      expect(validateInquiryPayload(payload).ok).toBe(false);
    }
  });

  it("accepts a store enquiry list whose spare notes are a placeholder but whose lines are real (LEAD-2026-000023, M2)", () => {
    // Mirrors buildEnquirySubmission (lib/store/enquiry-list.ts):
    // the product lines travel in `requirements` and the contact
    // notes are an optional extra — an "n/a" there must not lose
    // a real product-list lead.
    const payload = {
      type: "Universal RFQ Gateway Submission",
      website: "",
      formStartedAt: String(Date.now() - 60_000),
      turnstileToken: "test-token",
      name: "Example Person",
      company: "Example Trading",
      email: "buyer@example.com",
      phone: "09171234567",
      intakePath: "Store enquiry list",
      notes: "n/a",
      requirements:
        "1. Computers & Laptops — quantity/scope: 25 units for the new office floor",
      requirementCount: 1,
      sourceUrl: "/store/enquiry-list",
      submittedAt: new Date().toISOString(),
    };
    expect(validateInquiryPayload(payload)).toEqual({ ok: true });
  });

  it("accepts a quote whose blocks carry the substance even when its note is a placeholder (LEAD-2026-000023, M2)", () => {
    const payload = buildQuotePayload(
      {
        name: "Example Person",
        email: "buyer@example.com",
        need: "none",
      },
      [REQUIREMENT_BLOCK],
      META,
    );
    expect(payload.notes).toBe("none");
    expect(validateInquiryPayload(payload)).toEqual({ ok: true });
  });

  it("accepts an inquiry whose composed message passes the long-field cap", () => {
    const payload = buildInquiryPayload(
      {
        name: "Example Person",
        email: "buyer@example.com",
        need: "x".repeat(4_000),
        details: "y".repeat(500),
      },
      META,
    );
    // A max-length need answer composes, with its labels, past the cap.
    expect((payload.message as string).length).toBeGreaterThan(4_000);
    expect(validateInquiryPayload(payload)).toEqual({ ok: true });
  });

  it("still caps an original field on a flow whose message is composed", () => {
    const payload = buildInquiryPayload(
      {
        name: "Example Person",
        email: "buyer@example.com",
        company: "z".repeat(601),
        need: "New laptops",
      },
      META,
    );
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });

  it("still caps an original field on a quote payload", () => {
    const payload = buildQuotePayload(
      {
        name: "Example Person",
        email: "buyer@example.com",
        company: "c".repeat(601),
      },
      [],
      META,
    );
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });

  it("still caps the message a form sends as an original field", () => {
    const payload = {
      type: "Quick RFQ",
      name: "Example Person",
      email: "buyer@example.com",
      message: "m".repeat(4_001),
    };
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });
  it("rejects a composed message past the absolute ceiling, even on the real inquiry type", () => {
    // A raw POST wearing the exact builder type still cannot put an
    // unbounded field in front of the Gateway.
    const payload = {
      type: "Contact Inquiry",
      name: "Example Person",
      email: "buyer@example.com",
      message: "m".repeat(INQUIRY_COMPOSED_FIELD_LENGTH_CAP + 1),
    };
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });

  it("rejects composed quote requirements past the absolute ceiling", () => {
    const payload = buildQuotePayload(
      {
        name: "Example Person",
        email: "buyer@example.com",
        need: "Office fit-out for a new floor",
      },
      [REQUIREMENT_BLOCK],
      META,
    );
    payload.requirements = "r".repeat(INQUIRY_COMPOSED_FIELD_LENGTH_CAP + 1);
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });

  it("gives no composed-field exemption to a lookalike type string", () => {
    const payload = {
      type: "Bulk Contact Inquiry",
      name: "Example Person",
      email: "buyer@example.com",
      message: "m".repeat(4_001),
    };
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });

  it("gives no email exemption to a lookalike callback type string", () => {
    const payload = {
      type: "Callback Request Form",
      name: "Example Person",
      email: "",
      phone: "+63 900 000 0000",
      message: "Please call me back.",
    };
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });

  it("rejects a callback request that carries no phone number", () => {
    const payload = {
      type: "Callback Request",
      name: "Example Person",
    };
    expect(validateInquiryPayload(payload)).toEqual({
      ok: false,
      error: "Please enter a valid phone number.",
    });
  });

  it("rejects a callback request whose phone number is unusable", () => {
    const payload = buildCallbackPayload(
      {
        name: "Example Person",
        phone: "123",
        bestTime: "Weekday mornings",
        topic: "Bulk pricing",
      },
      META,
    );
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });

  it("accepts a callback request with a valid phone and no email", () => {
    const payload = {
      type: "Callback Request",
      name: "Example Person",
      email: "",
      phone: "+63 917 123 4567",
      message: "Please call me back at +63 917 123 4567.",
    };
    expect(validateInquiryPayload(payload)).toEqual({ ok: true });
  });

  it("rejects a non-string value on a content field", () => {
    const payload = buildInquiryPayload(
      {
        name: "Example Person",
        email: "buyer@example.com",
        need: "New laptops",
      },
      META,
    );
    payload.company = ["c".repeat(601)];
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });

  const quotePayload = () =>
    buildQuotePayload(
      {
        name: "Example Person",
        email: "buyer@example.com",
        need: "Office fit-out for a new floor",
      },
      [REQUIREMENT_BLOCK],
      META,
    );

  it("rejects an unbounded string riding in the requirementCount machine field", () => {
    // A machine-field name is not a route around the caps: the counter
    // must arrive as a number, so a raw POST cannot hide a 200 KB string
    // in it.
    const payload = quotePayload();
    payload.requirementCount = "x".repeat(200_000);
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });

  it("rejects a string in the requirementCount machine field", () => {
    const payload = quotePayload();
    payload.requirementCount = "1";
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });

  it("rejects a string in the attachmentSizeKb machine field", () => {
    const payload = quotePayload();
    payload.attachmentSizeKb = "245";
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });

  // Counter hardening (CTO note, 2026-11-28): requirementCount and
  // attachmentSizeKb are counts and sizes, so the per-key contract accepts
  // only non-negative integers - a negative or fractional number is as
  // unreadable as the wrong type. (A numeric string stays rejected too;
  // that case is pinned by the two string tests directly above.)
  it("accepts zero and a positive integer in the requirementCount machine field", () => {
    const zero = quotePayload();
    zero.requirementCount = 0;
    expect(validateInquiryPayload(zero)).toEqual({ ok: true });
    const positive = quotePayload();
    positive.requirementCount = 3;
    expect(validateInquiryPayload(positive)).toEqual({ ok: true });
  });

  it("accepts zero and a positive integer in the attachmentSizeKb machine field", () => {
    const zero = quotePayload();
    zero.attachmentSizeKb = 0;
    expect(validateInquiryPayload(zero)).toEqual({ ok: true });
    const positive = quotePayload();
    positive.attachmentSizeKb = 245;
    expect(validateInquiryPayload(positive)).toEqual({ ok: true });
  });

  it("rejects a negative integer in the requirementCount machine field", () => {
    const payload = quotePayload();
    payload.requirementCount = -1;
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });

  it("rejects a negative integer in the attachmentSizeKb machine field", () => {
    const payload = quotePayload();
    payload.attachmentSizeKb = -1;
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });

  it("rejects a non-integer number in the requirementCount machine field", () => {
    const payload = quotePayload();
    payload.requirementCount = 1.5;
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });

  it("rejects a non-integer number in the attachmentSizeKb machine field", () => {
    const payload = quotePayload();
    payload.attachmentSizeKb = 1.5;
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });

  it("rejects an object in the requirementCount machine field", () => {
    const payload = quotePayload();
    payload.requirementCount = { count: 1 };
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });

  it("rejects an object in the attachmentSizeKb machine field", () => {
    const payload = quotePayload();
    payload.attachmentSizeKb = { sizeKb: 245 };
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });

  it("rejects an array in the requirementCount machine field", () => {
    const payload = quotePayload();
    payload.requirementCount = [1];
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });

  it("rejects an array in the attachmentSizeKb machine field", () => {
    const payload = quotePayload();
    payload.attachmentSizeKb = [245];
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });

  it("rejects a string in the acceptsZeroCatalogProducts machine field", () => {
    const payload = quotePayload();
    payload.acceptsZeroCatalogProducts = "true";
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });

  it("rejects a non-array in the requirementBlocks machine field", () => {
    const payload = quotePayload();
    payload.requirementBlocks = "Computers & Laptops";
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });

  it("rejects an oversized requirementBlocks entry", () => {
    const payload = quotePayload();
    payload.requirementBlocks = [
      "x".repeat(INQUIRY_COMPOSED_FIELD_LENGTH_CAP + 1),
    ];
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });

  it("counts requirementBlocks sizes toward the absolute ceiling", () => {
    // Each entry is under the ceiling on its own; together they pass it.
    const payload = quotePayload();
    payload.requirementBlocks = ["a".repeat(60_000), "b".repeat(60_000)];
    expect(validateInquiryPayload(payload).ok).toBe(false);
  });

  it("accepts a real quote payload with an attachment, machine fields and all", () => {
    const payload = buildQuotePayload(
      {
        name: "Example Person",
        email: "buyer@example.com",
        need: "Office fit-out for a new floor",
        attachmentName: "BOQ.pdf",
        attachmentType: "application/pdf",
        attachmentSizeKb: "245",
      },
      [REQUIREMENT_BLOCK],
      META,
    );
    expect(payload.requirementCount).toBe(1);
    expect(payload.attachmentSizeKb).toBe(245);
    expect(payload.acceptsZeroCatalogProducts).toBe(true);
    expect(Array.isArray(payload.requirementBlocks)).toBe(true);
    expect(validateInquiryPayload(payload)).toEqual({ ok: true });
  });
});
