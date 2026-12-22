/**
 * Store catalogue selectors (build plan, Decision A): the one place that
 * answers shelf / priceState / availability questions over the catalogue.
 * Business rules sit here, behind the screens — never inside components or
 * specs. Every function takes the entry list as an optional last argument
 * (default: the full catalogue) so the rules are testable against fixtures.
 */

import {
  catalogueProducts,
  type Product,
  type StoreAvailability,
  type StoreProduct,
  type StoreShelf,
} from "@/data/products";
import { isAnnualLicencesShelfEnabled } from "@/lib/store/flags";
import { Price } from "@/lib/store/price";

const STORE_AVAILABILITIES: readonly StoreAvailability[] = ["orderable", "quote-only", "hidden"];

/**
 * A complete store entry: carries a `shelf` AND the companions Decision A
 * requires with it (`priceState`, and `availability` holding a store status
 * value) — plus, on the subscriptions shelf, `billingShape`: an absent one
 * must never read as fixed-shape (most restrictive wins), so the entry is
 * malformed until the shape is stated. A shelf entry missing any of them
 * is malformed data — it is not a store product, and because it carries a
 * `shelf` it is not a legacy entry either, so it renders nowhere until the
 * data is completed.
 */
export function isStoreProduct(product: Product): product is StoreProduct {
  return (
    product.shelf !== undefined &&
    product.priceState !== undefined &&
    (STORE_AVAILABILITIES as readonly string[]).includes(product.availability) &&
    !(product.shelf === "subscriptions" && product.billingShape === undefined)
  );
}

/** Every complete store entry in the catalogue, hidden entries included. */
export function storeCatalogue(list: readonly Product[] = catalogueProducts): StoreProduct[] {
  return list.filter(isStoreProduct);
}

/** Store entries a visitor may see: hidden entries are absent everywhere,
 *  and so are the second shelf's entries while its flag is off (P-4d). */
export function visibleStoreProducts(
  list: readonly Product[] = catalogueProducts,
  subscriptionsEnabled: boolean = isAnnualLicencesShelfEnabled(),
): StoreProduct[] {
  return storeCatalogue(list).filter(
    (entry) =>
      entry.availability !== "hidden" && (subscriptionsEnabled || entry.shelf !== "subscriptions"),
  );
}

/** The visible entries of one shelf. */
export function storeProductsForShelf(
  shelf: StoreShelf,
  list: readonly Product[] = catalogueProducts,
): StoreProduct[] {
  return visibleStoreProducts(list).filter((entry) => entry.shelf === shelf);
}

/** One visible store entry by slug — the store template's lookup (hidden and
 *  legacy slugs resolve to nothing, so they 404 at the route). */
export function getVisibleStoreProductBySlug(
  slug: string,
  list: readonly Product[] = catalogueProducts,
): StoreProduct | undefined {
  return visibleStoreProducts(list).find((entry) => entry.slug === slug);
}

/**
 * The Decision D cart-button rule, at the selector level (Decision B): an
 * entry may enter an enquiry list only when it is a store entry that is
 * `orderable`, priced `firm`, not consumption-billed, and carrying a
 * displayable price — a firm entry with no price (or a malformed one) must
 * never render a button with nothing beside it. Everything else —
 * indicative, on-quotation, quote-only, hidden, consumption, legacy — is
 * refused here too, so the rule holds even if a template mis-renders.
 */
export function canAddToEnquiryList(product: Product): boolean {
  return (
    isStoreProduct(product) &&
    product.availability === "orderable" &&
    product.priceState === "firm" &&
    product.billingShape !== "consumption" &&
    displayPrice(product) !== null
  );
}

/**
 * The Decision D price-presence rule: the `Price` a store surface may
 * render, or null when no price may render. A price renders for `firm` and
 * `indicative` entries (quote-only entries keep their price treatment — only
 * the button goes); never for `hidden`, `on-quotation`, or
 * consumption-billed entries, whatever price is stored.
 */
export function displayPrice(product: Product): Price | null {
  if (!isStoreProduct(product)) return null;
  if (product.availability === "hidden") return null;
  // Defence in depth with isStoreProduct: a subscriptions entry without a
  // billingShape is malformed and carries no price — never fixed-shape.
  if (product.shelf === "subscriptions" && product.billingShape === undefined) return null;
  if (product.billingShape === "consumption") return null;
  if (product.priceState === "on-quotation") return null;
  if (product.priceCents === undefined) return null;
  // A malformed stored price (negative, non-integer, or beyond the
  // safe-integer range) is no price at all:
  // the selector never throws on stored data. The Price constructor's own
  // strictness still guards prices constructed in code.
  if (!Number.isInteger(product.priceCents) || product.priceCents < 0 || product.priceCents > Number.MAX_SAFE_INTEGER) return null;
  return Price.fromCentavos(product.priceCents);
}
