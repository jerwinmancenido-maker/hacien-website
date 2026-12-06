import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SpecRenderer } from "@/components/SpecRenderer";
import { getVisibleStoreProductBySlug } from "@/lib/store/catalogue";
import { buildStoreProductMetadata, buildStoreProductSpec } from "@/lib/store/specs/store";

/**
 * The store product template (Online Store Phase 0, Slice 2). A slug
 * resolves ONLY through the store visibility selectors: unknown slugs,
 * legacy catalogue slugs, `hidden` entries, and malformed entries all
 * answer 404 here (plan amendment G17 — the selector-level behaviour is
 * pinned in the catalogue specs; this route is pinned directly in the
 * Slice 2 specs). Part of the unlinked, `noindex` store surface until
 * the Slice 4 launch (amendment G4).
 */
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
