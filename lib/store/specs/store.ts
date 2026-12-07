/**
 * Store surface specs (build plan, Decision C): the `/store` index and
 * the two shelf listings, authored as data modules. The pages hand these
 * to `SpecRenderer`; catalogue data is bound in through the selectors in
 * `lib/store/catalogue.ts`, so a spec can only ever carry visible store
 * entries — legacy entries and `hidden` entries cannot reach a store
 * surface through here.
 *
 * Copy posture (plan §1, §7 risk 2): enquiry-shaped plain words only.
 * Nothing here implies a price is taken, a payment happens, or stock is
 * held — the published Terms of Sale govern until the store addendum
 * lands.
 */

import type { Metadata } from "next";

import {
  catalogueProducts,
  type Product,
  type StoreProduct,
  type StoreShelf,
} from "@/data/products";
import { buildPageMetadata } from "@/lib/seo/site-metadata";
import { storeProductsForShelf, visibleStoreProducts } from "@/lib/store/catalogue";
import type { SurfaceSpec } from "@/lib/store/spec";

const PRODUCTS_RULES: readonly string[] = [
  "A firm price is the exact selling price for the item.",
  "An indicative price is a guide — the final price is confirmed on the quotation.",
  "Everything is sourced per order; we hold no stock. Delivery timing is confirmed on the quotation.",
  "Any product can be requested as a formal quotation, whether or not it shows a price.",
];

const SUBSCRIPTIONS_RULES: readonly string[] = [
  "Plans are listed with the selling price per term, for enquiry.",
  "This shelf is display and enquiry only — no activation is promised on this page.",
  "Consumption-billed services never carry a firm price here; they are handled by quotation.",
  "Seats, terms, and what onboarding needs are confirmed on the quotation.",
];

const PRODUCTS_EMPTY_LINKS = [
  { href: "/products", label: "Browse the full catalogue" },
  { href: "/brands", label: "See the brands we carry" },
  { href: "/quote", label: "Request a quotation", primary: true },
];

const SUBSCRIPTIONS_EMPTY_LINKS = [
  { href: "/quote", label: "Request a quotation", primary: true },
  { href: "/contact", label: "Contact us" },
];

function shelfSectionNode(
  shelf: StoreShelf,
  entries: ReturnType<typeof storeProductsForShelf>,
  heading: { title: string; description?: string },
  includeRules: boolean,
) {
  const isProducts = shelf === "products";
  return {
    name: "ShelfSection",
    properties: {
      eyebrow: isProducts ? "Shelf 1" : "Shelf 2",
      title: heading.title,
      ...(heading.description ? { description: heading.description } : {}),
      // The shelf's rules ride the section only on the shelf's own
      // listing page (rendered as the quiet strip below the content).
      // On the /store index the sections carry no rules: the single
      // store-wide strip below both sections replaces them (run 131,
      // finding F2).
      ...(includeRules ? { rules: isProducts ? PRODUCTS_RULES : SUBSCRIPTIONS_RULES } : {}),
      products: entries,
      emptyHeading: isProducts ? "No products are listed yet" : "No plans are listed yet",
      emptyText: isProducts
        ? "The first priced products will appear here as the catalogue is published. Until then, the full range is in the catalogue — browse it, or send us your list and we will prepare a quotation."
        : "Subscription plans will appear here with their prices per term as the catalogue is published. Tell us which tools your team uses and we will quote the plans for you.",
      links: isProducts ? PRODUCTS_EMPTY_LINKS : SUBSCRIPTIONS_EMPTY_LINKS,
    },
  };
}

const STORE_WIDE_RULES: readonly string[] = [
  "A firm price is the exact selling price for the item.",
  "An indicative price is a guide — the final price is confirmed on the quotation.",
  "Everything is sourced per order; we hold no stock. Delivery timing is confirmed on the quotation.",
  "Subscription plans are listed with the selling price per term, for enquiry.",
];

/**
 * The homepage store section (Slice 4, the shell launch): the section
 * heading, the store block, and the quotation band — mounted into the
 * existing homepage, which is not otherwise converted (Decision C). The
 * block is data-driven, like every other store surface: it branches on
 * the visible catalogue through the selectors, so at zero entries it is
 * the store's honest empty-state block and NO ProductGrid is
 * rendered — the block states plainly that nothing is listed yet. Once
 * visible entries exist the block is the ProductGrid over them (plan
 * §2), so the section can never claim an empty store over a populated
 * one. Its copy announces the store and routes visitors to /store and
 * the enquiry route; it promises no prices and no products that do not
 * exist yet.
 */
export function buildHomeStoreSectionSpec(
  list: readonly Product[] = catalogueProducts,
): SurfaceSpec {
  const entries = visibleStoreProducts(list);
  return {
    surface: "home-store-section",
    components: [
      {
        name: "SectionHeading",
        properties: {
          eyebrow: "Online Store",
          title: "The HACIEN store",
          description:
            "Our store is where priced products and software plans are listed as the catalogue is published. Everything is sourced per order, and anything can be requested as a formal quotation.",
        },
      },
      ...(entries.length > 0
        ? [
            {
              name: "ProductGrid",
              properties: { products: entries },
            },
          ]
        : [
            {
              name: "StoreEmptyState",
              properties: {
                emptyHeading: "No products are listed yet",
                emptyText:
                  "The first priced products and plans will appear in the store as the catalogue is published. Until then, the full range is in the catalogue — browse it, or send us your list and we will prepare a quotation.",
                links: [
                  { href: "/store", label: "Visit the store", primary: true },
                  { href: "/products", label: "Browse the full catalogue" },
                ],
              },
            },
          ]),
      {
        name: "CTABand",
        properties: {
          title: "Need something that is not listed?",
          description:
            "HACIEN supplies the full catalogue — send your list, your specifications, or your deadline, and we will prepare a quotation.",
          // The homepage's settled button tier (run 131, finding F-2).
          buttonTier: "52",
        },
      },
    ],
  };
}

/** The `/store` index: hero, both shelf sections, the quotation band. */
export function buildStoreIndexSpec(
  list: readonly Product[] = catalogueProducts,
): SurfaceSpec {
  return {
    surface: "store-index",
    components: [
      {
        name: "PageHero",
        properties: {
          eyebrow: "Online Store",
          title: "The HACIEN store",
          description:
            "Two shelves in one store: products with firm prices where a price is committed, and software subscriptions shown for enquiry. Everything is sourced per order, and anything here can be requested as a formal quotation.",
          image: "office",
          primaryAction: { href: "/store/products", label: "Browse products" },
          secondaryAction: { href: "/store/subscriptions", label: "Browse subscriptions" },
          // No hero highlight cards: they carried the store's rules
          // ahead of the content (run 131, finding F2). The rules sit
          // in the single quiet strip below both shelf sections.
          highlights: [],
        },
      },
      shelfSectionNode(
        "products",
        storeProductsForShelf("products", list),
        {
          title: "Products",
          description: "Hardware and equipment, priced where a price is committed.",
        },
        false,
      ),
      shelfSectionNode(
        "subscriptions",
        storeProductsForShelf("subscriptions", list),
        {
          title: "Software & subscriptions",
          description: "Fixed-price software plans, shown for enquiry.",
        },
        false,
      ),
      {
        name: "StoreRulesStrip",
        properties: { rules: STORE_WIDE_RULES },
      },
      {
        name: "CTABand",
        properties: {
          title: "Need something that is not listed?",
          description:
            "The store lists a first set of items. HACIEN supplies the full catalogue — send your list, your specifications, or your deadline, and we will prepare a quotation.",
        },
      },
    ],
  };
}

/**
 * The store product template's spec (`/store/[slug]`, Slice 2): the
 * detail body plus the quotation band. The entry arrives already
 * resolved through the visibility selectors — hidden, legacy, and
 * malformed slugs never reach a spec, because the route 404s first.
 * PriceBlock and TermSelector are composed inside StoreProductDetail
 * (component internals are the framework's business, A2UI rule 7);
 * both are catalog-registered in their own right, PriceBlock since
 * Slice 1 and TermSelector in this slice.
 */
export function buildStoreProductSpec(product: StoreProduct): SurfaceSpec {
  return {
    surface: "store-product",
    components: [
      { name: "StoreProductDetail", properties: { product } },
      {
        name: "CTABand",
        properties: {
          title: "Prefer a formal quotation?",
          description:
            "Every store item can be requested as a formal quotation instead. Send your list, your specifications, or your deadline, and we will prepare a quotation.",
        },
      },
    ],
  };
}

/**
 * The template's metadata, built as data so the route stays a thin
 * resolve-or-404 wrapper. Since the Slice 4 shell launch the template
 * carries no `noindex` (the pre-launch posture, amendment G4, lifted);
 * a visible entry is indexable and joins the sitemap through the
 * generation rule in app/sitemap.ts.
 */
export function buildStoreProductMetadata(product: StoreProduct): Metadata {
  return buildPageMetadata({
    title: product.name,
    description: product.shortDescription,
    path: `/store/${product.slug}`,
  });
}

/** One shelf's listing page (`/store/products` or `/store/subscriptions`). */
export function buildShelfListingSpec(
  shelf: StoreShelf,
  list: readonly Product[] = catalogueProducts,
): SurfaceSpec {
  const isProducts = shelf === "products";
  return {
    surface: isProducts ? "store-shelf-products" : "store-shelf-subscriptions",
    components: [
      {
        name: "PageHero",
        properties: {
          eyebrow: "Online Store",
          title: isProducts ? "The products shelf" : "The subscriptions shelf",
          description: isProducts
            ? "Hardware and equipment with firm prices where a price is committed. Everything is sourced per order."
            : "Fixed-price software plans with the selling price per term, shown for enquiry. Consumption-billed services are quoted, never priced here.",
          image: isProducts ? "workstation" : "cloud",
          primaryAction: { href: "/quote", label: "Request a quotation" },
          secondaryAction: { href: "/store", label: "Back to the store" },
          highlights: [],
        },
      },
      shelfSectionNode(
        shelf,
        storeProductsForShelf(shelf, list),
        {
          title: isProducts ? "Listed products" : "Listed plans",
        },
        true,
      ),
      {
        name: "CTABand",
        properties: {
          title: "Need something that is not listed?",
          description:
            "The store lists a first set of items. HACIEN supplies the full catalogue — send your list, your specifications, or your deadline, and we will prepare a quotation.",
        },
      },
    ],
  };
}

/**
 * The enquiry-list page (`/store/enquiry-list`, Slice 3): hero, the
 * standing notice that an enquiry is not an order, the EnquiryCart
 * surface (which reads the client-owned list data model through the
 * EnquiryListProvider — the spec supplies only the Turnstile site
 * key), and the quotation band. The route is a static sibling of
 * `/store/[slug]`, so it wins over the dynamic segment; the slug
 * "enquiry-list" is reserved for it (pinned in the catalogue specs).
 */
export function buildEnquiryListSpec(turnstileSiteKey: string): SurfaceSpec {
  return {
    surface: "store-enquiry-list",
    components: [
      {
        name: "PageHero",
        properties: {
          eyebrow: "Online Store",
          title: "Your enquiry list",
          description:
            "The items you collected from the store shelves, ready to send as one enquiry per shelf. We reply with a quotation — sending a list is not an order, and no payment is taken.",
          image: "office",
          primaryAction: { href: "/store/products", label: "Browse products" },
          secondaryAction: { href: "/store/subscriptions", label: "Browse subscriptions" },
          highlights: [],
        },
      },
      {
        name: "StoreNotice",
        properties: {
          title: "An enquiry, not an order",
          text: "Your list goes to our team as an enquiry. We review it and reply with a quotation; nothing is ordered, reserved, or charged until you confirm a quotation with us.",
        },
      },
      { name: "EnquiryCart", properties: { turnstileSiteKey } },
      {
        name: "CTABand",
        properties: {
          title: "Need something that is not listed?",
          description:
            "The store lists a first set of items. HACIEN supplies the full catalogue — send your list, your specifications, or your deadline, and we will prepare a quotation.",
        },
      },
    ],
  };
}
