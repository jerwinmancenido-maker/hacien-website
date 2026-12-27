import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { SpecRenderer } from "@/components/SpecRenderer";
import { A2UI_CATALOG, A2UI_PROTOCOL_VERSION } from "@/lib/store/catalog";
import { validateSpec, type SurfaceSpec } from "@/lib/store/spec";

/**
 * A2UI foundation pins (build plan §3 decision C, §6): the catalog registry
 * is the project's one A2UI catalog, protocolVersion pinned at "1.0", and
 * spec validity is enforced by tests — a spec that invents a component,
 * uses an undeclared property, or carries styling fails the suite.
 */

const EXPECTED_CATALOG_NAMES = [
  "BrandGrid",
  "BrandTile",
  "CTABand",
  "CartLine",
  "CategoryGuide",
  "ChatProductCards",
  "EnquiryCart",
  "EnquiryForm",
  "IndicativePriceList",
  "PageHero",
  "PriceBlock",
  "ProductCard",
  "ProductDetail",
  "ProductGrid",
  "SectionHeading",
  "ShelfSection",
  "StoreEmptyState",
  "StoreNotice",
  "StoreProductDetail",
  "StoreRulesStrip",
  "TermSelector",
  "TrackLookup",
];

const validSpec: SurfaceSpec = {
  surface: "fixture-surface",
  components: [
    {
      name: "SectionHeading",
      properties: { eyebrow: "Store", title: "Fixture heading", description: "Fixture copy." },
    },
    { name: "CTABand", properties: { title: "Fixture band" } },
  ],
};

describe("A2UI catalog registry", () => {
  it("pins protocolVersion at 1.0", () => {
    expect(A2UI_PROTOCOL_VERSION).toBe("1.0");
  });

  it("the enquiry-list page spec validates against the catalog", async () => {
    const { buildEnquiryListSpec } = await import("@/lib/store/specs/store");
    expect(validateSpec(buildEnquiryListSpec("test-key"))).toEqual([]);
  });

  it("registers exactly the catalog v1 names", () => {
    expect(Object.keys(A2UI_CATALOG).sort()).toEqual(EXPECTED_CATALOG_NAMES);
  });

  it("every catalog name resolves to a component with declared properties", () => {
    for (const [name, entry] of Object.entries(A2UI_CATALOG)) {
      expect(typeof entry.component, name).toBe("function");
      expect(entry.properties.length, name).toBeGreaterThan(0);
    }
  });
});

describe("validateSpec", () => {
  it("accepts a spec that names only catalog components and declared properties", () => {
    expect(validateSpec(validSpec)).toEqual([]);
  });

  it("fails a spec that invents a component (rule 2)", () => {
    const errors = validateSpec({
      surface: "bad",
      components: [{ name: "InventedWidget", properties: {} }],
    });
    expect(errors.some((error) => error.includes("InventedWidget"))).toBe(true);
  });

  it("fails a spec that uses an undeclared property", () => {
    const errors = validateSpec({
      surface: "bad",
      components: [{ name: "SectionHeading", properties: { title: "x", bogus: 1 } }],
    });
    expect(errors.some((error) => error.includes("bogus"))).toBe(true);
  });

  it("fails a spec carrying a styling key at the top level of a component (rule 3)", () => {
    const errors = validateSpec({
      surface: "bad",
      components: [
        { name: "SectionHeading", properties: { title: "x", style: { color: "red" } } },
      ],
    });
    expect(errors.some((error) => error.toLowerCase().includes("style"))).toBe(true);
  });

  it("fails a spec carrying a styling key nested inside a property value (rule 3)", () => {
    const errors = validateSpec({
      surface: "bad",
      components: [
        {
          name: "PageHero",
          properties: {
            eyebrow: "x",
            title: "x",
            description: "x",
            image: "datacenter",
            primaryAction: { href: "/quote", label: "Quote" },
            highlights: [{ label: "a", text: "b", className: "big" }],
          },
        },
      ],
    });
    expect(errors.some((error) => error.toLowerCase().includes("classname"))).toBe(true);
  });

  it("fails a spec carrying a camelCase styling key nested in an array element (rule 3)", () => {
    const errors = validateSpec({
      surface: "bad",
      components: [
        {
          name: "PageHero",
          properties: {
            eyebrow: "x",
            title: "x",
            description: "x",
            image: "datacenter",
            primaryAction: { href: "/quote", label: "Quote" },
            highlights: [{ label: "a", text: "b", marginTop: 12 }],
          },
        },
      ],
    });
    expect(errors.some((error) => error.toLowerCase().includes("margintop"))).toBe(true);
  });

  it("returns an error entry for a null component node instead of throwing", () => {
    const spec = {
      surface: "bad",
      components: [null],
    } as unknown as SurfaceSpec;
    expect(validateSpec(spec).length).toBeGreaterThan(0);
  });

  it("fails a spec carrying a banned key on the spec object itself (rule 3)", () => {
    const spec = {
      surface: "bad",
      theme: "dark",
      components: [{ name: "CTABand", properties: {} }],
    } as unknown as SurfaceSpec;
    expect(validateSpec(spec).length).toBeGreaterThan(0);
  });
});

describe("SpecRenderer", () => {
  it("renders a valid spec through the registry's own components", () => {
    const html = renderToStaticMarkup(createElement(SpecRenderer, { spec: validSpec }));
    expect(html).toContain("Fixture heading");
    expect(html).toContain("Fixture band");
  });

  it("throws on an invalid spec instead of rendering it", () => {
    const bad: SurfaceSpec = {
      surface: "bad",
      components: [{ name: "InventedWidget", properties: {} }],
    };
    expect(() => renderToStaticMarkup(createElement(SpecRenderer, { spec: bad }))).toThrow(
      /Invalid surface spec/,
    );
  });
});
