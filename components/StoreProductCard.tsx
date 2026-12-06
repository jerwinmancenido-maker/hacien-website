/**
 * StoreProductCard — the store's own card (build plan, Slice 1). Store
 * entries are NEVER fed to the legacy `ProductCard`: that card renders
 * `availability` verbatim (a legacy display literal) and links every card
 * to a legacy product route. This card renders the store treatment —
 * category, name, description, the PriceBlock, and the standing
 * quotation route — and, until Slice 2 ships the store product
 * template, it renders UNLINKED (plan amendment P1-8): the name is
 * plain text and no element points at a `/store/[slug]` URL.
 */

import Link from "next/link";

import { categories, type StoreProduct } from "@/data/products";
import { PriceBlock } from "@/components/PriceBlock";

export function StoreProductCard({ product }: { product: StoreProduct }) {
  const category = categories.find((item) => item.slug === product.categorySlug);

  return (
    <article className="surface lift flex h-full flex-col overflow-hidden rounded-lg">
      {product.image ? (
        <div className="relative h-44 overflow-hidden bg-grey-100">
          {/* eslint-disable-next-line @next/next/no-img-element -- catalogue photo URLs are not in the image optimizer allowlist */}
          <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
        </div>
      ) : null}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-grey-600">
          <span>{category?.name ?? ""}</span>
          {product.publisher ? <span>{product.publisher}</span> : null}
        </div>
        <h3 className="mt-2 text-lg font-semibold text-ink">{product.name}</h3>
        <p className="mt-3 flex-1 text-sm leading-6 text-grey-600">{product.shortDescription}</p>
        {product.termOptions && product.termOptions.length > 0 ? (
          <p className="mt-3 text-xs leading-5 text-grey-600">
            Terms available: {product.termOptions.join(", ")}
          </p>
        ) : null}
        <div className="mt-5">
          <PriceBlock product={product} />
        </div>
        <Link
          href="/quote"
          className="interactive-link mt-4 inline-flex cursor-pointer text-sm font-medium text-blue"
        >
          Request a quotation
        </Link>
      </div>
    </article>
  );
}
