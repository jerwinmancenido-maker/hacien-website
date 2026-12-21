import type { Metadata } from "next";

import { SpecRenderer } from "@/components/SpecRenderer";
import { buildPageMetadata } from "@/lib/seo/site-metadata";
import { buildStoreIndexSpec } from "@/lib/store/specs/store";

/**
 * The store index (Online Store Phase 0, Slice 1; launched in Slice 4).
 * The Slice 4 shell launch lifted the pre-launch `noindex` (amendment
 * G4) from the browse routes and added them to the sitemap; only
 * `/store/enquiry-list` keeps `noindex`, as a personal utility page.
 */
export const metadata: Metadata = buildPageMetadata({
  title: "Online Store",
  description:
    "The HACIEN store: indicative prices in Philippine pesos (PHP) for common IT items, and firm prices where a price is committed. Everything is sourced per order; request a quotation on any item.",
  path: "/store",
});

export default function StoreIndexPage() {
  return <SpecRenderer spec={buildStoreIndexSpec()} />;
}
