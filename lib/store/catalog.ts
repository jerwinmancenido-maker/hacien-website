/**
 * The A2UI catalog registry — the website's ONE A2UI catalog (build plan,
 * Decision C). Housed in `lib/store/` for Phase 0 because the store is its
 * first consumer; ChatProductCards and TrackLookup are registered as
 * project components, not store components.
 *
 * Catalog first (A2UI rule 2): a spec may name only components registered
 * here, with only the properties declared here. Existing components are
 * registered as they are — no component is rebuilt to join. New components
 * (ShelfSection, PriceBlock, EnquiryCart, CartLine, TermSelector,
 * StoreNotice) are built natively in their own slices and registered when
 * they land, before any spec names them. With Slice 3 (EnquiryCart,
 * CartLine, StoreNotice) the catalog v1 set is complete for the store
 * surfaces; Slice 4 adds StoreEmptyState for the homepage launch
 * section, on the same build-natively-first rule.
 *
 * Governance: per the A2UI skill's precedence order, the project's own
 * conventions govern its catalog — for the website that is Variant A.
 * All styling stays inside the components; a spec never carries any.
 */

import type { ComponentType } from "react";

import { BrandGrid, BrandTile } from "@/components/BrandsSection";
import { CartLine } from "@/components/CartLine";
import { CategoryGuide } from "@/components/CategoryGuide";
import { ChatProductCards } from "@/components/ChatBubbles";
import { CTABand } from "@/components/CTABand";
import { EnquiryCart } from "@/components/EnquiryCart";
import { IndicativePriceList } from "@/components/IndicativePriceList";
import { PremiumPageHero } from "@/components/PremiumPageHero";
import { PriceBlock } from "@/components/PriceBlock";
import { ProductCard } from "@/components/ProductCard";
import { ProductDetail } from "@/components/ProductDetail";
import { ProductGrid } from "@/components/ProductGrid";
import { QuoteRequestForm } from "@/components/QuoteRequestForm";
import { SectionHeading } from "@/components/SectionHeading";
import { ShelfSection } from "@/components/ShelfSection";
import { StoreEmptyState } from "@/components/StoreEmptyState";
import { StoreRulesStrip } from "@/components/StoreRulesStrip";
import { StoreNotice } from "@/components/StoreNotice";
import { StoreProductDetail } from "@/components/StoreProductDetail";
import { TermSelector } from "@/components/TermSelector";
import { TrackReferenceLookup } from "@/components/TrackReferenceLookup";

/** Pinned, per the A2UI skill: v1.0 is the adopted stable. */
export const A2UI_PROTOCOL_VERSION = "1.0" as const;

export interface CatalogEntry {
  // The catalog spans unrelated prop shapes; a spec's properties are
  // validated against `properties` below before anything renders.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly component: ComponentType<any>;
  /** The property names a spec may set on this component — nothing else. */
  readonly properties: readonly string[];
}

function entry(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: ComponentType<any>,
  properties: readonly string[],
): CatalogEntry {
  return { component, properties };
}

export const A2UI_CATALOG: Readonly<Record<string, CatalogEntry>> = {
  PageHero: entry(PremiumPageHero, [
    "eyebrow",
    "title",
    "description",
    "image",
    "primaryAction",
    "secondaryAction",
    "highlights",
  ]),
  SectionHeading: entry(SectionHeading, ["eyebrow", "title", "description", "align", "as"]),
  CTABand: entry(CTABand, ["title", "description", "buttonTier"]),
  CategoryGuide: entry(CategoryGuide, ["guide", "categoryName"]),
  ProductCard: entry(ProductCard, ["product"]),
  ProductGrid: entry(ProductGrid, ["products"]),
  ProductDetail: entry(ProductDetail, ["product"]),
  // The plan's recon named the module (BrandsSection) and its logo
  // sub-component loosely; the registered components are the actual tile
  // and grid the module exports.
  BrandTile: entry(BrandTile, ["brand"]),
  BrandGrid: entry(BrandGrid, ["brands"]),
  EnquiryForm: entry(QuoteRequestForm, ["turnstileSiteKey"]),
  TrackLookup: entry(TrackReferenceLookup, ["initialReference", "turnstileSiteKey", "errorMessage"]),
  ChatProductCards: entry(ChatProductCards, ["cards", "tappedName", "disabled", "onPick"]),
  // Store components (Decision C catalog v1): built natively in their
  // slices and registered as they land, before any spec names them.
  // ShelfSection + PriceBlock land in Slice 1; StoreProductDetail +
  // TermSelector land in Slice 2; EnquiryCart, CartLine and StoreNotice
  // land in Slice 3, completing catalog v1.
  ShelfSection: entry(ShelfSection, [
    "eyebrow",
    "title",
    "description",
    "rules",
    "products",
    "emptyHeading",
    "emptyText",
    "links",
  ]),
  // `term`/`seats` are the template's chosen Shelf-2 values, passed
  // through composition; specs bind `product` only.
  PriceBlock: entry(PriceBlock, ["product", "term", "seats"]),
  // The store template's body (Slice 2). The legacy ProductDetail above
  // stays registered for the legacy surfaces; store entries are never
  // fed to it (it renders `availability` verbatim and prices through the
  // legacy purchase-mode module) — the store template is its own path.
  StoreProductDetail: entry(StoreProductDetail, ["product"]),
  // `value` is spec-bindable data; `onChange` is composition-only (a
  // function cannot ride a spec) and is not declared.
  TermSelector: entry(TermSelector, ["termOptions", "label", "value"]),
  // The enquiry-list surface (Slice 3): the lines and the submit action
  // read the client-owned cart data model (the EnquiryListProvider);
  // the spec supplies only the Turnstile site key, exactly as
  // EnquiryForm's registration does.
  EnquiryCart: entry(EnquiryCart, ["turnstileSiteKey", "licencesShelfEnabled"]),
  // One enquiry line, composed by EnquiryCart (never named by a spec
  // directly); its declared properties are its props.
  CartLine: entry(CartLine, ["resolved"]),
  StoreNotice: entry(StoreNotice, ["title", "text", "flush"]),
  // The store's empty-state block (Slice 4): the homepage launch
  // section names it between the section heading and the closing
  // band; its declared properties mirror ShelfSection's empty half.
  StoreEmptyState: entry(StoreEmptyState, ["emptyHeading", "emptyText", "links", "padded"]),
  // The store's rules as one quiet strip below a surface's content
  // (run 131, finding F2): ShelfSection renders the same strip under
  // its own content on the shelf listings; the /store index names
  // this component below both shelf sections so the store-wide rules
  // appear once on the page.
  StoreRulesStrip: entry(StoreRulesStrip, ["rules"]),
  // The editorial indicative price list on /store/products (Stage 1,
  // P-4): display copy above the feed shelf, built natively first.
  IndicativePriceList: entry(IndicativePriceList, ["title", "label", "items"]),
};
