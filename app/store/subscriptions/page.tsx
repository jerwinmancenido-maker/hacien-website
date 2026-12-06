import type { Metadata } from "next";

import { SpecRenderer } from "@/components/SpecRenderer";
import { buildPageMetadata } from "@/lib/seo/site-metadata";
import { buildShelfListingSpec } from "@/lib/store/specs/store";

/**
 * The subscriptions shelf listing (Online Store Phase 0, Slice 1).
 * Display and enquiry only — no activation is promised on this surface
 * (plan, Decision D). Part of the unlinked, `noindex` store surface
 * until the Slice 4 launch (plan amendment G4).
 */
export const metadata: Metadata = {
  ...buildPageMetadata({
    title: "Store Subscriptions",
    description:
      "Software subscriptions on the HACIEN store shelf: fixed-price plans shown with the selling price per term, for enquiry. Consumption-billed services are handled by quotation.",
    path: "/store/subscriptions",
  }),
  robots: { index: false, follow: false },
};

export default function StoreSubscriptionsPage() {
  return <SpecRenderer spec={buildShelfListingSpec("subscriptions")} />;
}
