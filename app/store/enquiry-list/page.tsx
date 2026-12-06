import type { Metadata } from "next";

import { SpecRenderer } from "@/components/SpecRenderer";
import { buildPageMetadata } from "@/lib/seo/site-metadata";
import { buildEnquiryListSpec } from "@/lib/store/specs/store";

/**
 * The enquiry-list page (Online Store Phase 0, Slice 3). A static
 * sibling of `/store/[slug]`, so this route — not the template —
 * answers `/store/enquiry-list`; the slug stays reserved for it
 * (pinned in the catalogue specs). This route KEEPS `noindex` and
 * stays out of the sitemap after the Slice 4 launch — a personal
 * utility page, mirroring /track's settled posture — while the browse
 * routes' `noindex` lifted at launch (amendment G4). The cart surface
 * itself is the EnquiryCart catalog
 * component, reading the client-owned lists through the
 * EnquiryListProvider mounted in the root layout.
 */
export const metadata: Metadata = {
  ...buildPageMetadata({
    title: "Enquiry list",
    description:
      "Your HACIEN enquiry list: the store items you collected, ready to send as one enquiry per shelf for a quotation.",
    path: "/store/enquiry-list",
  }),
  robots: { index: false, follow: false },
};

export default function EnquiryListPage() {
  return (
    <SpecRenderer spec={buildEnquiryListSpec(process.env.TURNSTILE_SITE_KEY || "")} />
  );
}
