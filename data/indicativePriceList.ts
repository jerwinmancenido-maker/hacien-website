/**
 * The indicative hardware price list (Stage 1, P-4): editorial copy on
 * /store/products, shown above the store feed shelf. Names and prices are
 * the approved list, word for word; they are display copy, not catalogue
 * entries, so they never reach the enquiry list, the sitemap or the ERP
 * feed. No supplier names. Final price and availability are confirmed in
 * the written quotation.
 */

export const INDICATIVE_PRICE_LABEL =
  "Indicative prices in Philippine pesos (PHP). Final price and availability are confirmed in your written quotation.";

export type IndicativePriceItem = { name: string; price: string };

export const indicativePriceItems: readonly IndicativePriceItem[] = [
  { name: "Dell PowerEdge R360 server (4C / 16GB / H355)", price: "₱273,080" },
  { name: "Lenovo ThinkSystem ST45 V3 server (EPYC 4124P / 16GB)", price: "₱294,880" },
  { name: "Lenovo ThinkPad E14 Gen 7 laptop (Core Ultra 5 / 16GB / 512GB)", price: "₱111,540" },
  { name: "Dell Pro 27 Plus P2726H 27\" monitor", price: "₱15,390" },
  { name: "Samsung Essential 24\" FHD monitor (LS24HG310EEXXP)", price: "₱7,500" },
  { name: "Canon LBP122dw mono laser printer", price: "₱16,630" },
  { name: "Canon PIXMA G4770 wireless ink-tank printer", price: "₱15,990" },
  { name: "AWP AID2000 Pro LCD 2000VA UPS", price: "₱7,900" },
];
