import { describe, expect, it } from "vitest";

import {
  catalogueProducts,
  getProduct,
  getProductsByCategory,
  isLegacyCatalogueEntry,
  products,
  type Product,
} from "@/data/products";
import { chatCatalogueFromProducts, staticChatCatalogue } from "@/lib/ai/chat-catalogue";
import { buildSearchIndex, productSearchItems } from "@/lib/search-index";

/**
 * The Slice 0 census pins (build plan §4 Slice 0, §6): every existing reader
 * of the catalogue data file, and its Phase 0 behaviour for store SKUs.
 *
 * Pinned behaviour, per surface:
 * - Chat catalogue (chat cards): store SKUs EXCLUDED — legacy entries only.
 *   The store is a store SKU's only surfacing surface in Phase 0; no slice
 *   owns a chat change, and a priced SKU must never silently appear in a
 *   chat card.
 * - On-site search: store SKUs EXCLUDED — search items link to legacy
 *   /products URLs, which store SKUs do not have.
 * - Legacy /products + /product pages, sitemap, AI company knowledge, and
 *   the page-title inventory all read the `products` legacy view (entries
 *   with no `shelf`), so store SKUs are excluded at the data layer.
 * - `availability: "hidden"` entries carry a `shelf`, so they are excluded
 *   everywhere above by the same rule.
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

const legacy = makeProduct();
const storeSku = makeProduct({
  id: "TST-SKU-001",
  slug: "test-store-item",
  shelf: "products",
  priceState: "firm",
  availability: "orderable",
  priceCents: 123450,
});
const hiddenSku = makeProduct({
  id: "TST-SKU-002",
  slug: "test-hidden-item",
  shelf: "subscriptions",
  priceState: "firm",
  availability: "hidden",
  priceCents: 9900,
});
const fixtures: Product[] = [legacy, storeSku, hiddenSku];

describe("census pin — chat catalogue surfaces legacy entries only", () => {
  it("excludes every shelf-carrying entry, hidden included", () => {
    const entries = chatCatalogueFromProducts(fixtures);
    expect(entries.map((entry) => entry.slug)).toEqual(["test-item"]);
  });

  it("carries id, slug, and name only — never a price", () => {
    for (const entry of chatCatalogueFromProducts(fixtures)) {
      expect(Object.keys(entry).sort()).toEqual(["id", "name", "slug"]);
    }
  });

  it("the live static catalogue is exactly the legacy view", () => {
    const entries = staticChatCatalogue();
    expect(entries).toHaveLength(products.length);
    expect(entries.every((entry) => products.some((product) => product.slug === entry.slug))).toBe(
      true,
    );
  });
});

describe("census pin — on-site search indexes legacy entries only", () => {
  it("excludes every shelf-carrying entry, hidden included", () => {
    const items = productSearchItems(fixtures);
    expect(items.map((item) => item.href)).toEqual(["/products/computers-laptops/test-item"]);
  });

  it("the built index contains no store SKU", () => {
    const legacySlugs = new Set(products.map((product) => product.slug));
    const productItems = buildSearchIndex().filter((item) => item.group === "Products");
    expect(productItems.length).toBe(products.length);
    expect(
      productItems.every((item) => legacySlugs.has(item.href.split("/").pop() as string)),
    ).toBe(true);
  });
});

describe("census pin — the data layer's legacy view", () => {
  it("isLegacyCatalogueEntry keys off the absence of shelf", () => {
    expect(isLegacyCatalogueEntry(legacy)).toBe(true);
    expect(isLegacyCatalogueEntry(storeSku)).toBe(false);
    expect(isLegacyCatalogueEntry(hiddenSku)).toBe(false);
  });

  it("the exported legacy view carries no shelf entry", () => {
    expect(products.every((product) => product.shelf === undefined)).toBe(true);
    // The durable relationship, not a data-state length pin: every
    // shelf-carrying entry is absent from the legacy view, however many
    // real SKUs the catalogue later gains.
    const legacySlugs = new Set(products.map((product) => product.slug));
    expect(
      catalogueProducts
        .filter((product) => product.shelf !== undefined)
        .every((product) => !legacySlugs.has(product.slug)),
    ).toBe(true);
  });

  it("legacy accessors serve only legacy entries", () => {
    const first = products[0];
    expect(getProduct(first.slug)?.slug).toBe(first.slug);
    expect(
      getProductsByCategory(first.categorySlug).every(
        (product) => product.shelf === undefined,
      ),
    ).toBe(true);
  });
});
