/**
 * PriceBlock — the ONLY component that renders a price or a priceState
 * label on a store surface (build plan, Decision D). The display rules
 * themselves live in the selectors (`displayPrice` in `lib/store/`);
 * this component renders their verdict and nothing else:
 *
 * - `firm` → the exact selling price
 * - `indicative` → the price, labelled "Indicative price — final price
 *   on quotation"
 * - `on-quotation` → "Price on quotation", no price
 * - consumption-billed → on-quotation treatment, whatever price is stored
 *
 * The enquiry-list button (Slice 3) renders here too, gated by the
 * same layer: it appears exactly when Decision B's selector
 * (`canAddToEnquiryList`) allows the entry — firm, orderable, validly
 * priced, never consumption, never quote-only — on cards and on the
 * template alike, so the button rule lives in one place. The optional
 * `term`/`seats` are the template's chosen Shelf-2 values, passed
 * through to the button so the enquiry line carries them (§6); cards
 * pass neither and the plan's defaults apply.
 */

import type { StoreProduct } from "@/data/products";
import { AddToEnquiryButton } from "@/components/AddToEnquiryButton";
import { canAddToEnquiryList, displayPrice } from "@/lib/store/catalogue";

export function PriceBlock({
  product,
  term,
  seats,
}: {
  product: StoreProduct;
  term?: string;
  seats?: number;
}) {
  const price = displayPrice(product);
  const button = canAddToEnquiryList(product) ? (
    <AddToEnquiryButton product={product} term={term} seats={seats} />
  ) : null;

  if (price === null) {
    // No price may render — and no button either: canAddToEnquiryList
    // requires a displayable price, so `button` is null here.
    return <p className="text-base font-semibold text-ink">Price on quotation</p>;
  }

  return (
    <div>
      <p className="text-xl font-bold tracking-tight text-ink">{price.format()}</p>
      {product.priceState === "indicative" ? (
        <p className="mt-1 text-xs leading-5 text-grey-600">
          Indicative price — final price on quotation
        </p>
      ) : null}
      {button}
    </div>
  );
}
