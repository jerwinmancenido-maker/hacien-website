"use client";

/**
 * TermSelector — the Shelf-2 term choice (build plan, Decision C catalog):
 * monthly/annual-style term options presented as bound data.
 *
 * Phase 0 note: an entry carries ONE selling price (Decision A), so the
 * selector does not recompute a price. The selection is LOCAL component
 * state only: it is not bound to any enquiry line today, and nothing
 * outside this component reads it — a term a visitor picks here travels
 * nowhere yet. Slice 3 must add the binding (value/onChange) when its
 * enquiry lines start carrying the plan, the chosen term and the seats
 * (§6 per-shelf line fields). Price-per-term data, if it ever arrives,
 * lands in the catalogue model, not in this component.
 *
 * Keyboard behaviour follows the ARIA radio-group pattern: the group is
 * a single Tab stop (roving tabindex — only the selected option is
 * tabbable; the first option is selected by default, so there is always
 * exactly one Tab stop), Arrow keys move focus and selection together
 * with wrap-around, Home/End jump to the first/last option, and
 * Enter/Space activate the focused option through the native button
 * click.
 *
 * Built natively first, then registered in the catalog (A2UI rule 2);
 * specs may name it directly, and the store template composes it.
 */

import { useRef, useState, type KeyboardEvent } from "react";

export function TermSelector({
  termOptions,
  label = "Billing term",
}: {
  termOptions: readonly string[];
  label?: string;
}) {
  const [selected, setSelected] = useState(0);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  if (termOptions.length < 2) return null;

  const selectAndFocus = (index: number) => {
    setSelected(index);
    optionRefs.current[index]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = termOptions.length - 1;
    let next: number | null = null;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        next = index === last ? 0 : index + 1;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        next = index === 0 ? last : index - 1;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = last;
        break;
      default:
        return;
    }
    event.preventDefault();
    selectAndFocus(next);
  };

  return (
    <div>
      <p className="text-sm font-semibold text-ink">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
        {termOptions.map((term, index) => {
          const isSelected = index === selected;
          return (
            <button
              key={`${index}-${term}`}
              ref={(element) => {
                optionRefs.current[index] = element;
              }}
              type="button"
              role="radio"
              aria-checked={isSelected}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setSelected(index)}
              onKeyDown={(event) => handleKeyDown(event, index)}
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
