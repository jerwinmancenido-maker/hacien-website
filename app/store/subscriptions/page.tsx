import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { SpecRenderer } from "@/components/SpecRenderer";
import { buildPageMetadata } from "@/lib/seo/site-metadata";
import { isAnnualLicencesShelfEnabled, SOFTWARE_LICENCES_SHELF_NAME } from "@/lib/store/flags";
import { buildShelfListingSpec } from "@/lib/store/specs/store";

/**
 * The second shelf's listing: 1-year annual software licences (one-time
 * payment, manual renewal). Built but OFF (Stage 1, P-4d): while
 * HACIEN_ANNUAL_LICENCES_SHELF is not "on" the route redirects (307) to
 * /store, is noindex, and is out of the sitemap.
 */
export const metadata: Metadata = isAnnualLicencesShelfEnabled()
  ? buildPageMetadata({
      title: "Software Licences",
      description: `${SOFTWARE_LICENCES_SHELF_NAME} on the HACIEN store. Consumption-billed services are handled by quotation.`,
      path: "/store/subscriptions",
    })
  : { robots: { index: false, follow: false } };

export default function StoreSubscriptionsPage() {
  if (!isAnnualLicencesShelfEnabled()) redirect("/store");
  return <SpecRenderer spec={buildShelfListingSpec("subscriptions")} />;
}
