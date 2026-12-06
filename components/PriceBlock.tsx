/**
 * PriceBlock — the ONLY component that renders a price or a priceState
 * label on a store surface (build plan, Decision D). The display rules
 * themselves live in the selectors (`displayPrice` in `lib/store/`); this
 * component renders their verdict and nothing else:
 *
 * - `firm` → the exact selling price
 * - `indicative` → the price, labelled "Indicative price — final price
 *   on quotation"
 * - `on-quotation` → "Price on quotation", no price
 * - consumption-billed → on-quotation treatment, whatever price is stored
 *
 * The enquiry-list button is NOT part of this block yet: it arrives with
 * the enquiry cart (Slice 3), gated there by Decision B's selector rule
 * (`canAddToEnquiryList`). A button with no cart behind it would be a
 * dead control.
 */

import type { StoreProduct } from "@/data/products";
import { displayPrice } from "@/lib/store/catalogue";

export function PriceBlock({ product }: { product: StoreProduct }) {
  const price = displayPrice(product);

  if (price === null) {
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
    </div>
  );
}
