import { Hero } from "@/components/Hero";
import { PremiumStatementBand } from "@/components/EnterpriseImagery";
import { TrustV3 } from "@/components/HomeV3Sections";
import {
  HomeBrandsSection,
  HomeBuyingSteps,
  HomeCTABand,
  HomeDeliveryWarranty,
} from "@/components/HomeVariantASections";
import { SpecRenderer } from "@/components/SpecRenderer";
import { getCmsMetadata } from "@/lib/cms/seo";
import { buildHomeStoreSectionSpec } from "@/lib/store/specs/store";
import { VA_SECTION, VA_WRAP } from "@/lib/variant-a";

export const metadata = getCmsMetadata("homepage");

export default function Home() {
  return (
    <div className="bg-[#0B0C10]">
      <Hero />
      <PremiumStatementBand />
      <HomeBuyingSteps />
      <HomeBrandsSection />
      {/* The store launch section (Online Store Phase 0, Slice 4):
          spec-described, mounted into the homepage — the rest of the
          homepage is not converted. The va-scope layer adapts the
          catalog components' light palette to the homepage's dark
          canvas, the same mechanism /products and /quote use. */}
      <div className="va-scope">
        <div className={`${VA_WRAP} ${VA_SECTION}`}>
          <SpecRenderer spec={buildHomeStoreSectionSpec()} />
        </div>
      </div>
      <TrustV3 />
      <HomeDeliveryWarranty />
      <HomeCTABand />
    </div>
  );
}
