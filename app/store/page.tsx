import type { Metadata } from "next";

import { SpecRenderer } from "@/components/SpecRenderer";
import { buildPageMetadata } from "@/lib/seo/site-metadata";
import { buildStoreIndexSpec } from "@/lib/store/specs/store";

/**
 * The store index (Online Store Phase 0, Slice 1). Reachable by URL but
 * linked from nowhere — the launch (menu entry, homepage section) is
 * Slice 4. Until then every store route carries `noindex` and stays out
 * of the sitemap (plan amendment G4).
 */
export const metadata: Metadata = {
  ...buildPageMetadata({
    title: "Online Store",
    description:
      "The HACIEN store: products with firm prices where a price is committed, and software subscriptions shown for enquiry. Everything is sourced per order; request a quotation on any item.",
    path: "/store",
  }),
  robots: { index: false, follow: false },
};

export default function StoreIndexPage() {
  return <SpecRenderer spec={buildStoreIndexSpec()} />;
}
