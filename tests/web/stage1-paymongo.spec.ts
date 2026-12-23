import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import sitemap from "@/app/sitemap";
import { generateMetadata as staffCardMetadata } from "@/app/c/[id]/page";
import {
  cancellationsAndReturnsBlocks,
  legalPage,
  ONE_TIME_PAYMENTS_CLAUSE,
  policiesPage,
  policyHistoryPage,
  privacyPage,
  refundPolicyPage,
  REFUND_TIMING_TEXT,
  REPORTING_WINDOWS_STANDALONE_TEXT,
  REPORTING_WINDOWS_TEXT,
  termsOfSalePage,
  termsPage,
  warrantyPage,
} from "@/app/policies/_lib/content";
import { legalPagePlainText } from "@/app/policies/_lib/document";
import { siteFooterPolicyLinks } from "@/app/policies/_lib/links";
import { footerIdentityLine } from "@/components/Footer";
import { brandCategories, resellerDisclaimer } from "@/data/companyContact";
import faqData from "@/config/faq-data.json";
import { getFaqContent, getHelpContent, getNavigationContent } from "@/lib/cms/content";
import { staticSitemapRoutes } from "@/lib/cms/inventory";

/**
 * Stage 1 (PayMongo compliance patch) pins. The rendered-site checks
 * (raw <main> HTML on every public page, the 307, the badge bytes) are
 * QA evidence from `next build` + `next start` + curl in the PR body;
 * these specs pin the sources those pages are built from.
 */

const ROOT = process.cwd();
const SOURCE_DIRS = ["app", "components", "data", "lib", "config"];

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(path.join(ROOT, dir))) {
    const rel = path.join(dir, name);
    const full = path.join(ROOT, rel);
    if (statSync(full).isDirectory()) sourceFiles(rel, out);
    else if (/\.(tsx?|json)$/.test(name)) out.push(rel);
  }
  return out;
}

const files = SOURCE_DIRS.flatMap((dir) => sourceFiles(dir));

describe("P-2: the refund page and Terms of Sale section 11 share one source", () => {
  it("renders the section 11 blocks themselves, not a copy", () => {
    const section11 = termsOfSalePage.sections.find(
      (section) => section.title === "11. Cancellations, changes and returns",
    );
    expect(section11?.blocks).toEqual(cancellationsAndReturnsBlocks);
    const refundSection = refundPolicyPage.sections.find(
      (section) => section.title === "Cancellations, changes and returns",
    );
    expect(refundSection?.blocks).toBe(cancellationsAndReturnsBlocks);
  });

  it("carries the section 6 windows, the refund wording and the one-time clause word for word", () => {
    const text = legalPagePlainText(refundPolicyPage);
    expect(refundPolicyPage.title).toBe("Return, Refund, and Cancellation Policy");
    // Terms of Sale section 6 keeps its bold lead-in, byte for byte.
    expect(REPORTING_WINDOWS_TEXT).toBe(
      "**Reporting problems after delivery:** report missing, wrong or damaged contents within **3 days** of delivery. Report **visible physical damage within 24 hours**. Report by email (sales@haciensolutions.com) or Viber, with your DR number and photos.",
    );
    expect(legalPagePlainText(termsOfSalePage)).toContain(REPORTING_WINDOWS_TEXT);
    // The refund page's heading already names the topic, so its paragraph
    // carries the same windows without the lead-in (no doubled words).
    expect(REPORTING_WINDOWS_STANDALONE_TEXT).toBe(
      "Report missing, wrong or damaged contents within **3 days** of delivery. Report **visible physical damage within 24 hours**. Report by email (sales@haciensolutions.com) or Viber, with your DR number and photos.",
    );
    const reporting = refundPolicyPage.sections.find(
      (section) => section.title === "Reporting problems after delivery",
    );
    expect(reporting?.blocks).toEqual([{ kind: "p", text: REPORTING_WINDOWS_STANDALONE_TEXT }]);
    expect(text).not.toContain("**Reporting problems after delivery:**");
    expect(text).toContain(REFUND_TIMING_TEXT);
    expect(text).toContain(ONE_TIME_PAYMENTS_CLAUSE);
    expect(text).toContain("as the law requires");
  });

  it("names itself as part of Terms of Sale v1.4 and points warranty claims to /warranty first", () => {
    expect(refundPolicyPage.versionLine).toContain("Part of the Terms of Sale, version 1.4");
    const first = refundPolicyPage.intro[0];
    expect(first.kind === "p" && first.text).toContain("[Warranty and Returns](/warranty)");
    // The section 11 anchor the refund page links to is never renumbered.
    expect(legalPagePlainText(refundPolicyPage)).toContain(
      "/terms-of-sale#11-cancellations-changes-and-returns",
    );
  });

  it("is linked from the footer Legal group and listed on /policies", () => {
    expect(siteFooterPolicyLinks.map((link) => link.href)).toContain("/refund-policy");
    expect(legalPagePlainText(policiesPage)).toContain(
      "[Return, Refund, and Cancellation Policy](/refund-policy)",
    );
    expect(staticSitemapRoutes).toContain("/refund-policy");
  });
});

describe("P-1, P-3c, P-3d: the legal texts", () => {
  it("Terms of Use v2.3 section 2 and summary carry the approved wording", () => {
    const text = legalPagePlainText(termsPage);
    expect(text).toContain(
      "You can read about our products and services, view indicative PHP prices on our store, build an RFQ list, send inquiries, request quotations, track a request, and contact us. Sending an inquiry or request for quotation does not create an order, and no payment is taken when you submit a request. For a confirmed quotation or confirmed store order, HACIEN accepts one-time online payments in Philippine pesos (PHP) processed through our payment provider, PayMongo, under our [Terms of Sale](/terms-of-sale). HACIEN does not charge recurring or automatic payments. Website screens and PayMongo emails are payment confirmations only; HACIEN issues its own BIR-registered Sales Invoice, and a Collection Receipt when payment is received, as described in our Terms of Sale.",
    );
    expect(text).toContain(
      "Prices shown on this website are indicative prices in Philippine pesos (PHP). Final price, availability, delivery fees, and payment terms are confirmed in our written quotation under our [Terms of Sale](/terms-of-sale).",
    );
    expect(text).toContain(
      "Product pages, indicative PHP prices, specifications, photos and brand names help you plan and describe what you need. Because we source every item per order and keep no office stock, final availability and final prices are confirmed in our written quotation. Brand names and logos belong to their owners.",
    );
    expect(text).not.toContain("does not take orders or payments");
    expect(text).not.toContain("Nothing on the website is a price, offer or promise.");
  });

  it("Privacy v2.9 names PayMongo as a processor in section 7", () => {
    expect(legalPagePlainText(privacyPage)).toContain(
      "PayMongo Philippines, Inc. / PayMongo Payments, Inc.",
    );
  });

  it("Legal v2.1 and the footer carry the identity line; the RSN line stays env-driven", () => {
    expect(footerIdentityLine).toBe(
      "HACIEN Information Technology Solutions — DTI-registered sole proprietorship (DTI Business Name No. 8278010)",
    );
    expect(legalPagePlainText(legalPage)).toContain(
      "DTI-registered sole proprietorship (DTI Business Name No. 8278010)",
    );
    expect(legalPage.versionLine).toContain("Version 2.1");
  });
});

describe("P-4, P-4c, 9.4a: footer price line and FAQ", () => {
  it("the footer statement carries the sitewide PHP line and drops the old one", () => {
    const statement = getNavigationContent().footer.statement ?? "";
    expect(statement).toContain(
      "All prices are in Philippine pesos (PHP). Final price and availability are confirmed in your written quotation.",
    );
    expect(statement).not.toContain("not on this website");
  });

  it("the payment FAQs carry the approved answers, and the warranty answer matches /warranty", () => {
    const answers = new Map(
      getFaqContent().faqSections.flatMap((section) =>
        section.items.map((item) => [item.question, item.answer] as const),
      ),
    );
    expect(answers.get("Does HACIEN collect online payment on this website?")).toBe(
      "Yes. For a confirmed quotation or a store order, customers can pay online in Philippine pesos (PHP) through PayMongo (for example by payment link), or by bank transfer, check or cash. Sending an inquiry or request for quotation does not create an order, and no payment is taken just for sending a request. All payments are one-time; HACIEN does not charge recurring or automatic payments.",
    );
    expect(answers.get("Does the website issue invoices, official receipts, or tax documents?")).toBe(
      "The website and PayMongo payment confirmations are not official invoices or receipts. HACIEN issues its own BIR-registered Sales Invoice, and a Collection Receipt when payment is received.",
    );
    const warranty = answers.get("Are warranty or returns guaranteed from website content?") ?? "";
    expect(warranty).toContain("HACIEN does not give its own warranty.");
    expect(warranty).toContain("brand's or distributor's warranty");
    expect(warranty).not.toContain("verified supplier terms");
    const pricing = answers.get("Does the website confirm final pricing or stock?") ?? "";
    expect(pricing).not.toMatch(/^No\b/);
    expect(pricing).toContain("Philippine pesos (PHP)");
  });

  it("B1: both payment/document FAQ chips are deleted, and no replacement pair is invented", () => {
    const chips = JSON.stringify(getFaqContent().hero.highlights);
    expect(chips).not.toContain("No checkout claim");
    expect(chips).not.toContain("Document caution");
    expect(chips).not.toContain("Online payment");
    expect(chips).not.toContain("Official invoices and receipts are issued by HACIEN");
    expect(getFaqContent().hero.highlights.map((chip) => chip.label)).toEqual(["RFQ-first", "Support path"]);
  });

  it("B1: the help highlight no longer says official documents are not issued", () => {
    expect(JSON.stringify(getHelpContent().hero.highlights)).not.toContain("Official documents are not issued here.");
  });

  it("FAQ 3 carries the locked answer", () => {
    const item = faqData.sections
      .flatMap((section) => section.items)
      .find((entry) => entry.question === "Does the website confirm final pricing or stock?");
    expect(item?.answer).toBe(
      "Prices shown on our store are indicative prices in Philippine pesos (PHP). Because every item is sourced per confirmed order, availability and the final price are confirmed in your written quotation.",
    );
  });
});

describe("P-4e and family vi: brands are plain text, with the reseller disclaimer", () => {
  it("no brand carries a logo, and no maker logo file ships", () => {
    for (const brand of brandCategories.flatMap((category) => category.brands)) {
      expect(Object.keys(brand)).toEqual(["name"]);
    }
    const hits = files.filter((file) => readFileSync(path.join(ROOT, file), "utf8").includes("/brand/logos/"));
    expect(hits).toEqual([]);
    expect(() => readdirSync(path.join(ROOT, "public/brand/logos"))).toThrow();
  });

  it("the disclaimer is word for word, and the old heading is gone", () => {
    expect(resellerDisclaimer).toBe(
      "HACIEN is an independent reseller and is not an authorized dealer or distributor of these brands unless stated. Items are sourced per order through local Philippine distributors and suppliers.",
    );
    for (const file of ["app/brands/page.tsx", "components/HomeVariantASections.tsx"]) {
      const source = readFileSync(path.join(ROOT, file), "utf8");
      expect(source, file).toContain("resellerDisclaimer");
      expect(source, file).toContain("Brands we can source");
      expect(source, file).not.toContain("Brands we carry");
    }
  });
});

describe("P-1b sweep: retired wording is absent from every public source", () => {
  // Families i-v and vii, as exact phrases. Code comments may still say
  // "Shelf 2" internally; these phrases are the public copy.
  const retired = [
    // (i) no online payment / does not take or issue
    "does not take orders or payments",
    "does not take payment",
    "No online payment is collected",
    "Live online payment is not claimed",
    "No live checkout or online payment",
    // (ii)
    "confirmed in the quotation, not on this website",
    // (iii)
    "remote technical support",
    "extended warranty",
    "extended warranties",
    // (iv)
    "Lazada",
    "Shopee",
    // (v) placeholders
    "No products are listed yet",
    "will appear here as the catalogue is published",
    "The store lists a first set of items",
    "display and enquiry only",
    "shown for enquiry",
    // (vii) the second shelf
    "Browse subscriptions",
    "Shelf 2 — Software & subscriptions",
    "Software & subscriptions",
    "No plans are listed yet",
    "software plans",
  ];

  it("no source file under app, components, data, lib or config carries a retired phrase", () => {
    const found: string[] = [];
    for (const file of files) {
      const source = readFileSync(path.join(ROOT, file), "utf8").toLowerCase();
      for (const phrase of retired) {
        if (source.includes(phrase.toLowerCase())) found.push(`${file}: ${phrase}`);
      }
    }
    expect(found).toEqual([]);
  });

  it("the proprietor's name appears only on the staff card", () => {
    const found = files.filter(
      (file) =>
        file !== "data/staffCards.ts" && readFileSync(path.join(ROOT, file), "utf8").includes("Mancenido"),
    );
    expect(found).toEqual([]);
  });
});

describe("P-5: no route-level loading shell", () => {
  it("no loading.tsx under app/ (a Suspense fallback would put 'Loading page…' in <main>)", () => {
    expect(files.filter((file) => /(^|\/)loading\.tsx$/.test(file))).toEqual([]);
  });
});

describe("/c/2611001 stays as it is on main", () => {
  it("its route and card data are byte-for-byte unchanged", () => {
    const pinned: Record<string, string> = {
      "app/c/[id]/page.tsx": "dd70f4184a3d92318af76e2d23d3b2e959b26c432fb6783ed3e78b16c1fa401e",
      "app/c/[id]/vcf/route.ts": "a6914843561744f38359b723c6c464487011fa93040cbe1ca651c0b0ae1f595d",
      "data/staffCards.ts": "2ca279f692c6f8f19ef56bd2ef7b8eee61f73da42622dc0f3a33bf4924dcbe0a",
    };
    for (const [file, hash] of Object.entries(pinned)) {
      const digest = createHash("sha256").update(readFileSync(path.join(ROOT, file))).digest("hex");
      expect(digest, file).toBe(hash);
    }
  });

  it("is noindex, out of the sitemap, and linked from nowhere", async () => {
    const metadata = await staffCardMetadata({ params: Promise.resolve({ id: "2611001" }) });
    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(sitemap().some((entry) => entry.url.includes("/c/"))).toBe(false);
    const linking = files.filter(
      (file) => !file.startsWith("app/c/") && readFileSync(path.join(ROOT, file), "utf8").includes("2611001"),
    );
    expect(linking).toEqual(["data/staffCards.ts"]);
  });
});

describe("B4: no firm-price or selling-price wording on store surfaces", () => {
  it("the store metadata and the enquiry cart's empty state carry none", async () => {
    const { metadata: storeMeta } = await import("@/app/store/page");
    const { metadata: productsMeta } = await import("@/app/store/products/page");
    const cart = readFileSync(path.join(ROOT, "components/EnquiryCart.tsx"), "utf8");
    for (const text of [JSON.stringify(storeMeta), JSON.stringify(productsMeta)]) {
      expect(text).not.toMatch(/firm price|selling price/i);
    }
    expect(cart).toContain("Items from the store can be added to this list, then sent to us as one enquiry.");
    expect(cart).not.toMatch(/firm price/i);
  });
});

describe("Part 2: locked legal texts, word for word", () => {
  it("Warranty v1.2 section 6, its history note and the version bump", () => {
    const section = warrantyPage.sections.find((item) => item.title.startsWith("6."));
    expect(section?.title).toBe("6. Annual software licences");
    expect(legalPagePlainText(warrantyPage)).toContain(
      "1-year annual software licences (one-time payment, manual renewal) and perpetual software licences, when supplied under a confirmed quotation, follow the publisher's licence terms. HACIEN does not offer recurring subscriptions or automatic billing. Once a licence is activated, we can't take it back for change of mind. If a licence key is faulty, wrong, or doesn't work, we will fix, replace, or refund it as the law requires.",
    );
    expect(legalPagePlainText(warrantyPage)).not.toContain("subscriptions follow");
    expect(warrantyPage.meta.find((item) => item.label === "Version")?.value).toBe("1.2");
    const history = legalPagePlainText(policyHistoryPage);
    expect(history).toContain("Warranty and Returns: changes from v1.1");
    expect(history).toContain(
      "Warranty and Returns v1.2: section 6 renamed from 'Software licences and subscriptions' to 'Annual software licences', clarifying one-time payment and manual renewal with no recurring subscriptions or automatic billing, and confirming statutory remedies for faulty or wrong licence keys.",
    );
  });

  it("Terms of Sale section 8: payment destination and where to pay", () => {
    const text = legalPagePlainText(termsOfSalePage);
    expect(text).toContain(
      "**Payment destination and clearing:** payment is credited to your order only when received in the HACIEN bank account printed on your quotation, settled through an official HACIEN online payment link or online checkout processed by PayMongo, or (where your quotation expressly states cash on delivery) received by our authorized delivery representative against an official HACIEN Sales Invoice or Collection Receipt. Checks are credited only after clearing.",
    );
    expect(text).toContain(
      "**Where to pay:** only to the payee name (**HACIEN INFORMATION TECHNOLOGY SOLUTIONS**) and bank account printed on your HACIEN quotation or Delivery Details sheet, or through an official PayMongo payment link or checkout issued by HACIEN. Checks are payable to **HACIEN INFORMATION TECHNOLOGY SOLUTIONS**.",
    );
    expect(text).not.toContain("Payment destination and check clearing");
  });

  it("Privacy v2.9 section 3 transaction row and section 8 PayMongo row", () => {
    const text = legalPagePlainText(privacyPage);
    expect(text).toContain(
      "Delivery Receipts, Sales Invoices, Collection Receipts, payment and PayMongo transaction reference records (HACIEN does not collect or store raw card numbers, CVVs, or e-wallet PINs), warranty claims",
    );
    const storage = privacyPage.sections.find((item) => item.title === "8. Where your data is stored");
    const table = storage?.blocks.find((block) => block.kind === "table");
    expect(table && "rows" in table ? table.rows : []).toContainEqual([
      "PayMongo (PayMongo Philippines, Inc. / PayMongo Payments, Inc.)",
      "Online payment processing and refund reversals (BSP-regulated Operator of Payment Systems / EMI)",
      "Philippines and PayMongo's PCI DSS Level 1 cloud infrastructure",
    ]);
  });
});
