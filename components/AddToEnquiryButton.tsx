"use client";

/**
 * AddToEnquiryButton — the "Add to enquiry list" control (build plan,
 * Decision D's button dimension, Slice 3). It is rendered ONLY through
 * PriceBlock, and only when Decision B's selector
 * (`canAddToEnquiryList`) allows the entry — the rule lives in the
 * selector and in PriceBlock, never here. This component is the hand
 * that presses it: it hands the entry to the enquiry-list provider,
 * forwarding the template's chosen term/seats ONLY when the caller
 * supplied them. When the caller supplies neither, the list layer
 * applies the plan's defaults itself — including its protection
 * that a re-add never clobbers a seat count chosen on the template.
 * The list layer refuses a second time if the entry may not be added.
 *
 * When the entry is already on its shelf's list, the button stays (a
 * products add raises the quantity) and a plain line underneath says
 * so, with the route to the list.
 */

import Link from "next/link";

import type { StoreProduct } from "@/data/products";
import { useEnquiryList } from "@/components/EnquiryListProvider";

export function AddToEnquiryButton({
  product,
  term,
  seats,
}: {
  product: StoreProduct;
  /** The template's chosen term (Shelf 2); forwarded only when supplied. */
  term?: string;
  /** The template's chosen seat count (Shelf 2); forwarded only when supplied. */
  seats?: number;
}) {
  const { add, lineFor } = useEnquiryList();
  const isSubscriptions = product.shelf === "subscriptions";
  // The existing-line lookup names the line a click would merge into:
  // the caller's term when one is supplied, else the list layer's
  // default term (the plan's first option).
  const effectiveTerm = term ?? product.termOptions?.[0];
  const existing = lineFor(
    product.shelf,
    product.slug,
    isSubscriptions ? effectiveTerm : undefined,
  );

  const existingText = existing
    ? isSubscriptions
      ? `In your enquiry list${
          existing.term || existing.seats !== undefined
            ? ` (${[
                existing.term,
                existing.seats !== undefined ? `${existing.seats} seats` : null,
              ]
                .filter(Boolean)
                .join(", ")})`
            : ""
        }.`
      : `${existing.quantity ?? 1} in your enquiry list.`
    : null;

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={() => add(product, { term, seats })}
        className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full bg-blue px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
      >
        Add to enquiry list
      </button>
      {existingText ? (
        <p className="mt-2 text-xs leading-5 text-grey-600">
          {existingText}{" "}
          <Link href="/store/enquiry-list" className="font-medium text-blue hover:underline">
            View enquiry list
          </Link>
        </p>
      ) : null}
    </div>
  );
}
