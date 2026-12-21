import { describe, expect, it } from "vitest";

import {
  catalogueProducts,
  normalizeProduct,
  type Product,
  type RawProduct,
} from "@/data/products";
import {
  canAddToEnquiryList,
  displayPrice,
  getVisibleStoreProductBySlug,
  isStoreProduct,
  storeCatalogue,
  storeProductsForShelf,
  visibleStoreProducts,
} from "@/lib/store/catalogue";
import { Price } from "@/lib/store/price";

/** Fixture factory: a legacy catalogue entry by default; store entries are
 *  built by overriding the Decision A fields. Fixtures only — the real
 *  catalogue carries no store entries in Phase 0 Slice 0. */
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

describe("Price", () => {
  it("formats centavos-exact peso strings with no float drift", () => {
    expect(Price.fromCentavos(0).format()).toBe("₱0.00");
    expect(Price.fromCentavos(5).format()).toBe("₱0.05");
    expect(Price.fromCentavos(50).format()).toBe("₱0.50");
    expect(Price.fromCentavos(999).format()).toBe("₱9.99");
    expect(Price.fromCentavos(123450).format()).toBe("₱1,234.50");
    expect(Price.fromCentavos(100000000).format()).toBe("₱1,000,000.00");
    expect(Price.fromCentavos(50_000_00).format()).toBe("₱50,000.00");
  });

  it("keeps the centavos and currency on the value", () => {
    const price = Price.fromCentavos(250);
    expect(price.centavos).toBe(250);
    expect(price.currency).toBe("PHP");
    expect(price.equals(Price.fromCentavos(250))).toBe(true);
    expect(price.equals(Price.fromCentavos(251))).toBe(false);
  });

  it("rejects values above Number.MAX_SAFE_INTEGER", () => {
    expect(() => Price.fromCentavos(Number.MAX_SAFE_INTEGER + 1)).toThrow();
  });

  it("rejects non-integer and negative centavos", () => {
    expect(() => Price.fromCentavos(10.5)).toThrow();
    expect(() => Price.fromCentavos(-1)).toThrow();
    expect(() => Price.fromCentavos(Number.NaN)).toThrow();
  });
});

describe("isStoreProduct", () => {
  it("accepts a complete store entry", () => {
    expect(isStoreProduct(makeStoreProduct())).toBe(true);
    expect(
      isStoreProduct(makeStoreProduct({ shelf: "subscriptions", billingShape: "fixed" })),
    ).toBe(true);
    expect(
      isStoreProduct(makeStoreProduct({ shelf: "subscriptions", billingShape: "consumption" })),
    ).toBe(true);
  });

  it("rejects a subscriptions entry with no billingShape — malformed, fails closed", () => {
    // billingShape is a required companion on the subscriptions shelf: an
    // absent one must NOT read as fixed-shape (most restrictive wins), so
    // the entry is not a store product and renders on no store surface.
    expect(isStoreProduct(makeStoreProduct({ shelf: "subscriptions" }))).toBe(false);
    expect(
      isStoreProduct(makeStoreProduct({ shelf: "subscriptions", billingShape: undefined })),
    ).toBe(false);
  });

  it("rejects legacy entries and incomplete shelf entries", () => {
    expect(isStoreProduct(makeProduct())).toBe(false);
    // Shelf without the required companions is not a store entry: it must
    // render nowhere until the data is completed (Slice 4 audit catches it).
    expect(isStoreProduct(makeProduct({ shelf: "products" }))).toBe(false);
    expect(
      isStoreProduct(makeProduct({ shelf: "products", priceState: "firm" })),
    ).toBe(false);
    expect(
      isStoreProduct(
        makeProduct({
          shelf: "products",
          priceState: "firm",
          availability: "For quotation",
        }),
      ),
    ).toBe(false);
  });
});

describe("store selectors", () => {
  const legacy = makeProduct();
  const firm = makeStoreProduct();
  const plan = makeStoreProduct({
    id: "TST-SKU-002",
    slug: "test-plan",
    shelf: "subscriptions",
    billingShape: "fixed",
  });
  const hidden = makeStoreProduct({
    id: "TST-SKU-003",
    slug: "test-hidden",
    availability: "hidden",
  });
  const incomplete = makeProduct({ id: "TST-BAD", slug: "test-bad", shelf: "products" });
  const malformedPlan = makeStoreProduct({
    id: "TST-SKU-004",
    slug: "test-malformed-plan",
    shelf: "subscriptions",
    // billingShape absent — malformed on this shelf, renders nowhere.
  });
  const list: Product[] = [legacy, firm, plan, hidden, incomplete, malformedPlan];

  it("storeCatalogue returns only complete shelf entries, hidden included", () => {
    expect(storeCatalogue(list).map((entry) => entry.slug)).toEqual([
      "test-store-item",
      "test-plan",
      "test-hidden",
    ]);
  });

  it("visibleStoreProducts excludes hidden entries, and the second shelf while its flag is off (P-4d)", () => {
    expect(visibleStoreProducts(list).map((entry) => entry.slug)).toEqual(["test-store-item"]);
    expect(visibleStoreProducts(list, true).map((entry) => entry.slug)).toEqual([
      "test-store-item",
      "test-plan",
    ]);
  });

  it("storeProductsForShelf partitions by shelf and stays visible-only", () => {
    expect(storeProductsForShelf("products", list).map((entry) => entry.slug)).toEqual([
      "test-store-item",
    ]);
    // The second shelf is off: nothing on it is visible (its ON state
    // is pinned in store-licences-shelf.spec.ts).
    expect(storeProductsForShelf("subscriptions", list).map((entry) => entry.slug)).toEqual([]);
  });

  it("a subscriptions entry with no billingShape appears on no store surface", () => {
    expect(storeCatalogue(list).map((entry) => entry.slug)).not.toContain("test-malformed-plan");
    expect(visibleStoreProducts(list).map((entry) => entry.slug)).not.toContain(
      "test-malformed-plan",
    );
    expect(storeProductsForShelf("subscriptions", list).map((entry) => entry.slug)).not.toContain(
      "test-malformed-plan",
    );
    expect(getVisibleStoreProductBySlug("test-malformed-plan", list)).toBeUndefined();
  });

  it("slugs are unique across all visible store entries, within and across shelves", () => {
    // getVisibleStoreProductBySlug is find-first and shelf-blind, and the
    // Slice 2 cards link by slug alone — a duplicate slug would route a
    // visitor to the wrong product. This pin runs against the real
    // catalogue: it passes trivially while the store catalogue is empty
    // and fails loudly the day data lands with a collision.
    const slugs = visibleStoreProducts(catalogueProducts).map((entry) => entry.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("getVisibleStoreProductBySlug finds visible entries only", () => {
    expect(getVisibleStoreProductBySlug("test-store-item", list)?.slug).toBe(
      "test-store-item",
    );
    expect(getVisibleStoreProductBySlug("test-hidden", list)).toBeUndefined();
    expect(getVisibleStoreProductBySlug("test-item", list)).toBeUndefined();
    expect(getVisibleStoreProductBySlug("no-such-slug", list)).toBeUndefined();
  });
});

describe("canAddToEnquiryList — the Decision D button rule", () => {
  it("allows only firm + orderable + fixed-shape store entries", () => {
    expect(canAddToEnquiryList(makeStoreProduct())).toBe(true);
    expect(
      canAddToEnquiryList(makeStoreProduct({ shelf: "subscriptions", billingShape: "fixed" })),
    ).toBe(true);
  });

  it("refuses consumption items at the selector level, whatever their priceState", () => {
    expect(canAddToEnquiryList(makeStoreProduct({ billingShape: "consumption" }))).toBe(false);
    expect(
      canAddToEnquiryList(
        makeStoreProduct({ billingShape: "consumption", priceState: "on-quotation" }),
      ),
    ).toBe(false);
  });

  it("refuses quote-only and hidden entries (most restrictive wins)", () => {
    expect(canAddToEnquiryList(makeStoreProduct({ availability: "quote-only" }))).toBe(false);
    expect(canAddToEnquiryList(makeStoreProduct({ availability: "hidden" }))).toBe(false);
  });

  it("refuses indicative and on-quotation entries — no button, quotation route only", () => {
    expect(canAddToEnquiryList(makeStoreProduct({ priceState: "indicative" }))).toBe(false);
    expect(
      canAddToEnquiryList(makeStoreProduct({ priceState: "on-quotation", priceCents: undefined })),
    ).toBe(false);
  });

  it("refuses a subscriptions entry with no billingShape", () => {
    expect(canAddToEnquiryList(makeStoreProduct({ shelf: "subscriptions" }))).toBe(false);
  });

  it("refuses legacy entries", () => {
    expect(canAddToEnquiryList(makeProduct({ priceCents: 100 }))).toBe(false);
  });

  it("refuses a firm entry with no stored price — no button without a price", () => {
    expect(canAddToEnquiryList(makeStoreProduct({ priceCents: undefined }))).toBe(false);
  });

  it("refuses a firm entry with a negative stored price", () => {
    expect(canAddToEnquiryList(makeStoreProduct({ priceCents: -500 }))).toBe(false);
  });

  it("refuses a firm entry with a non-integer stored price (pesos/centavos slip)", () => {
    expect(canAddToEnquiryList(makeStoreProduct({ priceCents: 1999.5 }))).toBe(false);
  });

  it("refuses a firm entry with a stored price above Number.MAX_SAFE_INTEGER — never throws on stored data", () => {
    const entry = makeStoreProduct({ priceCents: Number.MAX_SAFE_INTEGER + 1 });
    expect(() => canAddToEnquiryList(entry)).not.toThrow();
    expect(canAddToEnquiryList(entry)).toBe(false);
  });

  it("refuses a firm entry with a NaN stored price — never throws on stored data", () => {
    const entry = makeStoreProduct({ priceCents: Number.NaN });
    expect(() => canAddToEnquiryList(entry)).not.toThrow();
    expect(canAddToEnquiryList(entry)).toBe(false);
  });

  it("allows a firm entry priced at zero (deliberate — ₱0.00 is a displayable price)", () => {
    expect(canAddToEnquiryList(makeStoreProduct({ priceCents: 0 }))).toBe(true);
  });
});

describe("displayPrice — the Decision D price-presence rule", () => {
  it("returns the Price for firm and indicative entries", () => {
    expect(displayPrice(makeStoreProduct())?.centavos).toBe(123450);
    expect(displayPrice(makeStoreProduct({ priceState: "indicative" }))?.centavos).toBe(123450);
  });

  it("still shows the price for a quote-only entry (price treatment renders; only the button goes)", () => {
    expect(displayPrice(makeStoreProduct({ availability: "quote-only" }))?.centavos).toBe(123450);
  });

  it("returns null for hidden entries", () => {
    expect(displayPrice(makeStoreProduct({ availability: "hidden" }))).toBeNull();
  });

  it("returns null for on-quotation entries even if a price is stored", () => {
    expect(displayPrice(makeStoreProduct({ priceState: "on-quotation" }))).toBeNull();
  });

  it("returns null for a subscriptions entry with no billingShape — never reads as fixed-shape", () => {
    const entry = makeStoreProduct({ shelf: "subscriptions" });
    expect(() => displayPrice(entry)).not.toThrow();
    expect(displayPrice(entry)).toBeNull();
  });

  it("returns the Price for a subscriptions entry with billingShape fixed", () => {
    expect(
      displayPrice(makeStoreProduct({ shelf: "subscriptions", billingShape: "fixed" }))?.centavos,
    ).toBe(123450);
  });

  it("returns null for consumption entries even if a price is stored", () => {
    expect(displayPrice(makeStoreProduct({ billingShape: "consumption" }))).toBeNull();
  });

  it("returns null when no price is stored and for legacy entries", () => {
    expect(displayPrice(makeStoreProduct({ priceCents: undefined }))).toBeNull();
    expect(displayPrice(makeProduct({ priceCents: 100 }))).toBeNull();
  });

  it("treats a negative stored price as no price — never throws on stored data", () => {
    expect(displayPrice(makeStoreProduct({ priceCents: -500 }))).toBeNull();
  });

  it("treats a non-integer stored price as no price — never throws on stored data", () => {
    expect(displayPrice(makeStoreProduct({ priceCents: 1999.5 }))).toBeNull();
  });

  it("treats a stored price above Number.MAX_SAFE_INTEGER as no price — never throws on stored data", () => {
    const entry = makeStoreProduct({ priceCents: Number.MAX_SAFE_INTEGER + 1 });
    expect(() => displayPrice(entry)).not.toThrow();
    expect(displayPrice(entry)).toBeNull();
  });

  it("treats a NaN stored price as no price — never throws on stored data", () => {
    const entry = makeStoreProduct({ priceCents: Number.NaN });
    expect(() => displayPrice(entry)).not.toThrow();
    expect(displayPrice(entry)).toBeNull();
  });

  it("returns ₱0.00 for a zero stored price", () => {
    expect(displayPrice(makeStoreProduct({ priceCents: 0 }))?.format()).toBe("₱0.00");
  });
});

/** Raw catalogue authoring (data/products.ts): the raw entries staff write
 *  in the data file. A priced store entry MUST be able to carry its price
 *  in the raw entry — the SKU entry template requires firm/indicative
 *  entries to carry one, and the Slice 4 audit asserts priced entries have
 *  one. (Slice 1 fix round: RawProduct previously Omit-ted priceCents, so
 *  a priced raw entry failed typecheck and no price could be authored.) */
function makeRawProduct(overrides: Partial<RawProduct> = {}): RawProduct {
  return {
    id: "TST-RAW-001",
    slug: "test-raw-item",
    categorySlug: "computers-laptops",
    name: "Test Raw Item",
    shortDescription: "Short description.",
    longDescription: "Long description.",
    specs: [],
    technicalSpecs: [],
    procurementNotes: "Procurement notes.",
    unit: "unit",
    availability: "For quotation",
    ...overrides,
  };
}

describe("raw catalogue authoring — RawProduct", () => {
  it("a priced raw entry keeps its price through the production normalization", () => {
    const raw = makeRawProduct({
      shelf: "products",
      priceState: "firm",
      availability: "orderable",
      priceCents: 4850000,
    });
    const normalized = normalizeProduct(raw);
    expect(normalized.priceCents).toBe(4850000);
    // The ecommerce defaults still land alongside the authored price.
    expect(normalized.purchaseMode).toBe("rfq");
    expect(normalized.currency).toBe("PHP");
  });

  it("a legacy raw entry without a price still normalizes to no price", () => {
    const normalized = normalizeProduct(makeRawProduct());
    expect(normalized.priceCents).toBeUndefined();
  });
});
