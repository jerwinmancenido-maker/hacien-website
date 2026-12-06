/**
 * StoreEmptyState — the store's honest empty-state block (build plan,
 * Decision C catalog): the store-wide rules plus the plain statement
 * that nothing is listed yet, with the routes out. It mirrors the
 * empty state ShelfSection renders on /store itself — the same rules
 * list and panel — for the surfaces that announce the store without
 * being a shelf: the homepage store section (Slice 4) renders it at
 * zero entries. No placeholder products, no invented prices.
 *
 * Built natively first, then registered in the catalog (A2UI rule 2);
 * the section's heading and closing band are their own catalog
 * components, composed by the spec.
 */

import Link from "next/link";

import type { ShelfLink } from "@/components/ShelfSection";

export function StoreEmptyState({
  rules,
  emptyHeading,
  emptyText,
  links,
}: {
  rules: readonly string[];
  emptyHeading: string;
  emptyText: string;
  links: readonly ShelfLink[];
}) {
  return (
    <div>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {rules.map((rule) => (
          <li
            key={rule}
            className="rounded-lg border border-grey-200 bg-grey-50 px-4 py-3 text-sm leading-6 text-grey-700"
          >
            {rule}
          </li>
        ))}
      </ul>
      <div className="mt-8 rounded-lg border border-grey-200 bg-white p-6 sm:p-8">
        <h3 className="text-lg font-semibold text-ink">{emptyHeading}</h3>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-grey-600">{emptyText}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          {links.map((link) =>
            link.primary ? (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full bg-blue px-6 py-3 text-center text-sm font-medium text-white hover:bg-blue-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
              >
                {link.label}
              </Link>
            ) : (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-grey-300 bg-white px-6 py-3 text-center text-sm font-medium text-ink hover:bg-grey-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
              >
                {link.label}
              </Link>
            ),
          )}
        </div>
      </div>
    </div>
  );
}
