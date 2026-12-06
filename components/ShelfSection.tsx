/**
 * ShelfSection — one shelf's area on a store surface (build plan,
 * Decision C catalog): its heading, the shelf's plain-words rules, and
 * the bound grid region of store cards. A shelf with no entries renders
 * its honest empty state instead — the rules, a plain statement that
 * nothing is listed yet, and the browsing + quotation routes. No
 * placeholder products, no invented prices (plan, Slice 1).
 */

import Link from "next/link";

import type { StoreProduct } from "@/data/products";
import { SectionHeading } from "@/components/SectionHeading";
import { StoreProductCard } from "@/components/StoreProductCard";

export interface ShelfLink {
  href: string;
  label: string;
  /** The shelf's primary route out (rendered as the filled pill). */
  primary?: boolean;
}

export function ShelfSection({
  eyebrow,
  title,
  description,
  rules,
  products,
  emptyHeading,
  emptyText,
  links,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  rules: readonly string[];
  products: readonly StoreProduct[];
  emptyHeading: string;
  emptyText: string;
  links: readonly ShelfLink[];
}) {
  const count = products.length;
  const gridCols =
    count === 1
      ? "grid-cols-1 max-w-xl"
      : count === 2
        ? "grid-cols-1 sm:grid-cols-2 max-w-4xl"
        : count === 3
          ? "grid-cols-1 md:grid-cols-3"
          : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <section className="px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <SectionHeading eyebrow={eyebrow} title={title} description={description} />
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
        {count > 0 ? (
          <div className={`mt-8 grid gap-6 ${gridCols}`}>
            {products.map((product) => (
              <StoreProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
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
        )}
      </div>
    </section>
  );
}
