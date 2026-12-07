import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { EnquiryListProvider } from "@/components/EnquiryListProvider";
import { SpecRenderer } from "@/components/SpecRenderer";
import sitemap from "@/app/sitemap";
import { metadata as enquiryListMetadata } from "@/app/store/enquiry-list/page";
import { metadata as storeIndexMetadata } from "@/app/store/page";
import { metadata as storeProductsMetadata } from "@/app/store/products/page";
import { metadata as storeSubscriptionsMetadata } from "@/app/store/subscriptions/page";
import { catalogueProducts, products as legacyProducts, type Product } from "@/data/products";
import { getVisibleStoreProductBySlug, storeCatalogue, visibleStoreProducts } from "@/lib/store/catalogue";
import { validateSpec, type SurfaceSpec } from "@/lib/store/spec";
import {
  buildEnquiryListSpec,
  buildHomeStoreSectionSpec,
  buildShelfListingSpec,
  buildStoreIndexSpec,
} from "@/lib/store/specs/store";

/**
 * Store Slice 1 pins (build plan §4 Slice 1, §6): the /store index and
 * the two shelf listings are spec-described, render only visible store
 * entries of the right shelf, render the Decision D price treatments,
 * and add no trackers or instrumentation (amendment G21). Cards
 * rendered UNLINKED through Slice 1 (amendment P1-8); from Slice 2
 * they link to the store product template — the linked contract is
 * pinned below. The pre-launch indexation posture (amendment G4:
 * `noindex` on every store route, no store route in the sitemap) was
 * replaced at the Slice 4 shell launch by the launch contract pinned
 * in the launch describe below.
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

  it("the index spec is hero + both shelf sections + the rules strip + the quotation band", () => {
    const names = buildStoreIndexSpec().components.map((node) => node.name);
    expect(names).toEqual(["PageHero", "ShelfSection", "ShelfSection", "StoreRulesStrip", "CTABand"]);
  });
});

describe("store pages with today's data (no store entries)", () => {
  it("the index renders both shelves' honest empty states, with the rules once, below them", () => {
    const html = render(buildStoreIndexSpec());
    expect(html).toContain("No products are listed yet");
    expect(html).toContain("No plans are listed yet");
    // Run 131, finding F2: the store-wide rules appear ONCE on the
    // index, in the quiet strip below both shelf sections — the
    // per-shelf rule sets and the hero rule cards are gone.
    const firmRule = "A firm price is the exact selling price for the item.";
    expect(html.split(firmRule)).toHaveLength(2);
    expect(html.indexOf(firmRule)).toBeGreaterThan(html.indexOf("No plans are listed yet"));
    expect(html).not.toContain("This shelf is display and enquiry only");
    expect(html).not.toContain("Firm means firm");
    // No prices exist to render, and no legacy catalogue entry leaks in.
    expect(html).not.toContain("₱");
    for (const legacy of legacyProducts.slice(0, 5)) {
      expect(html).not.toContain(legacy.name);
    }
  });

  it("each shelf listing renders its own empty state, with its rules below it", () => {
    const productsHtml = render(buildShelfListingSpec("products"));
    expect(productsHtml).toContain("No products are listed yet");
    // The shelf's rules sit below the listing/empty-state block, once.
    const firmRule = "A firm price is the exact selling price for the item.";
    expect(productsHtml.split(firmRule)).toHaveLength(2);
    expect(productsHtml.indexOf(firmRule)).toBeGreaterThan(
      productsHtml.indexOf("No products are listed yet"),
    );
    const subscriptionsHtml = render(buildShelfListingSpec("subscriptions"));
    expect(subscriptionsHtml).toContain("No plans are listed yet");
    const plansRule = "Plans are listed with the selling price per term, for enquiry.";
    expect(subscriptionsHtml.split(plansRule)).toHaveLength(2);
    expect(subscriptionsHtml.indexOf(plansRule)).toBeGreaterThan(
      subscriptionsHtml.indexOf("No plans are listed yet"),
    );
  });
});

describe("store pages with fixture entries", () => {
  const html = render(buildStoreIndexSpec(FIXTURES));

  it("renders the Decision D price treatments", () => {
    // firm → exact price
    expect(html).toContain("₱1,234.50");
    // indicative → price + the exact label
    expect(html).toContain("₱50,000.00");
    expect(html).toContain("Indicative price, final price on quotation");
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

describe("store routes at the Slice 4 shell launch (G4, as launched)", () => {
  it("the browse pages no longer carry noindex metadata", () => {
    for (const metadata of [storeIndexMetadata, storeProductsMetadata, storeSubscriptionsMetadata]) {
      expect(metadata.robots).toBeUndefined();
    }
  });

  it("the enquiry-list page keeps noindex — a personal utility page", () => {
    expect(enquiryListMetadata.robots).toEqual({ index: false, follow: false });
  });

  it("the sitemap carries exactly the browse routes at zero entries", () => {
    const urls = sitemap().map((entry) => entry.url);
    const storeUrls = urls.filter((url) => url.includes("/store")).sort();
    // The index and the two shelf routes are in; /store/enquiry-list
    // stays out, and the /store/[slug] generation rule emits nothing
    // while the catalogue holds no visible store entries — the rule
    // takes effect when entries exist.
    expect(storeUrls).toEqual([
      "https://haciensolutions.com/store",
      "https://haciensolutions.com/store/products",
      "https://haciensolutions.com/store/subscriptions",
    ]);
  });
});

describe("homepage store section (Slice 4)", () => {
  it("the section spec validates against the catalog", () => {
    expect(validateSpec(buildHomeStoreSectionSpec())).toEqual([]);
    expect(validateSpec(buildHomeStoreSectionSpec(FIXTURES))).toEqual([]);
  });

  it("the spec is heading + empty-state block + band — no ProductGrid at zero entries", () => {
    const names = buildHomeStoreSectionSpec([]).components.map((node) => node.name);
    expect(names).toEqual(["SectionHeading", "StoreEmptyState", "CTABand"]);
  });

  it("with entries the spec is heading + ProductGrid + band (plan §2)", () => {
    const names = buildHomeStoreSectionSpec(FIXTURES).components.map((node) => node.name);
    expect(names).toEqual(["SectionHeading", "ProductGrid", "CTABand"]);
  });

  it("renders the store's honest empty state and the routes out", () => {
    const html = render(buildHomeStoreSectionSpec([legacyEntry]));
    expect(html).toContain("The HACIEN store");
    expect(html).toContain("No products are listed yet");
    // Run 131, finding F2: no rule chips in the homepage section —
    // the store's rules live on the store surfaces only.
    expect(html).not.toContain("A firm price is the exact selling price for the item.");
    expect(html).not.toContain("Subscription plans are listed with the selling price per term");
    expect(html).toContain('href="/store"');
    expect(html).toContain("Visit the store");
    expect(html).toContain('href="/quote"');
    // No prices exist to render, and no legacy catalogue entry leaks in.
    expect(html).not.toContain("₱");
    for (const legacy of legacyProducts.slice(0, 5)) {
      expect(html).not.toContain(legacy.name);
    }
  });

  it("with entries the grid renders the visible entries and the empty copy goes", () => {
    const html = render(buildHomeStoreSectionSpec(FIXTURES));
    expect(html).toContain("Fixture Firm Laptop");
    expect(html).toContain("Fixture Office Plan");
    // The zero-entry claim must not survive into a populated store.
    expect(html).not.toContain("No products are listed yet");
    // Hidden and legacy entries never reach the grid.
    expect(html).not.toContain("Fixture Hidden Item");
    expect(html).not.toContain("Fixture Legacy Entry");
  });

  it("the section's visible copy fits the per-screen word budget (run 131, #1720)", () => {
    // Every visible string of the zero-entry section: the heading
    // (eyebrow, title, intro), the empty state's heading, text and
    // link labels, the closing band's title and description, and the
    // band's own button labels (rendered by CTABand itself, not the
    // spec). Ceiling: the Hallmark ~80-words-per-screen budget, stated
    // here as 90 to cover the section's fixed labels.
    const spec = buildHomeStoreSectionSpec([]);
    const [heading, emptyState, band] = spec.components;
    const props = (node: (typeof spec.components)[number]) =>
      node.properties as Record<string, unknown>;
    const strings: string[] = [
      props(heading).eyebrow as string,
      props(heading).title as string,
      props(heading).description as string,
      props(emptyState).emptyHeading as string,
      props(emptyState).emptyText as string,
      ...((props(emptyState).links as { label: string }[]).map((link) => link.label) ?? []),
      props(band).title as string,
      props(band).description as string,
      "Request a Quote",
      "Contact",
    ];
    const words = strings
      .join(" ")
      .split(/\s+/)
      .filter((word) => word.length > 0);
    expect(words.length).toBeLessThanOrEqual(90);
    // The trim keeps the honest content: sourced per order, anything
    // requestable as a quotation, products arriving as the catalogue
    // is published.
    expect(props(heading).description as string).toContain("sourced per order");
    expect(props(heading).description as string).toContain("requested as a formal quotation");
    expect(props(emptyState).emptyText as string).toContain("as the catalogue is published");
  });

  it("the section copy carries no prepaid or checkout wording (G14 sweep)", () => {
    const copy = JSON.stringify(buildHomeStoreSectionSpec()).toLowerCase();
    for (const banned of ["buy", "order now", "checkout", "pay", "payment", "in stock", "prepaid"]) {
      expect(copy, `home store section copy must not contain "${banned}"`).not.toContain(banned);
    }
  });
});

describe("store copy carries no em dashes (run 131, finding #1719)", () => {
  // The Hallmark copy gate: new store copy (Slices 0-4) uses commas,
  // periods and colons, never em dashes. The sweep covers the copy the
  // specs carry (rules, empty states, heroes, bands, the notice) at
  // zero entries and with fixtures, plus the rendered zero-entry
  // surfaces; component-internal cart prose is pinned by the enquiry
  // UI specs.
  it("no shipped store spec carries an em dash in its copy", () => {
    const specs = [
      buildStoreIndexSpec(),
      buildStoreIndexSpec(FIXTURES),
      buildShelfListingSpec("products"),
      buildShelfListingSpec("subscriptions"),
      buildShelfListingSpec("products", FIXTURES),
      buildEnquiryListSpec("test-key"),
      buildHomeStoreSectionSpec(),
      buildHomeStoreSectionSpec(FIXTURES),
    ];
    for (const spec of specs) {
      expect(JSON.stringify(spec), spec.surface).not.toContain("—");
    }
  });

  it("the rendered zero-entry store surfaces carry no em dash", () => {
    const specs = [
      buildStoreIndexSpec(),
      buildShelfListingSpec("products"),
      buildShelfListingSpec("subscriptions"),
      buildEnquiryListSpec("test-key"),
      buildHomeStoreSectionSpec(),
    ];
    for (const spec of specs) {
      expect(render(spec), spec.surface).not.toContain("—");
    }
  });
});

describe("zero-entry audit (Slice 4 shell launch, Decision 5)", () => {
  it("the served set — the static data file, this era — holds zero store entries", () => {
    // The catalogue-data audit over the served set, run at launch:
    // nothing carries a shelf, so nothing is priced and there is
    // nothing to revalidate. Products join later only through the
    // readiness gate (plan §4, Slice 4).
    expect(storeCatalogue(catalogueProducts)).toEqual([]);
    expect(visibleStoreProducts()).toEqual([]);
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
      "components/StoreEmptyState.tsx",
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
