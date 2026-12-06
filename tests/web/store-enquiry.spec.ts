import { describe, expect, it } from "vitest";

import { type Product } from "@/data/products";
import { visibleStoreProducts } from "@/lib/store/catalogue";
import {
  addToEnquiryList,
  buildEnquirySubmission,
  clearEnquiryList,
  emptyEnquiryLists,
  enquiryLineKey,
  MAX_ENQUIRY_QUANTITY,
  parseEnquiryLists,
  removeEnquiryLines,
  removeFromEnquiryList,
  resolveEnquiryLists,
  setEnquiryLineQuantity,
  type EnquiryLists,
} from "@/lib/store/enquiry-list";
import { validateInquiryPayload } from "@/lib/validation/inquiry";

/**
 * Store Slice 3 pins (build plan §4 Slice 3, §6 cart behaviour, Decision
 * B): the enquiry-list domain — one list per shelf, the selector's add
 * rule enforced at the list layer, duplicate merging, quantity edges,
 * persistence parsing, the stale-line resolution (hidden drops at
 * render; a quote-only turn leaves the line visible but unsubmittable),
 * and the submission payload shape (Shelf 1 lines itemised as SKU +
 * quantity, Shelf 2 lines as plan + term + seats) passing the lead
 * chain's own validation.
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

function makeFirmProduct(overrides: Partial<Product> = {}): Product {
  return makeProduct({
    id: "TST-SKU-001",
    slug: "test-laptop",
    sku: "TST-SKU-001",
    name: "Business Laptop Class",
    shelf: "products",
    priceState: "firm",
    availability: "orderable",
    priceCents: 4_850_000,
    specSource: "supplier list A",
    ...overrides,
  });
}

function makePlan(overrides: Partial<Product> = {}): Product {
  return makeProduct({
    id: "TST-PLAN-001",
    slug: "test-plan",
    sku: "TST-PLAN-001",
    name: "Productivity Suite Standard",
    shelf: "subscriptions",
    priceState: "firm",
    availability: "orderable",
    priceCents: 38_500,
    billingShape: "fixed",
    publisher: "Fixture Publisher",
    termOptions: ["Monthly", "Annual"],
    seats: { min: 5, max: 50, step: 5 },
    specSource: "publisher material",
    ...overrides,
  });
}

describe("enquiry list storage parsing", () => {
  it("parses null and garbage to empty lists", () => {
    expect(parseEnquiryLists(null)).toEqual(emptyEnquiryLists());
    expect(parseEnquiryLists("not json")).toEqual(emptyEnquiryLists());
    expect(parseEnquiryLists("[1,2]")).toEqual(emptyEnquiryLists());
    expect(parseEnquiryLists("{}")).toEqual(emptyEnquiryLists());
  });

  it("round-trips both shelves", () => {
    const lists: EnquiryLists = {
      products: [{ slug: "test-laptop", quantity: 3 }],
      subscriptions: [{ slug: "test-plan", term: "Annual", seats: 10 }],
    };
    expect(parseEnquiryLists(JSON.stringify(lists))).toEqual(lists);
  });

  it("drops malformed lines, dedupes by key, and clamps quantities", () => {
    const parsed = parseEnquiryLists(
      JSON.stringify({
        products: [
          { slug: "a", quantity: 0 },
          { slug: "a", quantity: 5 },
          { slug: "b", quantity: 5000 },
          { slug: "c", quantity: 2.7 },
          { quantity: 3 },
          "junk",
          null,
        ],
        subscriptions: [
          { slug: "p", term: "Annual", seats: 10 },
          { slug: "p", term: "Annual", seats: 20 },
          { slug: "p", term: "Monthly", seats: 0 },
          { slug: "q", seats: 2.5 },
        ],
      }),
    );
    expect(parsed.products).toEqual([
      { slug: "a", quantity: 1 },
      { slug: "b", quantity: MAX_ENQUIRY_QUANTITY },
      { slug: "c", quantity: 2 },
    ]);
    expect(parsed.subscriptions).toEqual([
      { slug: "p", term: "Annual", seats: 10 },
      { slug: "p", term: "Monthly" },
      { slug: "q" },
    ]);
  });
});

describe("addToEnquiryList", () => {
  it("adds a firm products entry with quantity 1 by default", () => {
    const { lists, added } = addToEnquiryList(emptyEnquiryLists(), makeFirmProduct());
    expect(added).toBe(true);
    expect(lists.products).toEqual([{ slug: "test-laptop", quantity: 1 }]);
    expect(lists.subscriptions).toEqual([]);
  });

  it("merges a duplicate products add by increasing the quantity", () => {
    const first = addToEnquiryList(emptyEnquiryLists(), makeFirmProduct(), { quantity: 2 });
    const second = addToEnquiryList(first.lists, makeFirmProduct(), { quantity: 3 });
    expect(second.lists.products).toEqual([{ slug: "test-laptop", quantity: 5 }]);
    const third = addToEnquiryList(second.lists, makeFirmProduct(), {
      quantity: MAX_ENQUIRY_QUANTITY,
    });
    expect(third.lists.products[0].quantity).toBe(MAX_ENQUIRY_QUANTITY);
  });

  it("refuses every entry Decision B's selector refuses — the list layer holds the rule too", () => {
    const refused: Array<[string, Product]> = [
      ["indicative", makeFirmProduct({ priceState: "indicative" })],
      ["on-quotation", makeFirmProduct({ priceState: "on-quotation", priceCents: undefined })],
      ["consumption", makePlan({ billingShape: "consumption" })],
      ["quote-only", makeFirmProduct({ availability: "quote-only" })],
      ["hidden", makeFirmProduct({ availability: "hidden" })],
      ["legacy", makeProduct()],
      ["firm without a price", makeFirmProduct({ priceCents: undefined })],
      ["plan without billingShape", makePlan({ billingShape: undefined })],
    ];
    for (const [label, entry] of refused) {
      const before = emptyEnquiryLists();
      const { lists, added } = addToEnquiryList(before, entry);
      expect(added, label).toBe(false);
      expect(lists, label).toEqual(before);
    }
  });

  it("records a plan's default term and seats when none are chosen", () => {
    const { lists, added } = addToEnquiryList(emptyEnquiryLists(), makePlan());
    expect(added).toBe(true);
    expect(lists.subscriptions).toEqual([{ slug: "test-plan", term: "Monthly", seats: 5 }]);
  });

  it("merges plans by slug + term: same term keeps one line, a new term adds one", () => {
    const first = addToEnquiryList(emptyEnquiryLists(), makePlan(), { term: "Annual", seats: 10 });
    const reAdd = addToEnquiryList(first.lists, makePlan(), { term: "Annual" });
    expect(reAdd.lists.subscriptions).toEqual([{ slug: "test-plan", term: "Annual", seats: 10 }]);
    const reSeat = addToEnquiryList(first.lists, makePlan(), { term: "Annual", seats: 25 });
    expect(reSeat.lists.subscriptions).toEqual([{ slug: "test-plan", term: "Annual", seats: 25 }]);
    const otherTerm = addToEnquiryList(first.lists, makePlan(), { term: "Monthly", seats: 5 });
    expect(otherTerm.lists.subscriptions).toHaveLength(2);
  });

  it("never mixes shelves: an add touches only its own shelf's list", () => {
    const start = addToEnquiryList(emptyEnquiryLists(), makeFirmProduct()).lists;
    const afterPlan = addToEnquiryList(start, makePlan());
    expect(afterPlan.lists.products).toBe(start.products);
    const afterProduct = addToEnquiryList(afterPlan.lists, makeFirmProduct({ slug: "other", id: "X" }));
    expect(afterProduct.lists.subscriptions).toBe(afterPlan.lists.subscriptions);
  });
});

describe("remove, quantity, and clear", () => {
  const start: EnquiryLists = {
    products: [
      { slug: "a", quantity: 2 },
      { slug: "b", quantity: 1 },
    ],
    subscriptions: [
      { slug: "p", term: "Annual", seats: 10 },
      { slug: "p", term: "Monthly", seats: 5 },
    ],
  };

  it("removes a products line by slug and a plan line by slug + term", () => {
    expect(removeFromEnquiryList(start, "products", { slug: "a" }).products).toEqual([
      { slug: "b", quantity: 1 },
    ]);
    expect(removeFromEnquiryList(start, "subscriptions", { slug: "p", term: "Annual" }).subscriptions).toEqual([
      { slug: "p", term: "Monthly", seats: 5 },
    ]);
    expect(removeFromEnquiryList(start, "products", { slug: "missing" })).toEqual(start);
  });

  it("clamps quantity edits and leaves subscriptions alone", () => {
    expect(setEnquiryLineQuantity(start, "a", 0).products[0].quantity).toBe(1);
    expect(setEnquiryLineQuantity(start, "a", 10_000).products[0].quantity).toBe(MAX_ENQUIRY_QUANTITY);
    expect(setEnquiryLineQuantity(start, "a", 7).products[0].quantity).toBe(7);
    expect(setEnquiryLineQuantity(start, "p", 7).subscriptions).toEqual(start.subscriptions);
  });

  it("clears one shelf only, and removes exactly the submitted lines", () => {
    expect(clearEnquiryList(start, "products")).toEqual({
      products: [],
      subscriptions: start.subscriptions,
    });
    const afterSubmit = removeEnquiryLines(start, "subscriptions", [start.subscriptions[0]]);
    expect(afterSubmit.subscriptions).toEqual([start.subscriptions[1]]);
    expect(afterSubmit.products).toEqual(start.products);
  });

  it("keys plan lines by slug + term and product lines by slug", () => {
    expect(enquiryLineKey("products", { slug: "a", quantity: 1 })).toBe("a");
    expect(enquiryLineKey("subscriptions", { slug: "p", term: "Annual" })).toBe("p::Annual");
    expect(enquiryLineKey("subscriptions", { slug: "p" })).toBe("p::");
  });
});

describe("resolveEnquiryLists (stale-line behaviour)", () => {
  const stored: EnquiryLists = {
    products: [{ slug: "test-laptop", quantity: 2 }],
    subscriptions: [{ slug: "test-plan", term: "Annual", seats: 10 }],
  };

  it("resolves ready lines against the current catalogue", () => {
    const resolved = resolveEnquiryLists(stored, [makeFirmProduct(), makePlan()]);
    expect(resolved.dropped).toBe(0);
    expect(resolved.products).toHaveLength(1);
    expect(resolved.products[0].state).toBe("ready");
    expect(resolved.products[0].product.slug).toBe("test-laptop");
    expect(resolved.subscriptions[0].state).toBe("ready");
  });

  it("drops a line whose entry turned hidden, was removed, or went malformed", () => {
    const hidden = resolveEnquiryLists(stored, [
      makeFirmProduct({ availability: "hidden" }),
      makePlan(),
    ]);
    expect(hidden.products).toEqual([]);
    expect(hidden.dropped).toBe(1);

    const removed = resolveEnquiryLists(stored, [makePlan()]);
    expect(removed.products).toEqual([]);
    expect(removed.dropped).toBe(1);

    const malformed = resolveEnquiryLists(stored, [
      makeFirmProduct({ priceState: undefined }),
      makePlan(),
    ]);
    expect(malformed.products).toEqual([]);
    expect(malformed.dropped).toBe(1);
  });

  it("drops a line whose entry moved to the other shelf", () => {
    const moved = resolveEnquiryLists(stored, [
      makeFirmProduct({ shelf: "subscriptions", billingShape: "fixed" }),
      makePlan(),
    ]);
    expect(moved.products).toEqual([]);
    expect(moved.dropped).toBe(1);
  });

  it("leaves a line visible but stale when its entry is no longer addable", () => {
    for (const turned of [
      makeFirmProduct({ availability: "quote-only" }),
      makeFirmProduct({ priceState: "indicative" }),
      makeFirmProduct({ priceState: "on-quotation", priceCents: undefined }),
    ]) {
      const resolved = resolveEnquiryLists(stored, [turned, makePlan()]);
      expect(resolved.products).toHaveLength(1);
      expect(resolved.products[0].state).toBe("stale");
      expect(resolved.dropped).toBe(0);
    }
    const consumption = resolveEnquiryLists(stored, [
      makeFirmProduct(),
      makePlan({ billingShape: "consumption" }),
    ]);
    expect(consumption.subscriptions[0].state).toBe("stale");
  });

  it("leaves a plan line stale when its stored term is no longer offered", () => {
    const resolved = resolveEnquiryLists(
      { products: [], subscriptions: [{ slug: "test-plan", term: "Weekly", seats: 10 }] },
      [makePlan()],
    );
    expect(resolved.subscriptions).toHaveLength(1);
    expect(resolved.subscriptions[0].state).toBe("stale");
    expect(resolved.dropped).toBe(0);
  });

  it("leaves a plan line stale when its seats fall outside the plan's current seat rule", () => {
    // The fixture plan's rule is min 5, max 50, step 5: 55 is above the
    // maximum, 3 is below the minimum, 12 is off-step.
    for (const seats of [55, 3, 12]) {
      const resolved = resolveEnquiryLists(
        { products: [], subscriptions: [{ slug: "test-plan", term: "Annual", seats }] },
        [makePlan()],
      );
      expect(resolved.subscriptions[0].state, `seats ${seats}`).toBe("stale");
    }
  });

  it("keeps a plan line ready when its term and seats still fit the plan's rules", () => {
    const resolved = resolveEnquiryLists(
      { products: [], subscriptions: [{ slug: "test-plan", term: "Monthly", seats: 5 }] },
      [makePlan()],
    );
    expect(resolved.subscriptions[0].state).toBe("ready");
  });

  it("does not stale a line for a term/seats rule the plan does not declare", () => {
    const ruleFree = makePlan({ termOptions: undefined, seats: undefined });
    const resolved = resolveEnquiryLists(
      { products: [], subscriptions: [{ slug: "test-plan", term: "Decade", seats: 999 }] },
      [ruleFree],
    );
    expect(resolved.subscriptions).toHaveLength(1);
    expect(resolved.subscriptions[0].state).toBe("ready");
  });
});

describe("buildEnquirySubmission", () => {
  const contact = {
    name: "Fixture Visitor",
    email: "visitor@example.com",
    company: "Fixture Co",
    phone: "0917 000 0000",
    notes: "",
  };
  const meta = { website: "", formStartedAt: "1700000000000", turnstileToken: "token" };

  it("itemises Shelf 1 lines as SKU + quantity and Shelf 2 lines as plan + term + seats", () => {
    const resolved = resolveEnquiryLists(
      {
        products: [{ slug: "test-laptop", quantity: 15 }],
        subscriptions: [{ slug: "test-plan", term: "Annual", seats: 10 }],
      },
      [makeFirmProduct(), makePlan()],
    );
    const productPayload = buildEnquirySubmission(resolved.products, contact, meta);
    expect(productPayload.requirements).toContain("SKU: TST-SKU-001");
    expect(productPayload.requirements).toContain("Quantity: 15");
    expect(productPayload.requirementCount).toBe(1);

    const planPayload = buildEnquirySubmission(resolved.subscriptions, contact, meta);
    expect(planPayload.requirements).toContain("Productivity Suite Standard");
    expect(planPayload.requirements).toContain("Term: Annual");
    expect(planPayload.requirements).toContain("Seats: 10");
  });

  it("produces a payload the lead chain's own validation accepts", () => {
    const resolved = resolveEnquiryLists(
      { products: [{ slug: "test-laptop", quantity: 2 }], subscriptions: [] },
      [makeFirmProduct()],
    );
    const payload = buildEnquirySubmission(resolved.products, contact, meta);
    expect(payload.type).toBe("Universal RFQ Gateway Submission");
    expect(payload.intakePath).toBe("Store enquiry list");
    expect(validateInquiryPayload(payload)).toEqual({ ok: true });
  });

  it("a long list still validates — the itemisation rides the composed-field ceiling", () => {
    const entries = Array.from({ length: 60 }, (_, i) =>
      makeFirmProduct({ id: `SKU-${i}`, slug: `item-${i}`, sku: `SKU-${i}` }),
    );
    const stored: EnquiryLists = {
      products: entries.map((entry) => ({ slug: entry.slug, quantity: 1 })),
      subscriptions: [],
    };
    const resolved = resolveEnquiryLists(stored, entries);
    const payload = buildEnquirySubmission(resolved.products, contact, meta);
    expect(String(payload.requirements).length).toBeGreaterThan(600);
    expect(validateInquiryPayload(payload)).toEqual({ ok: true });
  });

  it("excludes stale lines: only ready lines reach the payload", () => {
    const stored: EnquiryLists = {
      products: [
        { slug: "test-laptop", quantity: 1 },
        { slug: "stale-item", quantity: 1 },
      ],
      subscriptions: [],
    };
    const catalogue = [
      makeFirmProduct(),
      makeFirmProduct({
        id: "STALE-1",
        slug: "stale-item",
        sku: "STALE-SKU",
        availability: "quote-only",
      }),
    ];
    const resolved = resolveEnquiryLists(stored, catalogue);
    const ready = resolved.products.filter((line) => line.state === "ready");
    const payload = buildEnquirySubmission(ready, contact, meta);
    expect(payload.requirements).toContain("TST-SKU-001");
    expect(payload.requirements).not.toContain("STALE-SKU");
    expect(payload.requirementCount).toBe(1);
  });
});

describe("the cart route's slug stays reserved", () => {
  it("no visible store product uses the enquiry-list route slug", () => {
    expect(visibleStoreProducts().map((entry) => entry.slug)).not.toContain("enquiry-list");
  });
});
