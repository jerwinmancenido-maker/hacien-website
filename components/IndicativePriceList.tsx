/**
 * IndicativePriceList — the editorial indicative price list on
 * /store/products (Stage 1, P-4): a heading, the verbatim PHP label, and
 * one row per item (name, price). Display copy only: no cart button, no
 * product link, no stock claim. It sits above the store feed shelf.
 *
 * Built natively first, then registered in the catalog (A2UI rule 2).
 */

import { SectionHeading } from "@/components/SectionHeading";
import type { IndicativePriceItem } from "@/data/indicativePriceList";

export function IndicativePriceList({
  title,
  label,
  items,
}: {
  title: string;
  label: string;
  items: readonly IndicativePriceItem[];
}) {
  return (
    <section className="px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <SectionHeading title={title} description={label} />
        <div className="mt-8 rounded-[24px] border border-grey-200 bg-white px-5 sm:px-8">
          <ul className="divide-y divide-grey-200">
            {items.map((item) => (
              <li
                key={item.name}
                className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
              >
                <span className="text-sm leading-6 text-ink sm:text-base">{item.name}</span>
                <span className="shrink-0 text-base font-semibold text-ink tabular-nums">
                  {item.price}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
