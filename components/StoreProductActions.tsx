"use client";

/**
 * StoreProductActions — the store template's interactive cluster
 * (Slice 3): the PriceBlock (price treatment + the enquiry-list
 * button), the Shelf-2 TermSelector, and the seat-count stepper.
 *
 * This is where the TermSelector's binding lives (the Slice 2
 * fix-round requirement): the chosen term and seat count are state
 * here, and they flow into PriceBlock's add button, so the line that
 * lands on the visitor's enquiry list carries the plan, the chosen
 * term, and the seats (§6 per-shelf line fields). An entry carries
 * one selling price (Decision A), so changing the term or seats never
 * recomputes a price.
 */

import { useState } from "react";

import type { StoreProduct } from "@/data/products";
import { PriceBlock } from "@/components/PriceBlock";
import { TermSelector } from "@/components/TermSelector";

const stepperButton =
  "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border border-grey-300 bg-white px-3 text-base font-semibold text-ink hover:bg-grey-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue disabled:cursor-not-allowed disabled:opacity-40";

export function StoreProductActions({ product }: { product: StoreProduct }) {
  const isSubscriptions = product.shelf === "subscriptions";
  const [term, setTerm] = useState<string | undefined>(() => product.termOptions?.[0]);
  const [seats, setSeats] = useState<number | undefined>(() => product.seats?.min);

  const seatRule = product.seats;
  const seatValue = seats ?? seatRule?.min ?? 1;
  const seatStep = seatRule?.step ?? 1;
  const seatMin = seatRule?.min ?? 1;
  const seatMax = seatRule?.max;

  return (
    <>
      <div className="mt-6">
        <PriceBlock product={product} term={term} seats={seats} />
      </div>

      {isSubscriptions && product.termOptions && product.termOptions.length > 1 ? (
        <div className="mt-5">
          <TermSelector termOptions={product.termOptions} value={term} onChange={setTerm} />
        </div>
      ) : null}

      {isSubscriptions && seatRule ? (
        <div className="mt-5">
          <p className="text-sm font-semibold text-ink" id={`seats-label-${product.slug}`}>
            Seats
          </p>
          <div
            className="mt-2 flex items-center gap-2"
            role="group"
            aria-labelledby={`seats-label-${product.slug}`}
          >
            <button
              type="button"
              aria-label="Fewer seats"
              disabled={seatValue <= seatMin}
              onClick={() => setSeats(Math.max(seatMin, seatValue - seatStep))}
              className={stepperButton}
            >
              −
            </button>
            <span className="min-w-8 text-center text-sm font-semibold text-ink" aria-live="polite">
              {seatValue}
            </span>
            <button
              type="button"
              aria-label="More seats"
              disabled={seatMax !== undefined && seatValue >= seatMax}
              onClick={() =>
                setSeats(seatMax !== undefined ? Math.min(seatMax, seatValue + seatStep) : seatValue + seatStep)
              }
              className={stepperButton}
            >
              +
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
