/** Confirmed company facts (Jerwin, Nov 2, 2026). Wording is exact. No registration numbers. */

export const registeredCompanyName = "HACIEN INFORMATION TECHNOLOGY SOLUTIONS";

export const founderLine =
  "Based in Ortigas Center, Pasig City, HACIEN provides quotation-driven, multi-category procurement for Philippine businesses and government agencies.";

export const supplyItems = [
  {
    title: "IT & Office Technology",
    text: "Laptops, desktops, workstations, monitors, printers/scanners, UPS & power protection, enterprise networking & Wi-Fi, CCTV & security systems, structured cabling, and licensed software.",
  },
  {
    title: "Tools, Hardware Materials & General Merchandise",
    text: "Power and hand tools, hardware and maintenance materials, training/workshop equipment, office supplies, and custom-sourced commercial items (excluding products requiring special regulatory licenses such as FDA or DOH-LTO).",
  },
] as const;

export const supplyException =
  "(excluding products requiring special regulatory licenses such as FDA or DOH-LTO)";

export const supplyLead =
  "IT & Office Technology. Tools, Hardware Materials & General Merchandise.";

/** One brand in the list of brands HACIEN can source. Brands render as
 *  plain text names only (Stage 1, P-4e): no maker logos, no maker colours
 *  or lettering. */
export type CarriedBrand = {
  name: string;
};

export type BrandCategory = {
  name: string;
  description: string;
  brands: readonly CarriedBrand[];
};

/** The full list of brands HACIEN carries — ONE source of truth for the
 *  homepage section, the /brands page, and the AI chat knowledge.
 *  Canonical names per the approved brands plan/mock (REQ-WEB-BRANDS-001):
 *  Cisco Meraki and HPE Aruba Networking count as brands distinct from
 *  Cisco and Hewlett Packard Enterprise. 77 category tiles, 72 unique. */
export const brandCategories: readonly BrandCategory[] = [
  {
    name: "Laptops, Desktops & Mobile",
    description: "Business notebooks, desktops, tablets and phones.",
    brands: [
      { name: "Dell" },
      { name: "HP" },
      { name: "Lenovo" },
      { name: "Apple" },
      { name: "Asus" },
      { name: "Acer" },
      { name: "Microsoft" },
      { name: "Samsung" },
      { name: "Huawei" },
      { name: "Xiaomi" },
      { name: "Oppo" },
      { name: "Nokia" },
    ],
  },
  {
    name: "Printing, Displays & Collaboration",
    description: "Printers, scanners, monitors, POS and meeting rooms.",
    brands: [
      { name: "Canon" },
      { name: "Epson" },
      { name: "Brother" },
      { name: "Fujifilm" },
      { name: "HP" },
      { name: "Kodak Alaris" },
      { name: "Honeywell" },
      { name: "Zebra" },
      { name: "Toshiba" },
      { name: "LG" },
      { name: "Samsung" },
      { name: "TCL" },
      { name: "Panasonic" },
      { name: "Zoom" },
      { name: "Avaya" },
    ],
  },
  {
    name: "Servers & Storage",
    description: "Compute, GPU, hyperconverged and enterprise storage.",
    brands: [
      { name: "Dell" },
      { name: "Hewlett Packard Enterprise" },
      { name: "Lenovo" },
      { name: "NVIDIA" },
      { name: "IBM" },
      { name: "Hitachi" },
      { name: "NetApp" },
      { name: "Nutanix" },
      { name: "Synology" },
      { name: "QNAP" },
      { name: "Seagate" },
      { name: "VAST Data" },
    ],
  },
  {
    name: "Networking & Power",
    description: "Switching, wireless, cabling and UPS.",
    brands: [
      { name: "Cisco" },
      { name: "Cisco Meraki" },
      { name: "Juniper Networks" },
      { name: "HPE Aruba Networking" },
      { name: "Arista" },
      { name: "Allied Telesis" },
      { name: "D-Link" },
      { name: "Riverbed" },
      { name: "Panduit" },
      { name: "APC" },
      { name: "Eaton" },
      { name: "Vertiv" },
      { name: "Ubiquiti" },
      { name: "TP-Link" },
      { name: "MikroTik" },
      { name: "CyberPower" },
    ],
  },
  {
    name: "Security & Data Protection",
    description: "Firewalls, endpoint, surveillance and backup.",
    brands: [
      { name: "Fortinet" },
      { name: "Kaspersky" },
      { name: "Tenable" },
      { name: "Akamai" },
      { name: "Dahua" },
      { name: "Hikvision" },
      { name: "Veeam" },
      { name: "Rubrik" },
      { name: "Cohesity" },
      { name: "Commvault" },
    ],
  },
  {
    name: "Software & Cloud",
    description: "Productivity, enterprise and cloud platforms.",
    brands: [
      { name: "Microsoft" },
      { name: "Google Cloud" },
      { name: "Amazon Web Services" },
      { name: "Alibaba Cloud" },
      { name: "Oracle" },
      { name: "SAP" },
      { name: "Red Hat" },
      { name: "VMware" },
      { name: "Adobe" },
      { name: "Autodesk" },
      { name: "Docusign" },
      { name: "OpenText" },
    ],
  },
];

/** Unique carried brand names, in first-appearance order across the
 *  categories (cross-category repeats count once). */
export const carriedBrands: readonly string[] = [
  ...new Set(brandCategories.flatMap((category) => category.brands.map((brand) => brand.name))),
];

/** The 24 brands featured in the homepage section grid, in mock order. */
export const featuredBrandNames = [
  "Dell",
  "HP",
  "Lenovo",
  "Apple",
  "Asus",
  "Acer",
  "Microsoft",
  "Samsung",
  "Cisco",
  "Canon",
  "Epson",
  "APC",
  "Fortinet",
  "Hikvision",
  "Dahua",
  "Huawei",
  "NVIDIA",
  "IBM",
  "Oracle",
  "Adobe",
  "VMware",
  "LG",
  "Panasonic",
  "Synology",
] as const;

/** Short form for prose contexts (about/contact lines) — a 72-name comma
 *  list is never rendered as a paragraph. */
export const brandsSummaryLine = "more than 70 leading brands";

/** The reseller disclaimer (Stage 1, P-4e), word for word: shown wherever
 *  the brand list is shown. */
export const resellerDisclaimer =
  "HACIEN is an independent reseller and is not an authorized dealer or distributor of these brands unless stated. Items are sourced per order through local Philippine distributors and suppliers.";

export const brandPhrases = [
  "leading industrial tool and hardware brands upon client specification",
  "sourced per order through local Philippine distributors and suppliers",
] as const;

export const brandsLine = [...carriedBrands, ...brandPhrases].join(", ");

export const deliveryLine =
  "Nationwide across the Philippines. Direct dispatch in Metro Manila (NCR) and nearby provinces, and insured land/air/sea cargo forwarding to Luzon, Visayas, and Mindanao. Delivery fee quoted per order.";

export const deliveryClauses = [
  "Nationwide across the Philippines.",
  "Direct dispatch in Metro Manila (NCR) and nearby provinces.",
  "Insured land/air/sea cargo forwarding to Luzon, Visayas, and Mindanao.",
  "Delivery fee quoted per order.",
] as const;

export const showroomNote = "Walk-in visits and pick-ups are by prior appointment.";
export const appointmentNote = showroomNote;

export const replyTime =
  "Within 1 business day (Monday to Friday, 9:00 AM – 6:00 PM PHT, excluding holidays).";

export const registrationPapersNote =
  "Registration papers are not published online. They are provided on private request for accreditation.";

/** Status only. No registration numbers or tax/registration details. */
export const registrationStatuses = [
  { label: "DTI Registered Sole Proprietorship", status: "" },
  {
    label:
      "BIR Registered Taxpayer",
    status: "",
  },
  { label: "Pasig City Mayor's / Business Permit", status: "" },
  { label: "PhilGEPS Registered Supplier", status: "" },
] as const;

export const insightAuthor = "HACIEN Team";

export const companyContact = {
  legalName: "HACIEN Information Technology Solutions",
  email: "info@haciensolutions.com",
  salesEmail: "sales@haciensolutions.com",
  contactInstruction:
    "Use the chat so HACIEN can route the inquiry to the right team.",
  addressLabel: "Office address",
  addressLines: [
    "Unit D, 6th Floor, Suntree Tower",
    "13 Meralco Avenue, Ortigas Center",
    "Brgy. San Antonio, Pasig City",
    "Metro Manila 1605, Philippines",
  ],
  addressOneLine:
    "Unit D, 6th Floor, Suntree Tower, 13 Meralco Avenue, Ortigas Center, Brgy. San Antonio, Pasig City, Metro Manila 1605, Philippines",
  appointmentNote,
  showroomNote,
  replyTime,
};
