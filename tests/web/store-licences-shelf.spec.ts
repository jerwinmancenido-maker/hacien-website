import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

/**
 * Stage 1, P-4d: the second shelf (renamed "1-year annual software
 * licences (one-time payment, manual renewal)") stays BUILT behind a flag
 * that is OFF in production. These specs switch the flag on so the built
 * shelf keeps its coverage; the OFF-state posture (no public mention,
 * redirect, sitemap absence) is pinned in store-pages.spec.ts and
 * public-surface-sweep.spec.ts against the real flag.
 */
vi.mock("server-only", () => ({}));
vi.mock("@/lib/store/flags", () => ({
  isAnnualLicencesShelfEnabled: () => true,
  SOFTWARE_LICENCES_SHELF_NAME: "1-year annual software licences (one-time payment, manual renewal)",
}));

import { EnquiryListProvider } from "@/components/EnquiryListProvider";
import { SpecRenderer } from "@/components/SpecRenderer";
import type { Product } from "@/data/products";
import { storeProductsForShelf, visibleStoreProducts } from "@/lib/store/catalogue";
import { validateSpec, type SurfaceSpec } from "@/lib/store/spec";
import { buildShelfListingSpec, buildStoreIndexSpec } from "@/lib/store/specs/store";

const base: Product = {
  id: "FIX-FIRM",
  slug: "fixture-firm-laptop",
  categorySlug: "computers-laptops",
  name: "Fixture Firm Laptop",
  shortDescription: "Short description.",
  longDescription: "Long description.",
  specs: [],
  technicalSpecs: [],
  procurementNotes: "Procurement notes.",
  unit: "unit",
  availability: "orderable",
  purchaseMode: "rfq",
  currency: "PHP",
  fulfillmentType: "manual",
  inventoryPolicy: "rfq_required",
  sku: "FIX-FIRM",
  shelf: "products",
  priceState: "firm",
  priceCents: 123450,
  specSource: "supplier list A",
};
const fixedPlan: Product = {
  ...base,
  id: "FIX-PLAN",
  slug: "fixture-office-plan",
  sku: "FIX-PLAN",
  name: "Fixture Office Plan",
  shelf: "subscriptions",
  billingShape: "fixed",
  priceCents: 125000,
  publisher: "Fixture Publisher",
  termOptions: ["Annual"],
};
const FIXTURES = [base, fixedPlan];

function render(spec: SurfaceSpec): string {
  return renderToStaticMarkup(
    createElement(EnquiryListProvider, null, createElement(SpecRenderer, { spec })),
  );
}

describe("the software licences shelf, switched on (P-4d)", () => {
  it("its entries become visible only with the flag on", () => {
    expect(visibleStoreProducts(FIXTURES).map((entry) => entry.slug)).toEqual([
      "fixture-firm-laptop",
      "fixture-office-plan",
    ]);
    expect(visibleStoreProducts(FIXTURES, false).map((entry) => entry.slug)).toEqual([
      "fixture-firm-laptop",
    ]);
    expect(storeProductsForShelf("subscriptions", FIXTURES).map((entry) => entry.slug)).toEqual([
      "fixture-office-plan",
    ]);
  });

  it("the index and the listing carry the renamed shelf with its price treatment", () => {
    expect(validateSpec(buildStoreIndexSpec(FIXTURES))).toEqual([]);
    const index = render(buildStoreIndexSpec(FIXTURES));
    expect(index).toContain("1-year annual software licences (one-time payment, manual renewal)");
    expect(index).toContain("₱1,250.00");
    expect(index).toContain("Fixture Publisher");
    expect(index.match(/Add to enquiry list/g)).toHaveLength(2);

    const listing = render(buildShelfListingSpec("subscriptions", FIXTURES));
    expect(listing).toContain("Fixture Office Plan");
    expect(listing).not.toContain("Fixture Firm Laptop");
    expect(listing).toContain("Renewal is manual: nothing renews or is charged automatically.");
  });

  it("the built shelf never uses the retired wording", () => {
    const html = [
      render(buildStoreIndexSpec(FIXTURES)),
      render(buildShelfListingSpec("subscriptions", FIXTURES)),
      render(buildShelfListingSpec("subscriptions")),
    ].join("\n");
    for (const phrase of [
      "Browse subscriptions",
      "Shelf 2",
      "Software & subscriptions",
      "No plans are listed yet",
      "software plans",
      "display and enquiry only",
      "shown for enquiry",
    ]) {
      expect(html).not.toContain(phrase);
    }
  });
});
