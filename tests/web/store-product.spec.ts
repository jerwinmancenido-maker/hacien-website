import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import StoreProductPage, {
  dynamicParams,
  generateMetadata,
  generateStaticParams,
} from "@/app/store/[slug]/page";
import { EnquiryListProvider } from "@/components/EnquiryListProvider";
import { SpecRenderer } from "@/components/SpecRenderer";
import { products as legacyProducts, type StoreProduct } from "@/data/products";
import { getVisibleStoreProductBySlug } from "@/lib/store/catalogue";
import { validateSpec, type SurfaceSpec } from "@/lib/store/spec";
import { buildStoreProductMetadata, buildStoreProductSpec } from "@/lib/store/specs/store";

/**
 * Store Slice 2 pins (build plan §4 Slice 2, §6): the shelf-aware
 * product template at /store/[slug] is spec-described, renders every
 * Decision D case through PriceBlock, carries the Shelf-1 terms lines
 * (sourced per order, delivery, warranty — amendment G18) and the
 * Shelf-2 plan facts (publisher, terms, seats, renewals), keeps the
 * standing quotation route on every page, carries `noindex` until the
 * Slice 4 launch (amendment G4), and 404s at the route for any slug
 * that is not a visible store entry (amendment G17 — the selector-level
 * behaviour behind it is pinned in store-catalogue.spec.ts).
 */

function makeStoreProduct(overrides: Partial<StoreProduct> = {}): StoreProduct {
  return {
    id: "TST-SKU-001",
    slug: "test-store-item",
    categorySlug: "computers-laptops",
    name: "Test Store Item",
    shortDescription: "Short description.",
    longDescription: "Long description.",
    specs: ["Specification one"],
    technicalSpecs: [{ label: "Processor", value: "Fixture CPU" }],
    procurementNotes: "Procurement notes.",
    unit: "unit",
    availability: "orderable",
    purchaseMode: "rfq",
    currency: "PHP",
    fulfillmentType: "manual",
    inventoryPolicy: "rfq_required",
    sku: "TST-SKU-001",
    shelf: "products",
    priceState: "firm",
    priceCents: 123450,
    specSource: "supplier list A",
    ...overrides,
  };
}

const firmProduct = makeStoreProduct({
  id: "FIX-FIRM",
  slug: "fixture-firm-laptop",
  name: "Fixture Firm Laptop",
  priceCents: 123450,
});
const indicativeProduct = makeStoreProduct({
  id: "FIX-IND",
  slug: "fixture-indicative-server",
  name: "Fixture Indicative Server",
  priceState: "indicative",
  priceCents: 5000000,
});
const onQuotationProduct = makeStoreProduct({
  id: "FIX-ONQ",
  slug: "fixture-quoted-switch",
  name: "Fixture Quoted Switch",
  priceState: "on-quotation",
  priceCents: undefined,
});
const quoteOnlyProduct = makeStoreProduct({
  id: "FIX-QO",
  slug: "fixture-quotation-desk",
  name: "Fixture Quote Only Desk",
  availability: "quote-only",
  priceCents: 250000,
});
const consumptionPlan = makeStoreProduct({
  id: "FIX-CON",
  slug: "fixture-consumption-cloud",
  name: "Fixture Consumption Cloud",
  shelf: "subscriptions",
  billingShape: "consumption",
  priceState: "firm",
  priceCents: 99900,
});
const fixedPlan = makeStoreProduct({
  id: "FIX-PLAN",
  slug: "fixture-office-plan",
  name: "Fixture Office Plan",
  shelf: "subscriptions",
  billingShape: "fixed",
  priceState: "firm",
  priceCents: 125000,
  publisher: "Fixture Publisher",
  termOptions: ["Monthly", "Annual"],
  seats: { min: 5, max: 50, step: 5 },
  renewalBehaviour: "Renews on the chosen term unless cancelled before the renewal date.",
});

function render(spec: SurfaceSpec): string {
  // The root layout always mounts the enquiry-list provider (PriceBlock
  // renders the add button from Slice 3); specs render under it too.
  return renderToStaticMarkup(
    createElement(EnquiryListProvider, null, createElement(SpecRenderer, { spec })),
  );
}

describe("store product template spec (Slice 2)", () => {
  it("validates against the catalog for both shelves", () => {
    expect(validateSpec(buildStoreProductSpec(firmProduct))).toEqual([]);
    expect(validateSpec(buildStoreProductSpec(fixedPlan))).toEqual([]);
  });

  it("is the detail body plus the quotation band", () => {
    const names = buildStoreProductSpec(firmProduct).components.map((node) => node.name);
    expect(names).toEqual(["StoreProductDetail", "CTABand"]);
  });

  it("carries indexable metadata since the Slice 4 launch (G4, as launched)", () => {
    const metadata = buildStoreProductMetadata(firmProduct);
    expect(metadata.title).toBe("Fixture Firm Laptop");
    expect(metadata.robots).toBeUndefined();
    expect(metadata.alternates?.canonical).toContain("/store/fixture-firm-laptop");
  });
});

describe("store product template — Decision D cases", () => {
  it("firm: exact price, the Shelf-1 terms lines, and the quotation route", () => {
    const html = render(buildStoreProductSpec(firmProduct));
    expect(html).toContain("₱1,234.50");
    // G18: the sourced-per-order line sits alongside delivery + warranty.
    expect(html).toContain("Sourced per order");
    expect(html).toContain("We hold no stock");
    expect(html).toContain("Delivery timing is confirmed on the quotation");
    expect(html).toContain("Dead on arrival within 7 days");
    expect(html).toContain("handles the claim for you");
    // The standing quotation route, and the item's own facts.
    expect(html).toContain('href="/quote"');
    expect(html).toContain("Request a quotation");
    expect(html).toContain("SKU: TST-SKU-001");
    expect(html).toContain("Specification one");
    expect(html).toContain("Fixture CPU");
    // Slice 3: firm + orderable carries the enquiry-list button.
    expect(html).toContain("Add to enquiry list");
  });

  it("indicative: the price carries its exact label", () => {
    const html = render(buildStoreProductSpec(indicativeProduct));
    expect(html).toContain("₱50,000.00");
    expect(html).toContain("Indicative price — final price on quotation");
    expect(html).not.toContain("Add to enquiry list");
  });

  it("on-quotation: no price renders at all", () => {
    const html = render(buildStoreProductSpec(onQuotationProduct));
    expect(html).toContain("Price on quotation");
    expect(html).not.toContain("Add to enquiry list");
    expect(html).not.toContain("₱");
  });

  it("consumption: a stored price is never rendered (on-quotation treatment)", () => {
    const html = render(buildStoreProductSpec(consumptionPlan));
    expect(html).toContain("Price on quotation");
    expect(html).not.toContain("Add to enquiry list");
    expect(html).not.toContain("₱999.00");
    expect(html).not.toContain("₱");
  });

  it("quote-only + firm: the price treatment survives (only the Slice 3 button goes)", () => {
    const html = render(buildStoreProductSpec(quoteOnlyProduct));
    expect(html).toContain("₱2,500.00");
    expect(html).toContain('href="/quote"');
    // The button dimension: a quote-only entry is refused by Decision
    // B's selector even at a firm price — no button renders.
    expect(html).not.toContain("Add to enquiry list");
  });

  it("Shelf-2 plan: price, publisher, term selector, seats, and renewals", () => {
    const html = render(buildStoreProductSpec(fixedPlan));
    expect(html).toContain("₱1,250.00");
    expect(html).toContain("Fixture Publisher");
    expect(html).toContain("Billing term");
    expect(html).toContain("Monthly");
    expect(html).toContain("Annual");
    expect(html).toContain("5 to 50 seats, in steps of 5");
    expect(html).toContain("Renews on the chosen term unless cancelled before the renewal date.");
    // Slice 3: the firm fixed-shape plan is addable on the template too.
    expect(html).toContain("Add to enquiry list");
    // The Shelf-1 sourcing lines are not Shelf-2 copy.
    expect(html).not.toContain("We hold no stock");
  });

  it("store availability values are never rendered as visitor copy", () => {
    for (const fixture of [firmProduct, quoteOnlyProduct, fixedPlan]) {
      const html = render(buildStoreProductSpec(fixture));
      expect(html).not.toContain("orderable");
      expect(html).not.toContain("quote-only");
    }
  });
});

describe("the /store/[slug] route (G17)", () => {
  const NOT_FOUND = { digest: "NEXT_HTTP_ERROR_FALLBACK;404" };

  it("an unknown slug 404s in metadata and in the page", async () => {
    await expect(
      generateMetadata({ params: Promise.resolve({ slug: "no-such-store-item" }) }),
    ).rejects.toMatchObject(NOT_FOUND);
    await expect(
      StoreProductPage({ params: Promise.resolve({ slug: "no-such-store-item" }) }),
    ).rejects.toMatchObject(NOT_FOUND);
  });

  it("a legacy catalogue slug 404s — the store is the store entries' only surface", async () => {
    const legacySlug = legacyProducts[0].slug;
    await expect(
      generateMetadata({ params: Promise.resolve({ slug: legacySlug }) }),
    ).rejects.toMatchObject(NOT_FOUND);
    await expect(
      StoreProductPage({ params: Promise.resolve({ slug: legacySlug }) }),
    ).rejects.toMatchObject(NOT_FOUND);
  });

  it("the 404 is enforced at the router — static params, dynamicParams off", () => {
    // A merely dynamic route streams the app's loading shell first and
    // answers 200 with the not-found UI inside (a soft 404 — caught by
    // the Slice 2 live check). With the visible slugs as static params
    // and dynamicParams off, any other slug is a router-level 404.
    expect(dynamicParams).toBe(false);
    // Every static param resolves through the visibility selector
    // against the real catalogue (an empty list today — no store
    // entries are published yet — and exactly the visible slugs once
    // data lands).
    for (const param of generateStaticParams()) {
      expect(getVisibleStoreProductBySlug(param.slug)).toBeDefined();
    }
  });
});

describe("print posture for the new surfaces (PR #114 doctrine)", () => {
  it("the Slice 2 sources introduce no dark surface the census hunts", () => {
    const files = [
      "app/store/[slug]/page.tsx",
      "components/StoreProductDetail.tsx",
      "components/TermSelector.tsx",
    ];
    for (const file of files) {
      const source = readFileSync(path.join(process.cwd(), file), "utf8");
      expect(source, `${file} must not carry a dark hex surface`).not.toMatch(
        /bg-\[#[0-9A-Fa-f]{6}\]/,
      );
      expect(source, `${file} must not carry a dark palette surface`).not.toMatch(
        /bg-(?:slate|gray|zinc|neutral|stone)-(?:800|900|950)\b/,
      );
      expect(source, `${file} must not set a background image`).not.toContain("backgroundImage");
    }
  });
});

describe("no new trackers on store surfaces (G21)", () => {
  it("the Slice 2 sources reference no analytics or tracking tooling", () => {
    const files = [
      "app/store/[slug]/page.tsx",
      "components/StoreProductDetail.tsx",
      "components/TermSelector.tsx",
    ];
    const banned = ["gtag", "googletagmanager", "GA4", "posthog", "mixpanel", "plausible", "analytics"];
    for (const file of files) {
      const source = readFileSync(path.join(process.cwd(), file), "utf8");
      for (const token of banned) {
        expect(source, `${file} must not reference ${token}`).not.toContain(token);
      }
    }
  });
});
