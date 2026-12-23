import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { ONE_TIME_PAYMENTS_CLAUSE, termsOfSalePage } from "@/app/policies/_lib/content";
import { legalPagePlainText } from "@/app/policies/_lib/document";

describe("terms of sale: payment terms as stated in quotation", () => {
  it("states payment terms are stated in each quotation, with no payment-first default and no 50/50 default", () => {
    const src = readFileSync(path.join(process.cwd(), "app/policies/_lib/content.ts"), "utf8");
    const start = src.indexOf("termsOfSalePage");
    const end = src.indexOf("export const warrantyPage", start);
    const terms = src.slice(start, end);
    // R5-FIX-1: the version value is derived from the document version
    // record, so assert the composed model value, not a source literal.
    expect(termsOfSalePage.meta.find((m) => m.label === "Version")?.value).toBe("1.4");
    expect(terms).toContain("Payment terms are stated in each quotation and confirmed before an order proceeds. No single default payment schedule applies to all orders.");
    expect(terms).toContain("**Payment terms:** payment timing, deposit (if any), and method are stated in your quotation and govern your order.");
    expect(terms).not.toContain("payment is due before ordering");
    expect(terms).not.toContain("Unless your quotation states approved credit terms");
    expect(terms).not.toContain("100% upfront");
    expect(terms).not.toContain("50% down");
    expect(terms).not.toContain("50% on delivery");
  });

  it("adds PayMongo as an online payment method and states one-time payments only (Stage 1, P-3, P-3b)", () => {
    const text = legalPagePlainText(termsOfSalePage);
    expect(text).toContain(
      "**Payment methods:** online payment in Philippine pesos (PHP) through PayMongo (by payment link or online checkout), bank transfer, check, or cash.",
    );
    expect(ONE_TIME_PAYMENTS_CLAUSE).toBe(
      "HACIEN accepts one-time payments only. HACIEN does not charge recurring or automatic payments, and there is no auto-renewal.",
    );
    expect(text).toContain(ONE_TIME_PAYMENTS_CLAUSE);
    expect(text).toContain("Prices are in **Philippine pesos (PHP)**, as shown on this website or stated on the quotation.");
    expect(text).toContain(
      "Refunds approved under this policy are issued within 15 business days of approval. Payments made through PayMongo are refunded to the original payment method where that method allows it; otherwise by bank transfer. The refund may take longer to appear, depending on the customer's bank or payment provider.",
    );
    expect(text).not.toContain("**Refunds, when due:** by bank transfer or check");
    expect(text).toContain("as the law requires");
  });
});
