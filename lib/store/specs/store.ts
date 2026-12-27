/**
 * Store surface specs (build plan, Decision C): the `/store` index and
 * the two shelf listings, authored as data modules. The pages hand these
 * to `SpecRenderer`; catalogue data is bound in through the selectors in
 * `lib/store/catalogue.ts`, so a spec can only ever carry visible store
 * entries — legacy entries and `hidden` entries cannot reach a store
 * surface through here.
 *
 * Copy posture (plan §1, §7 risk 2; Stage 1 P-4/P-4b): plain words
 * only. Prices are in Philippine pesos (PHP) and confirmed in the
 * written quotation; nothing here claims stock is held. No placeholder
 * copy: a surface with nothing to list says nothing about it, and the
 * products surfaces point to the indicative price list instead.
 *
 * The second shelf (1-year annual software licences) is built but OFF
 * (lib/store/flags.ts): while it is off no spec names it, links to it,
 * or describes it.
 */

import type { Metadata } from "next";

import {
  catalogueProducts,
  type Product,
  type StoreProduct,
  type StoreShelf,
} from "@/data/products";
import {
  INDICATIVE_PRICE_LABEL,
  indicativePriceItems,
} from "@/data/indicativePriceList";
import { buildPageMetadata } from "@/lib/seo/site-metadata";
import { storeProductsForShelf, visibleStoreProducts } from "@/lib/store/catalogue";
import { isAnnualLicencesShelfEnabled, SOFTWARE_LICENCES_SHELF_NAME } from "@/lib/store/flags";
import type { SurfaceSpec } from "@/lib/store/spec";

const PRODUCTS_RULES: readonly string[] = [
  "An indicative price is a guide: the final price is confirmed on the quotation.",
  "Everything is sourced per order; we hold no stock. Delivery timing is confirmed on the quotation.",
  "Any product can be requested as a formal quotation, whether or not it shows a price.",
];

const SUBSCRIPTIONS_RULES: readonly string[] = [
  "Each licence is for a 1-year term and is a one-time payment.",
  "Renewal is manual: nothing renews or is charged automatically.",
  "Seats and what onboarding needs are confirmed on the quotation.",
];

/** The indicative price list node (P-4), named on /store/products. */
const INDICATIVE_PRICE_LIST_NODE = {
  name: "IndicativePriceList",
  properties: {
    title: "Indicative hardware prices",
    label: INDICATIVE_PRICE_LABEL,
    items: indicativePriceItems,
  },
};

/** The block on the homepage store section and on /store that points to
 *  the indicative price list (P-4). It reuses the store's link-panel
 *  component; its copy states what is there, not what is missing. */
const PRICE_LIST_LINK_NODE = {
  name: "StoreEmptyState",
  properties: {
    emptyHeading: "Indicative prices for common IT items",
    emptyText:
      "Servers, laptops, monitors, printers and UPS units, with indicative prices in Philippine pesos (PHP). Final price and availability are confirmed in your written quotation.",
    links: [
      { href: "/store/products", label: "See hardware and prices", primary: true },
      { href: "/quote", label: "Request a quotation" },
    ],
  },
};

/** One shelf's section, or nothing when the shelf has no visible
 *  entries: an empty shelf renders no placeholder panel (P-4b). */
function shelfSectionNodes(
  shelf: StoreShelf,
  entries: ReturnType<typeof storeProductsForShelf>,
  heading: { title: string; description?: string },
  includeRules: boolean,
) {
  if (entries.length === 0) return [];
  const isProducts = shelf === "products";
  return [{
    name: "ShelfSection",
    properties: {
      eyebrow: isProducts ? "Products" : "Software licences",
      title: heading.title,
      ...(heading.description ? { description: heading.description } : {}),
      // The shelf's rules ride the section only on the shelf's own
      // listing page (rendered as the quiet strip below the content).
      // On the /store index the sections carry no rules: the single
      // store-wide strip below both sections replaces them (run 131,
      // finding F2).
      ...(includeRules ? { rules: isProducts ? PRODUCTS_RULES : SUBSCRIPTIONS_RULES } : {}),
      products: entries,
      // Never shown: the section is omitted when the shelf is empty.
      emptyHeading: "",
      emptyText: "",
      links: [],
    },
  }];
}

const STORE_WIDE_RULES: readonly string[] = [
  "An indicative price is a guide: the final price is confirmed on the quotation.",
  "Everything is sourced per order; we hold no stock. Delivery timing is confirmed on the quotation.",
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
            "Hardware and equipment for your office, with indicative prices in Philippine pesos (PHP). Everything is sourced per confirmed order, and any item can be requested as a written quotation.",
        },
      },
      ...(entries.length > 0
        ? [
            {
              name: "ProductGrid",
              properties: { products: entries },
            },
          ]
        : []),
      // The block's links only, with no empty-state heading or text
      // (Final Lock copy, section 3.1).
      {
        name: "StoreEmptyState",
        properties: {
          emptyHeading: "",
          emptyText: "",
          links: [
            { href: "/store/products", label: "See hardware and prices", primary: true },
            { href: "/products", label: "Browse the full catalogue" },
          ],
        },
      },
      {
        name: "CTABand",
        properties: {
          title: "Need something that is not listed?",
          description:
            "Send your list, specifications, or deadline, and we will prepare a quotation.",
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
            "Indicative prices in Philippine pesos (PHP) for common IT items. Everything is sourced per order, and anything here can be requested as a formal quotation.",
          image: "office",
          primaryAction: { href: "/store/products", label: "See products and prices" },
          secondaryAction: { href: "/quote", label: "Request a quotation" },
          // No hero highlight cards: they carried the store's rules
          // ahead of the content (run 131, finding F2). The rules sit
          // in the single quiet strip below both shelf sections.
          highlights: [],
        },
      },
      { ...PRICE_LIST_LINK_NODE, properties: { ...PRICE_LIST_LINK_NODE.properties, padded: true } },
      ...shelfSectionNodes(
        "products",
        storeProductsForShelf("products", list),
        {
          title: "Products",
          description: "Hardware and equipment, priced where a price is committed.",
        },
        false,
      ),
      ...(isAnnualLicencesShelfEnabled()
        ? shelfSectionNodes(
            "subscriptions",
            storeProductsForShelf("subscriptions", list),
            {
              title: SOFTWARE_LICENCES_SHELF_NAME,
              description: "Each licence is a one-time payment for a 1-year term, renewed manually.",
            },
            false,
          )
        : []),
      {
        name: "StoreRulesStrip",
        properties: { rules: STORE_WIDE_RULES },
      },
      {
        name: "CTABand",
        properties: {
          title: "Need something that is not listed?",
          description:
            "HACIEN sources far more than is listed here: send your list, your specifications, or your deadline, and we will prepare a quotation.",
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

/** One shelf's listing page (`/store/products`, or `/store/subscriptions`
 *  while the second shelf's flag is on). The products listing leads with
 *  the indicative price list (P-4); the feed shelf follows only when it
 *  has visible entries, so no empty-state panel shows while the list runs. */
export function buildShelfListingSpec(
  shelf: StoreShelf,
  list: readonly Product[] = catalogueProducts,
): SurfaceSpec {
  const isProducts = shelf === "products";
  const entries = storeProductsForShelf(shelf, list);
  return {
    surface: isProducts ? "store-shelf-products" : "store-shelf-subscriptions",
    components: [
      {
        name: "PageHero",
        properties: {
          eyebrow: "Online Store",
          title: isProducts ? "Products and prices" : SOFTWARE_LICENCES_SHELF_NAME,
          description: isProducts
            ? "Indicative prices in Philippine pesos (PHP) for common IT items. Everything is sourced per order."
            : "1-year software licences, each a one-time payment with manual renewal. Consumption-billed services are quoted, never priced here.",
          image: isProducts ? "workstation" : "cloud",
          primaryAction: { href: "/quote", label: "Request a quotation" },
          secondaryAction: { href: "/store", label: "Back to the store" },
          highlights: [],
        },
      },
      ...(isProducts ? [INDICATIVE_PRICE_LIST_NODE] : []),
      ...shelfSectionNodes(
        shelf,
        entries,
        {
          title: isProducts ? "Listed products" : "Listed licences",
        },
        true,
      ),
      // With no feed entries, the shelf's rules still close the page.
      ...(entries.length === 0
        ? [{ name: "StoreRulesStrip", properties: { rules: isProducts ? PRODUCTS_RULES : SUBSCRIPTIONS_RULES } }]
        : []),
      {
        name: "CTABand",
        properties: {
          title: "Need something that is not listed?",
          description:
            "HACIEN sources far more than is listed here: send your list, your specifications, or your deadline, and we will prepare a quotation.",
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
            "The items you collected from the store, ready to send as one enquiry. We reply with a quotation. Sending a list is not an order, and no payment is taken.",
          image: "office",
          primaryAction: { href: "/store/products", label: "Browse products" },
          secondaryAction: { href: "/quote", label: "Request a quotation" },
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
      { name: "EnquiryCart", properties: { turnstileSiteKey, licencesShelfEnabled: isAnnualLicencesShelfEnabled() } },
      {
        name: "CTABand",
        properties: {
          title: "Need something that is not listed?",
          description:
            "HACIEN sources far more than is listed here: send your list, your specifications, or your deadline, and we will prepare a quotation.",
        },
      },
    ],
  };
}
