import { type CarriedBrand } from "@/data/companyContact";

/** One brand tile: the brand's name as plain text (Stage 1, P-4e: no
 *  maker logos), on the light compact tile from the approved brands mock. */
export function BrandTile({ brand }: { brand: CarriedBrand }) {
  return (
    <div className="flex h-16 min-w-0 items-center justify-center overflow-hidden rounded-2xl bg-grey-100 p-2.5 max-sm:h-[58px] max-sm:rounded-[14px] max-sm:p-2">
      <div className="text-center text-[16.5px] font-bold leading-[1.1] tracking-[0.01em] text-ink max-sm:text-[13.5px]">
        {brand.name}
      </div>
    </div>
  );
}

export function BrandGrid({ brands }: { brands: readonly CarriedBrand[] }) {
  return (
    <div className="mt-[26px] grid grid-cols-3 gap-2 min-[561px]:gap-2.5 md:grid-cols-4 lg:grid-cols-6 [&>*]:min-w-0">
      {brands.map((brand, index) => (
        <BrandTile key={`${brand.name}-${index}`} brand={brand} />
      ))}
    </div>
  );
}
