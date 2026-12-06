import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { EnquiryListProvider } from "@/components/EnquiryListProvider";
import { SpecRenderer } from "@/components/SpecRenderer";
import sitemap from "@/app/sitemap";
import { metadata as storeIndexMetadata } from "@/app/store/page";
import { metadata as storeProductsMetadata } from "@/app/store/products/page";
import { metadata as storeSubscriptionsMetadata } from "@/app/store/subscriptions/page";
import { products as legacyProducts, type Product } from "@/data/products";
import { getVisibleStoreProductBySlug } from "@/lib/store/catalogue";
import { validateSpec, type SurfaceSpec } from "@/lib/store/spec";
import { buildShelfListingSpec, buildStoreIndexSpec } from "@/lib/store/specs/store";

/**
 * Store Slice 1 pins (build plan §4 Slice 1, §6): the /store index and
 * the two shelf listings are spec-described, render only visible store
 * entries of the right shelf, render the Decision D price treatments,
 * carry `noindex` and stay out of the sitemap until the Slice 4 launch
 * (amendment G4), and add no trackers or instrumentation (amendment
 * G21). Cards rendered UNLINKED through Slice 1 (amendment P1-8); from
 * Slice 2 they link to the store product template — the linked contract
 * is pinned below.
 */

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: "TST-001",
    slug: "test-item",
    categorySlug: "computers-laptops",
    name: "Test Item",
    shortDescription: "Short description.",
    longDescription: "Long description.",
    specs: [],
    technicalSpecs: [],
    procurementNotes: "Procurement notes.",
    unit: "unit",
    availability: "For quotation",
    purchaseMode: "rfq",
    currency: "PHP",
    fulfillmentType: "manual",
    inventoryPolicy: "rfq_required",
    ...overrides,
  };
}

function makeStoreProduct(overrides: Partial<Product> = {}): Product {
  return makeProduct({
    id: "TST-SKU-001",
    slug: "test-store-item",
    sku: "TST-SKU-001",
    shelf: "products",
    priceState: "firm",
    availability: "orderable",
    priceCents: 123450,
    specSource: "supplier list A",
    ...overrides,
  });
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
const hiddenProduct = makeStoreProduct({
  id: "FIX-HID",
  slug: "fixture-hidden-item",
  name: "Fixture Hidden Item",
  availability: "hidden",
  priceCents: 100,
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
});
const legacyEntry = makeProduct({ id: "FIX-LEG", slug: "fixture-legacy", name: "Fixture Legacy Entry" });

const FIXTURES: Product[] = [
  firmProduct,
  indicativeProduct,
  onQuotationProduct,
  quoteOnlyProduct,
  hiddenProduct,
  consumptionPlan,
  fixedPlan,
  legacyEntry,
];

function render(spec: SurfaceSpec): string {
  // The root layout always mounts the enquiry-list provider (PriceBlock
  // renders the add button from Slice 3); specs render under it too.
  return renderToStaticMarkup(
    createElement(EnquiryListProvider, null, createElement(SpecRenderer, { spec })),
  );
}

describe("store specs (Slice 1)", () => {
  it("every shipped store spec validates against the catalog", () => {
    expect(validateSpec(buildStoreIndexSpec())).toEqual([]);
    expect(validateSpec(buildShelfListingSpec("products"))).toEqual([]);
    expect(validateSpec(buildShelfListingSpec("subscriptions"))).toEqual([]);
    expect(validateSpec(buildStoreIndexSpec(FIXTURES))).toEqual([]);
  });

  it("the index spec is hero + both shelf sections + the quotation band", () => {
    const names = buildStoreIndexSpec().components.map((node) => node.name);
    expect(names).toEqual(["PageHero", "ShelfSection", "ShelfSection", "CTABand"]);
  });
});

describe("store pages with today's data (no store entries)", () => {
  it("the index renders both shelves' rules and their honest empty states", () => {
    const html = render(buildStoreIndexSpec());
    expect(html).toContain("No products are listed yet");
    expect(html).toContain("No plans are listed yet");
    expect(html).toContain("A firm price is the exact selling price for the item.");
    expect(html).toContain("This shelf is display and enquiry only");
    // No prices exist to render, and no legacy catalogue entry leaks in.
    expect(html).not.toContain("₱");
    for (const legacy of legacyProducts.slice(0, 5)) {
      expect(html).not.toContain(legacy.name);
    }
  });

  it("each shelf listing renders its own empty state", () => {
    expect(render(buildShelfListingSpec("products"))).toContain("No products are listed yet");
    expect(render(buildShelfListingSpec("subscriptions"))).toContain("No plans are listed yet");
  });
});

describe("store pages with fixture entries", () => {
  const html = render(buildStoreIndexSpec(FIXTURES));

  it("renders the Decision D price treatments", () => {
    // firm → exact price
    expect(html).toContain("₱1,234.50");
    // indicative → price + the exact label
    expect(html).toContain("₱50,000.00");
    expect(html).toContain("Indicative price — final price on quotation");
    // on-quotation → the words, no price
    expect(html).toContain("Price on quotation");
    // consumption → on-quotation treatment even with a stored price
    expect(html).not.toContain("₱999.00");
    // quote-only + firm → the price treatment survives (only the button goes, Slice 3)
    expect(html).toContain("₱2,500.00");
    // Shelf-2 fixed plan → price, publisher, terms
    expect(html).toContain("₱1,250.00");
    expect(html).toContain("Fixture Publisher");
    expect(html).toContain("Terms available: Monthly, Annual");
    // Slice 3 button dimension (Decision D via PriceBlock): exactly the
    // addable entries carry the button — the firm laptop and the fixed
    // plan. Indicative, on-quotation, consumption, and quote-only cards
    // carry none.
    expect(html.match(/Add to enquiry list/g)).toHaveLength(2);
  });

  it("hidden and legacy entries appear on no store surface", () => {
    expect(html).not.toContain("Fixture Hidden Item");
    expect(html).not.toContain("Fixture Legacy Entry");
    const productsHtml = render(buildShelfListingSpec("products", FIXTURES));
    const subscriptionsHtml = render(buildShelfListingSpec("subscriptions", FIXTURES));
    expect(productsHtml).not.toContain("Fixture Hidden Item");
    expect(subscriptionsHtml).not.toContain("Fixture Hidden Item");
  });

  it("shelf listings show only their own shelf", () => {
    const productsHtml = render(buildShelfListingSpec("products", FIXTURES));
    expect(productsHtml).toContain("Fixture Firm Laptop");
    expect(productsHtml).not.toContain("Fixture Office Plan");
    const subscriptionsHtml = render(buildShelfListingSpec("subscriptions", FIXTURES));
    expect(subscriptionsHtml).toContain("Fixture Office Plan");
    expect(subscriptionsHtml).not.toContain("Fixture Firm Laptop");
    // Each shelf's listing carries its own addable entry's button.
    expect(productsHtml).toContain("Add to enquiry list");
    expect(subscriptionsHtml).toContain("Add to enquiry list");
  });

  it("cards link to the store template — and every link resolves (Slice 2)", () => {
    // P1-8's unlinked posture lifts now that /store/[slug] exists: each
    // visible entry's card links to its template page, and the link
    // target resolves through the same selector the route uses — no
    // card ever points at a route that would 404.
    const visible = [firmProduct, indicativeProduct, onQuotationProduct, quoteOnlyProduct, consumptionPlan, fixedPlan];
    for (const fixture of visible) {
      expect(html).toContain(`href="/store/${fixture.slug}"`);
      expect(getVisibleStoreProductBySlug(fixture.slug, FIXTURES)).toBeDefined();
    }
    // Hidden and legacy entries render no card, hence no link.
    expect(html).not.toContain(`/store/${hiddenProduct.slug}`);
    expect(html).not.toContain(`/store/${legacyEntry.slug}`);
    expect(html).not.toContain(`/store/products/${firmProduct.slug}`);
    expect(html).not.toContain(`/store/subscriptions/${fixedPlan.slug}`);
  });

  it("the standing quotation route is present on the cards", () => {
    expect(html).toContain('href="/quote"');
    expect(html).toContain("Request a quotation");
  });

  it("store availability values are never rendered as visitor copy", () => {
    expect(html).not.toContain("orderable");
    expect(html).not.toContain("quote-only");
  });
});

describe("store routes stay unlisted until launch (G4)", () => {
  it("every store page carries noindex metadata", () => {
    for (const metadata of [storeIndexMetadata, storeProductsMetadata, storeSubscriptionsMetadata]) {
      expect(metadata.robots).toEqual({ index: false, follow: false });
    }
  });

  it("no store route appears in the sitemap", () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls.some((url) => url.includes("/store"))).toBe(false);
  });
});

describe("no new trackers on store surfaces (G21)", () => {
  it("the Slice 1 sources reference no analytics or tracking tooling", () => {
    const files = [
      "app/store/page.tsx",
      "app/store/products/page.tsx",
      "app/store/subscriptions/page.tsx",
      "lib/store/specs/store.ts",
      "components/PriceBlock.tsx",
      "components/StoreProductCard.tsx",
      "components/ShelfSection.tsx",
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
