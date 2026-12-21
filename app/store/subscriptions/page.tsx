import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { SpecRenderer } from "@/components/SpecRenderer";
import { buildPageMetadata } from "@/lib/seo/site-metadata";
import { SOFTWARE_LICENCES_SHELF_NAME, SUBSCRIPTIONS_SHELF_ENABLED } from "@/lib/store/flags";
import { buildShelfListingSpec } from "@/lib/store/specs/store";

/**
 * The second shelf's listing: 1-year annual software licences (one-time
 * payment, manual renewal). Built but OFF (Stage 1, P-4d): while
 * SUBSCRIPTIONS_SHELF_ENABLED is false the route redirects (307) to
 * /store, is noindex, and is out of the sitemap.
 */
export const metadata: Metadata = SUBSCRIPTIONS_SHELF_ENABLED
  ? buildPageMetadata({
      title: "Software Licences",
      description: `${SOFTWARE_LICENCES_SHELF_NAME} on the HACIEN store. Consumption-billed services are handled by quotation.`,
      path: "/store/subscriptions",
    })
  : { robots: { index: false, follow: false } };

export default function StoreSubscriptionsPage() {
  if (!SUBSCRIPTIONS_SHELF_ENABLED) redirect("/store");
  return <SpecRenderer spec={buildShelfListingSpec("subscriptions")} />;
}
