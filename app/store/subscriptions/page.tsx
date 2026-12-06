import type { Metadata } from "next";

import { SpecRenderer } from "@/components/SpecRenderer";
import { buildPageMetadata } from "@/lib/seo/site-metadata";
import { buildShelfListingSpec } from "@/lib/store/specs/store";

/**
 * The subscriptions shelf listing (Online Store Phase 0, Slice 1;
 * launched in Slice 4). Display and enquiry only — no activation is
 * promised on this surface (plan, Decision D). The shell launch lifted
 * the pre-launch `noindex` (amendment G4); the route is indexable and
 * in the sitemap.
 */
export const metadata: Metadata = buildPageMetadata({
  title: "Store Subscriptions",
  description:
    "Software subscriptions on the HACIEN store shelf: fixed-price plans shown with the selling price per term, for enquiry. Consumption-billed services are handled by quotation.",
  path: "/store/subscriptions",
});

export default function StoreSubscriptionsPage() {
  return <SpecRenderer spec={buildShelfListingSpec("subscriptions")} />;
}
