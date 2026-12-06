/**
 * StoreProductCard — the store's own card (build plan, Slice 1). Store
 * entries are NEVER fed to the legacy `ProductCard`: that card renders
 * `availability` verbatim (a legacy display literal) and links every card
 * to a legacy product route. This card renders the store treatment —
 * category, name, description, the PriceBlock, and the standing
 * quotation route.
 *
 * Linking (Slice 2): the card rendered UNLINKED while no store product
 * template existed (plan amendment P1-8). Now that `/store/[slug]`
 * ships in this slice, the image and the name link to the entry's
 * template page. The card only ever renders for visible store entries
 * (the selectors feed it), so every link it makes resolves at the
 * route — the linked contract is pinned in the store page specs.
 */

import Link from "next/link";

import { categories, type StoreProduct } from "@/data/products";
import { PriceBlock } from "@/components/PriceBlock";

export function StoreProductCard({ product }: { product: StoreProduct }) {
  const category = categories.find((item) => item.slug === product.categorySlug);

  return (
    <article className="surface lift flex h-full flex-col overflow-hidden rounded-lg">
      {product.image ? (
        <Link
          href={`/store/${product.slug}`}
          aria-label={product.name}
          className="relative block h-44 overflow-hidden bg-grey-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- catalogue photo URLs are not in the image optimizer allowlist */}
          <img src={product.image} alt="" className="h-full w-full object-cover" />
        </Link>
      ) : null}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-grey-600">
          <span>{category?.name ?? ""}</span>
          {product.publisher ? <span>{product.publisher}</span> : null}
        </div>
        <h3 className="mt-2 text-lg font-semibold text-ink">
          <Link
            href={`/store/${product.slug}`}
            className="hover:text-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
          >
            {product.name}
          </Link>
        </h3>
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
