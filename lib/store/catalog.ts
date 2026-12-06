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
 * they land, before any spec names them.
 *
 * Governance: per the A2UI skill's precedence order, the project's own
 * conventions govern its catalog — for the website that is Variant A.
 * All styling stays inside the components; a spec never carries any.
 */

import type { ComponentType } from "react";

import { BrandGrid, BrandTile } from "@/components/BrandsSection";
import { CategoryGuide } from "@/components/CategoryGuide";
import { ChatProductCards } from "@/components/ChatBubbles";
import { CTABand } from "@/components/CTABand";
import { PremiumPageHero } from "@/components/PremiumPageHero";
import { PriceBlock } from "@/components/PriceBlock";
import { ProductCard } from "@/components/ProductCard";
import { ProductDetail } from "@/components/ProductDetail";
import { ProductGrid } from "@/components/ProductGrid";
import { QuoteRequestForm } from "@/components/QuoteRequestForm";
import { SectionHeading } from "@/components/SectionHeading";
import { ShelfSection } from "@/components/ShelfSection";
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
  CTABand: entry(CTABand, ["title", "description"]),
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
  // follow in their own slices.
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
  PriceBlock: entry(PriceBlock, ["product"]),
  // The store template's body (Slice 2). The legacy ProductDetail above
  // stays registered for the legacy surfaces; store entries are never
  // fed to it (it renders `availability` verbatim and prices through the
  // legacy purchase-mode module) — the store template is its own path.
  StoreProductDetail: entry(StoreProductDetail, ["product"]),
  TermSelector: entry(TermSelector, ["termOptions", "label"]),
};
