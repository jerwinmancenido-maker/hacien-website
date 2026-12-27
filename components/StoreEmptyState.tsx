/**
 * StoreEmptyState — the store's honest empty-state block (build plan,
 * Decision C catalog): the plain statement that nothing is listed yet,
 * with the routes out. It mirrors the empty-state panel ShelfSection
 * renders on the shelves, for the surfaces that announce the store
 * without being a shelf: the homepage store section (Slice 4) renders
 * it at zero entries. The store's rules are NOT part of this block
 * (Review Board run 131, finding F2: no rule chips on the homepage
 * section; the rules live on the store surfaces, below their content).
 * Its buttons follow the homepage's settled 52px tier (finding F-2).
 * No placeholder products, no invented prices.
 *
 * Built natively first, then registered in the catalog (A2UI rule 2);
 * the section's heading and closing band are their own catalog
 * components, composed by the spec.
 */

import Link from "next/link";

import type { ShelfLink } from "@/components/ShelfSection";

export function StoreEmptyState({
  emptyHeading,
  emptyText,
  links,
  padded = false,
}: {
  emptyHeading: string;
  emptyText: string;
  links: readonly ShelfLink[];
  /** Add the store page's own section framing, for surfaces (the /store
   *  index) where no parent section supplies it. */
  padded?: boolean;
}) {
  const panel = (
      <div className="rounded-[24px] border border-grey-200 bg-white p-6 sm:p-8">
        {emptyHeading ? <h3 className="text-lg font-semibold text-ink">{emptyHeading}</h3> : null}
        {emptyText ? <p className="mt-2 max-w-2xl text-sm leading-6 text-grey-600">{emptyText}</p> : null}
        <div className={emptyHeading || emptyText ? "mt-5 flex flex-wrap gap-3" : "flex flex-wrap gap-3"}>
          {links.map((link) =>
            link.primary ? (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex h-[52px] cursor-pointer items-center justify-center rounded-full bg-blue px-[30px] text-center text-[15px] font-medium text-white hover:bg-blue-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
              >
                {link.label}
              </Link>
            ) : (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex h-[52px] cursor-pointer items-center justify-center rounded-full border border-grey-300 bg-white px-[30px] text-center text-[15px] font-medium text-ink hover:bg-grey-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
              >
                {link.label}
              </Link>
            ),
          )}
        </div>
      </div>
  );
  if (!padded) return <div>{panel}</div>;
  return (
    <section className="px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">{panel}</div>
    </section>
  );
}
