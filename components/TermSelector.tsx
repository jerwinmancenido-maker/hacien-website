"use client";

/**
 * TermSelector — the Shelf-2 term choice (build plan, Decision C catalog):
 * monthly/annual-style term options presented as bound data. The selected
 * term is the surface's data-model value (A2UI rule 4 — a value change,
 * never a structure change); Slice 3's enquiry lines carry the chosen
 * term alongside the plan and seats (§6).
 *
 * Phase 0 note: an entry carries ONE selling price (Decision A), so the
 * selector does not recompute a price — it records which term the visitor
 * is viewing and will enquire about. Price-per-term data, if it ever
 * arrives, lands in the catalogue model, not in this component.
 *
 * Built natively first, then registered in the catalog (A2UI rule 2);
 * specs may name it directly, and the store template composes it.
 */

import { useState } from "react";

export function TermSelector({
  termOptions,
  label = "Billing term",
}: {
  termOptions: readonly string[];
  label?: string;
}) {
  const [selected, setSelected] = useState(0);

  if (termOptions.length < 2) return null;

  return (
    <div>
      <p className="text-sm font-semibold text-ink">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
        {termOptions.map((term, index) => {
          const isSelected = index === selected;
          return (
            <button
              key={term}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => setSelected(index)}
              className={
                isSelected
                  ? "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full bg-blue px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
                  : "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-grey-300 bg-white px-5 py-2.5 text-sm font-medium text-ink hover:bg-grey-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
              }
            >
              {term}
            </button>
          );
        })}
      </div>
    </div>
  );
}
