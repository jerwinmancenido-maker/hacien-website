import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SpecRenderer } from "@/components/SpecRenderer";
import { getVisibleStoreProductBySlug, visibleStoreProducts } from "@/lib/store/catalogue";
import { buildStoreProductMetadata, buildStoreProductSpec } from "@/lib/store/specs/store";

/**
 * The store product template (Online Store Phase 0, Slice 2). A slug
 * resolves ONLY through the store visibility selectors: unknown slugs,
 * legacy catalogue slugs, `hidden` entries, and malformed entries all
 * answer 404 here (plan amendment G17 — the selector-level behaviour is
 * pinned in the catalogue specs; this route is pinned directly in the
 * Slice 2 specs). The Slice 4 shell launch lifted the pre-launch
 * `noindex` (amendment G4); visible entries are indexable and join the
 * sitemap through the generation rule in app/sitemap.ts.
 *
 * The 404 is a REAL 404, enforced at the router: the visible store
 * slugs are the route's static params and `dynamicParams` is off — the
 * same pattern as the legacy /product/[slug]. A merely dynamic route
 * would stream the app's loading shell first and answer 200 with the
 * not-found UI inside (a soft 404); the Slice 2 live check caught
 * exactly that, so the params are pinned in the specs. The catalogue
 * is a static data file rebuilt on every deploy, so prerendering the
 * listed slugs costs nothing. The `notFound()` calls below stay as
 * defence in depth for the metadata and page paths.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return visibleStoreProducts().map((entry) => ({ slug: entry.slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = getVisibleStoreProductBySlug(slug);
  if (!product) notFound();
  return buildStoreProductMetadata(product);
}

export default async function StoreProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = getVisibleStoreProductBySlug(slug);
  if (!product) notFound();
  return <SpecRenderer spec={buildStoreProductSpec(product)} />;
}
