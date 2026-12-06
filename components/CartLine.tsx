"use client";

/**
 * CartLine — one enquiry-list line (build plan, Decision C catalog):
 * the item, its per-shelf fields (Shelf 1: quantity, editable;
 * Shelf 2: the chosen term + seats, as recorded), and its remove
 * control. Reused by the enquiry cart surface; any future summary
 * surface composes the same line.
 *
 * The price shown is the selector's verdict (`displayPrice`), the
 * same one PriceBlock renders — PriceBlock itself is not composed
 * here because it also carries the add control, which has no place
 * inside the list. A ready line is firm by the selector's rule, so
 * its figure is the exact selling price; the cart is a totals-free
 * surface (Decision C), so no line or list total is ever computed.
 *
 * A STALE line (its entry is still visible but no longer addable —
 * it turned quote-only, indicative, on-quotation, or
 * consumption-billed) renders its callout instead: it will not be
 * sent with the list, and the quotation route is offered (§6).
 *
 * Built natively first, then registered in the catalog (A2UI rule 2).
 */

import Link from "next/link";

import { useEnquiryList } from "@/components/EnquiryListProvider";
import { displayPrice } from "@/lib/store/catalogue";
import { MAX_ENQUIRY_QUANTITY, type ResolvedEnquiryLine } from "@/lib/store/enquiry-list";

const pillButton =
  "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border border-grey-300 bg-white px-3 text-base font-semibold text-ink hover:bg-grey-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue disabled:cursor-not-allowed disabled:opacity-40";

export function CartLine({ resolved }: { resolved: ResolvedEnquiryLine }) {
  const { product, line, shelf, state } = resolved;
  const { remove, setQuantity } = useEnquiryList();
  const price = displayPrice(product);
  const quantity = line.quantity ?? 1;

  return (
    <li className="rounded-lg border border-grey-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-ink">
            <Link
              href={`/store/${product.slug}`}
              className="hover:text-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
            >
              {product.name}
            </Link>
          </h3>
          <p className="mt-1 text-xs leading-5 text-grey-600">
            {shelf === "products"
              ? `SKU: ${product.sku ?? product.slug}`
              : (product.publisher ?? "")}
          </p>
        </div>
        {state === "ready" && price ? (
          <p className="text-base font-bold tracking-tight text-ink">{price.format()}</p>
        ) : null}
      </div>

      {state === "stale" ? (
        <div className="mt-3 rounded border border-grey-200 bg-grey-50 p-3">
          <p className="text-sm leading-6 text-grey-700">
            This item can no longer be sent as an enquiry-list item — it is now handled by
            quotation instead, so it will not be included when you send this list.
          </p>
          <Link
            href="/quote"
            className="interactive-link mt-2 inline-flex cursor-pointer text-sm font-medium text-blue"
          >
            Request a quotation
          </Link>
        </div>
      ) : shelf === "subscriptions" ? (
        line.term || line.seats !== undefined ? (
          <p className="mt-3 text-sm leading-6 text-grey-700">
            {line.term ? `Term: ${line.term}` : ""}
            {line.term && line.seats !== undefined ? " · " : ""}
            {line.seats !== undefined ? `Seats: ${line.seats}` : ""}
          </p>
        ) : null
      ) : (
        <div className="mt-3 flex items-center gap-3">
          <span className="text-sm font-medium text-ink" id={`qty-label-${product.slug}`}>
            Quantity
          </span>
          <div className="flex items-center gap-2" role="group" aria-labelledby={`qty-label-${product.slug}`}>
            <button
              type="button"
              aria-label={`Reduce quantity for ${product.name}`}
              disabled={quantity <= 1}
              onClick={() => setQuantity(product.slug, quantity - 1)}
              className={pillButton}
            >
              −
            </button>
            <span className="min-w-8 text-center text-sm font-semibold text-ink" aria-live="polite">
              {quantity}
            </span>
            <button
              type="button"
              aria-label={`Increase quantity for ${product.name}`}
              disabled={quantity >= MAX_ENQUIRY_QUANTITY}
              onClick={() => setQuantity(product.slug, quantity + 1)}
              className={pillButton}
            >
              +
            </button>
          </div>
        </div>
      )}

      <div className="mt-4">
        <button
          type="button"
          onClick={() => remove(shelf, { slug: line.slug, term: line.term })}
          className="cursor-pointer text-sm font-medium text-red-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
        >
          Remove
        </button>
      </div>
    </li>
  );
}
