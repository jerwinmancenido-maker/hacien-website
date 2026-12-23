import { LegalDocument, legalMetadata } from "@/app/policies/_lib/document";
import { refundPolicyPage } from "@/app/policies/_lib/content";

export const metadata = legalMetadata(refundPolicyPage);

export default function RefundPolicyPage() {
  return <LegalDocument page={refundPolicyPage} />;
}
