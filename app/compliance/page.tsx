import type { Metadata } from "next";
import Link from "next/link";
import { DocumentPageShell } from "@/components/DocumentLayout";
import { birBadgeAlt, birBadgeLabel, birRmcCaption } from "@/components/Footer";
import { registrationPapersNote, registrationStatuses } from "@/data/companyContact";
import { buildPageMetadata } from "@/lib/seo/site-metadata";

const registrationSentence = "HACIEN Information Technology Solutions is registered with the Bureau of Internal Revenue. We display our BIR Registration Seal Badge (issued via BIR ORUS under RMC No. 38-2026; mandatory display currently suspended under RMC No. 113-2026). Scan the QR code on the badge to verify our registration with the BIR.";

export const metadata: Metadata = buildPageMetadata({
  title: "Government Compliance",
  description: registrationSentence,
  path: "/compliance",
});

const linkClass = "font-semibold text-blue hover:text-blue-dark";

export default function CompliancePage() {
  return (
    <DocumentPageShell eyebrow="" title="Government Compliance" description={registrationSentence} meta={[]} plain>
      <div className="w-fit max-w-full justify-self-start border border-grey-200 bg-white p-2">
        {/* Official BIR seal, resized to 960x344 (Stage 1, 9.4b); its QR payload is unchanged. */}
        {/* eslint-disable-next-line @next/next/no-img-element -- BIR RMC No. 38-2026 requires the seal unaltered; next/image recompresses it */}
        <img
          src="/brand/bir-registration-badge.png"
          alt={birBadgeAlt()}
          width={960}
          height={344}
          className="block h-auto w-[480px] max-w-full"
          decoding="async"
        />
      </div>
      <p>
        <span className="block whitespace-nowrap">{birBadgeLabel()}</span>
        <span className="block whitespace-nowrap">{birRmcCaption}</span>
      </p>
      <p>Scan the QR code on the badge to verify our registration with the BIR.</p>
      <ul className="list-disc space-y-2 pl-5 text-ink">
        {registrationStatuses.map((item) => (
          <li key={item.label}>{item.label}</li>
        ))}
      </ul>
      <p>
        {registrationPapersNote}{" "}
        <Link href="/legal" className={linkClass}>
          See Business and Legal Information
        </Link>
      </p>
    </DocumentPageShell>
  );
}
