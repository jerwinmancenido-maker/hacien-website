import type { Metadata } from "next";

import { SpecRenderer } from "@/components/SpecRenderer";
import { buildPageMetadata } from "@/lib/seo/site-metadata";
import { buildShelfListingSpec } from "@/lib/store/specs/store";

/**
 * The products shelf listing (Online Store Phase 0, Slice 1). Part of
 * the unlinked, `noindex` store surface until the Slice 4 launch
 * (plan amendment G4).
 */
export const metadata: Metadata = {
  ...buildPageMetadata({
    title: "Store Products",
    description:
      "Products on the HACIEN store shelf: firm selling prices where a price is committed, indicative prices labelled as a guide, everything sourced per order.",
    path: "/store/products",
  }),
  robots: { index: false, follow: false },
};

export default function StoreProductsPage() {
  return <SpecRenderer spec={buildShelfListingSpec("products")} />;
}
