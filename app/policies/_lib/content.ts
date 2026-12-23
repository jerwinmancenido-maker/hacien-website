import { LEGAL_PUBLISH_DATE, type LegalBlock, type LegalPageModel, type ListItem } from "@/app/policies/_lib/document";

const published = LEGAL_PUBLISH_DATE;

/** Effective date of the AI-chat legal update (Privacy Policy v2.4 and
 *  Website Terms of Use v2.1, lawyer-approved 2026-11-07). Only those
 *  two documents changed, so they carry their own date; every other
 *  document keeps the shared publish date above. */
const aiChatPublishDate = "November 8, 2026";

/** Effective date of the Privacy Policy v2.5 update (the pre-chat
 *  agreement step, lawyer-approved 2026-11-08). Only the Privacy
 *  Policy changed, so it carries its own date like the v2.4 update. */
const privacyGateDate = "November 9, 2026";

/** Effective date of the Privacy Policy v2.6 update (chat tab browser
 *  storage line, lawyer-approved 2026-11-09). Only the Privacy Policy
 *  changed, so it carries its own date like the v2.5 update. */
const privacyChatTabDate = "November 9, 2026";

/** Effective date of the Privacy Policy v2.7 update (order texts,
 *  retention, rights; owner-approved 2026-11-10). Only the Privacy
 *  Policy changed, so it carries its own date like the v2.6 update. */
const privacyV27Date = "November 10, 2026";

/** Effective date of the Privacy Policy v2.8 and Website Terms of Use
 *  v2.2 update (optional BIR Form 2303 chat upload; OpenBot lawyer
 *  ruling 2026-11-23, owner-approved 2026-11-23). Only those two
 *  documents changed, so they carry their own date like the v2.4
 *  update. Set at publish: if the release ships on another day, this
 *  date moves with it. */
const tinGateDate = "November 23, 2026";

/** Effective date of the PayMongo compliance update (Stage 1): Website
 *  Terms of Use v2.3, Terms of Sale v1.4 (with the Return, Refund, and
 *  Cancellation Policy page), Privacy Policy v2.9 and Business and Legal
 *  Information v2.1. Only those four documents changed, so they carry
 *  their own date like the v2.4 update. Set at publish: if the release
 *  ships on another day, this date moves with it. */
const paymongoDate = "December 29, 2026";

/** The one-time payments clause (P-3), stated once and used by the Terms
 *  of Sale (section 8) and the Return, Refund, and Cancellation Policy. */
export const ONE_TIME_PAYMENTS_CLAUSE =
  "HACIEN accepts one-time payments only. HACIEN does not charge recurring or automatic payments, and there is no auto-renewal.";

/** The refund timing and method (P-3b), verbatim. */
export const REFUND_TIMING_TEXT =
  "Refunds approved under this policy are issued within 15 business days of approval. Payments made through PayMongo are refunded to the original payment method where that method allows it; otherwise by bank transfer. The refund may take longer to appear, depending on the customer's bank or payment provider.";

/** The reporting windows, without a lead-in. */
const REPORTING_WINDOWS_BODY =
  "report missing, wrong or damaged contents within **3 days** of delivery. Report **visible physical damage within 24 hours**. Report by email (sales@haciensolutions.com) or Viber, with your DR number and photos.";

/** Terms of Sale section 6's reporting windows, with their bold lead-in. */
export const REPORTING_WINDOWS_TEXT = `**Reporting problems after delivery:** ${REPORTING_WINDOWS_BODY}`;

/** The same windows for the Return, Refund, and Cancellation Policy page,
 *  where the section heading already says "Reporting problems after
 *  delivery": no lead-in, first letter capitalised. */
export const REPORTING_WINDOWS_STANDALONE_TEXT =
  REPORTING_WINDOWS_BODY.charAt(0).toUpperCase() + REPORTING_WINDOWS_BODY.slice(1);

function p(text: string): LegalBlock {
  return { kind: "p", text };
}

function ul(items: Array<string | ListItem>): LegalBlock {
  return {
    kind: "ul",
    items: items.map((item) => (typeof item === "string" ? { text: item } : item)),
  };
}

function ol(items: Array<string | ListItem>): LegalBlock {
  return {
    kind: "ol",
    items: items.map((item) => (typeof item === "string" ? { text: item } : item)),
  };
}

/** A document's version line, composed from its own version record —
 *  the header stamps that record's current.effective, never the shared
 *  publish date. */
function version(doc: DocumentVersions, extra?: string) {
  const line = `Version ${doc.current.version} · Effective ${doc.current.effective}`;
  return extra ? `${line} · ${extra}` : line;
}

// ── Version records (R5-FIX-1: derive, don't duplicate) ─────────────────────
// Every version surface — a document's versionLine, its Replaces meta box,
// the Policies index "Current version" cell, and the Policy history tables —
// is composed from ONE record per document, so a version bump edits a single
// list and every surface follows. `earlier` is newest-first: earlier[0] is
// the version the current one replaces, and the history page's
// earlier-versions rows are generated from these lists, so a superseded
// version gains its history row automatically when a new version ships.
type VersionEntry = { version: string; effective: string };
type DocumentVersions = { current: VersionEntry; earlier: VersionEntry[] };

const termsOfSaleVersions: DocumentVersions = {
  current: { version: "1.4", effective: paymongoDate },
  earlier: [
    { version: "1.3", effective: published },
    { version: "1.2", effective: published },
    { version: "1.1", effective: "November 2, 2026" },
    { version: "1.0", effective: "November 2, 2026" },
  ],
};

const warrantyVersions: DocumentVersions = {
  current: { version: "1.2", effective: paymongoDate },
  earlier: [
    { version: "1.1", effective: published },
    { version: "1.0", effective: "November 2, 2026" },
  ],
};

const privacyVersions: DocumentVersions = {
  current: { version: "2.9", effective: paymongoDate },
  earlier: [
    { version: "2.8", effective: tinGateDate },
    { version: "2.7", effective: privacyV27Date },
    { version: "2.6", effective: privacyChatTabDate },
    { version: "2.5", effective: privacyGateDate },
    { version: "2.4", effective: "November 8, 2026" },
    { version: "2.3", effective: "November 2, 2026" },
    { version: "2.2", effective: "November 2, 2026" },
    { version: "2.1", effective: "November 2, 2026" },
    { version: "2.0", effective: "November 2, 2026" },
    { version: "1.0", effective: "July 1, 2026" },
  ],
};

const termsVersions: DocumentVersions = {
  current: { version: "2.3", effective: paymongoDate },
  earlier: [
    { version: "2.2", effective: tinGateDate },
    { version: "2.1", effective: aiChatPublishDate },
    { version: "2.0", effective: "November 2, 2026" },
    { version: "1.0", effective: "July 1, 2026" },
  ],
};

const legalVersions: DocumentVersions = {
  current: { version: "2.1", effective: paymongoDate },
  earlier: [
    { version: "2.0", effective: published },
    { version: "1.0", effective: "June 30, 2026" },
  ],
};

/** The version the current one replaces: earlier[0]. A document with
 *  no earlier version falls back to its current entry, so an empty
 *  history can never throw here. */
function replacedEntry(doc: DocumentVersions): VersionEntry {
  return doc.earlier[0] ?? doc.current;
}

/** "Replaces version X (effective DATE)" — the versionLine tail. */
function replacesWithDate(doc: DocumentVersions): string {
  const prev = replacedEntry(doc);
  return `Replaces version ${prev.version} (effective ${prev.effective})`;
}

/** The Replaces meta-box value with its date: "X (DATE)". */
function replacesBoxWithDate(doc: DocumentVersions): string {
  const prev = replacedEntry(doc);
  return `${prev.version} (${prev.effective})`;
}

/** One document's earlier-versions rows for the Policy history table. */
function earlierVersionRows(name: string, doc: DocumentVersions): string[][] {
  return doc.earlier.map((entry) => [name, `v${entry.version}`, entry.effective]);
}

export const policiesPage: LegalPageModel = {
  path: "/policies",
  eyebrow: "Policies",
  title: "HACIEN Policies",
  description: "These are the terms and policies that apply to your order and your information.",
  versionLine: "Every document's current version is listed in the table below.",
  historyLink: false,
  showContents: false,
  meta: [],
  intro: [
    p("You probably scanned the QR code on a HACIEN quotation or delivery sheet."),
    p("These are the terms and policies that apply to your order and your information."),
    {
      kind: "table",
      headers: ["Policy", "What it covers", "Current version"],
      rows: [
        [
          "[Terms of Sale](/terms-of-sale)",
          "Quotations, orders, delivery, payment, cancellations and returns",
          `v${termsOfSaleVersions.current.version}`,
        ],
        [
          "[Return, Refund, and Cancellation Policy](/refund-policy)",
          "Cancellations, returns and refunds (part of the Terms of Sale)",
          `v${termsOfSaleVersions.current.version}`,
        ],
        [
          "[Warranty and Returns](/warranty)",
          "Manufacturer or supplier warranty, and how to make a claim",
          `v${warrantyVersions.current.version}`,
        ],
        ["[Privacy Policy](/privacy)", "What personal data we keep, why, and your rights", `v${privacyVersions.current.version}`],
        ["[Website Terms of Use](/terms)", "Rules for using haciensolutions.com", `v${termsVersions.current.version}`],
        [
          "[Business and Legal Information](/legal)",
          "Who we are, our documents, and where to send notices",
          `v${legalVersions.current.version}`,
        ],
      ],
    },
    p("**Which version applies to my order?**"),
    p("The version printed on your quotation applies. If none is printed, the version in effect on the date of your quotation applies. Older versions stay at [Policy history](/policies/history)."),
    p("**Questions?**"),
    p("Email sales@haciensolutions.com, or message us through the chat on the [Contact page](/contact). Mention your quotation, Delivery Receipt or Sales Invoice number."),
  ],
  sections: [],
};

export const privacyPage: LegalPageModel = {
  path: "/privacy",
  eyebrow: "Privacy",
  title: "Privacy Policy",
  description:
    "We collect business and contact details to answer requests, prepare quotations, deliver orders, issue BIR documents and keep proper records.",
  versionLine: `Version ${privacyVersions.current.version} · Effective ${privacyVersions.current.effective} · ${replacesWithDate(privacyVersions)}`,
  historyLink: true,
  showContents: true,
  meta: [
    { label: "Version", value: privacyVersions.current.version },
    { label: "Effective", value: privacyVersions.current.effective },
    { label: "Replaces", value: replacesBoxWithDate(privacyVersions) },
  ],
  intro: [],
  sections: [
    {
      title: "In short",
      blocks: [
        ul([
          "We collect business and contact details to answer requests, prepare quotations, deliver orders, issue BIR documents and keep proper records.",
          "For customers and suppliers we also keep tax and registration papers, such as BIR Form 2303. **Only the Proprietor and authorized HACIEN staff can see them.**",
          "We share data only when needed: with suppliers and brands, couriers, government offices when the law requires, and the services that run our website, email, files and order texts.",
          'We text order updates (Order confirmed, Delivered, Payment received) from sender ID "Hacien ITS" to the contact mobile number on your order. These texts have no ads and no links. We never send promotional texts.',
          "When offered, we send marketing emails (via Hostinger Reach) only if you opt in, and you can unsubscribe using the link in every email.",
          "Some of these services store data outside the Philippines. Our website and email are hosted by Hostinger in Singapore, and our staff app by Hostinger in Indonesia.",
          "With your consent, we use Google Analytics to see how visitors use our website. It stays off unless you click Accept in our cookie notice.",
          "Our website chat is assisted by AI (see section 9). A real person from HACIEN reviews every request that is submitted.",
          "We do not sell your data.",
          "To see, correct or delete your data, email privacy@haciensolutions.com.",
        ]),
      ],
    },
    {
      title: "1. Who we are",
      blocks: [
        p('HACIEN INFORMATION TECHNOLOGY SOLUTIONS ("HACIEN") is a sole proprietorship registered with the DTI. Our office is at Unit D, 6th Floor, Suntree Tower, 13 Meralco Avenue, Ortigas Center, San Antonio, City of Pasig, Metro Manila, Philippines 1605.'),
        p("HACIEN is the **personal information controller** for the data in this policy, under the Data Privacy Act of 2012 (Republic Act No. 10173), its Implementing Rules, and the rules of the National Privacy Commission (NPC)."),
        p("The Proprietor (Data Protection Officer), privacy@haciensolutions.com."),
      ],
    },
    {
      title: "2. What this policy covers",
      blocks: [
        p("Personal data about:"),
        ul([
          "**Website visitors**, including anyone who uses our chat (for contact, support or a quotation), our request-tracking lookup, or the document reader in the chat;",
          "**Customers**: people who buy from us or act for a buying company or government office, such as owners, buyers, accounting staff and receivers;",
          "**Suppliers**: people who sell to us or act for a supplier or brand;",
          "**Delivery receivers and site contacts** named in an order.",
        ]),
        p('Details about a company itself are not "personal data" under the law, but we protect them the same way.'),
      ],
    },
    {
      title: "3. What we collect",
      blocks: [
        {
          kind: "table",
          headers: ["Kind of data", "Examples", "From whom"],
          rows: [
            [
              "Contact details",
              "Name, position, company, email, phone, Viber number, billing and delivery address",
              "Visitors, customers, suppliers",
            ],
            [
              "Request and order details",
              "RFQs, specifications, uploaded files, quotations, purchase orders, delivery notes",
              "Visitors, customers",
            ],
            [
              "Tax and registration papers",
              "TIN, BIR Form 2303, BIR Form 2307 (withholding tax certificates), DTI or SEC papers, Mayor's/Business Permit, PhilGEPS registration details",
              "Customers, suppliers, and website visitors who optionally upload BIR Form 2303 in the chat to pre-fill a quotation request",
            ],
            [
              "Receiver and pick-up checks",
              "Name of the receiver named on your PO or order, and their signature on our Delivery Receipt. For high-value deliveries or pick-ups, we look at a company or valid ID to confirm who is receiving. We do not photograph, copy, upload or keep the ID.",
              "Customers",
            ],
            [
              "Transaction records",
              "Delivery Receipts, Sales Invoices, Collection Receipts, payment and PayMongo transaction reference records (HACIEN does not collect or store raw card numbers, CVVs, or e-wallet PINs), warranty claims",
              "Made by HACIEN for each order",
            ],
            [
              "Messages",
              "Emails and Viber messages about quotations, orders and deliveries",
              "Customers, suppliers",
            ],
            [
              "AI chat details",
              "Your work email address, chat messages, the date, time, and policy version of your Terms of Use and Privacy Policy agreement before starting the chat, and (if you optionally upload a BIR Form 2303 to pre-fill a quotation request) the registered name, business address, and TIN extracted from it (the uploaded file itself is not kept)",
              "Website visitors who use the AI chat",
            ],
            [
              "Order texts",
              "Name and mobile number of the contact on the order, order reference, order status, time sent, delivery result",
              "Made by HACIEN for each order",
            ],
            [
              "Marketing email choices",
              "Email address, name, whether you signed up, when and how, unsubscribe date, and basic email activity such as delivery and unsubscribes",
              "Customers and website visitors who sign up (when offered)",
            ],
            [
              "Website and security data",
              "IP address, browser type, time of submission, bot-check result",
              "Website visitors (automatic)",
            ],
            [
              "Website use (only if you accept)",
              "Pages viewed, device and browser type, approximate location (city or country), and how you reached our site, through Google Analytics",
              "Website visitors who click Accept",
            ],
            [
              "Browser storage",
              "Your draft RFQ list, kept only in your own browser",
              "Website visitors (stays on your device)",
            ],
          ],
        },
        p("Some tax details of individuals may be **sensitive personal information** under the law. We protect them with the extra limits in sections 6 and 11."),
        p("Please don't send government IDs, card numbers, passwords, or tax papers through the chat — except a BIR Form 2303 (Certificate of Registration) that you voluntarily upload to pre-fill a quotation request, from which we extract only your registered name, business address, and TIN without storing the file. If we need any other document for your order, we will ask for it and tell you how to send it."),
      ],
    },
    {
      title: "4. Why we use it",
      blocks: [
        {
          kind: "table",
          headers: ["Purpose", "Data used", "Legal basis"],
          rows: [
            [
              "Answer inquiries, prepare quotations, process and deliver orders, handle warranty claims",
              "Contact, request and order details, transaction records, and (if you optionally upload BIR Form 2303 in the chat for a quotation) the extracted registered name, business address, and TIN",
              "Your consent when you voluntarily upload BIR Form 2303 to pre-fill a quotation (RA 10173 Sec. 12(a), 13(a)); needed to take steps at your request before or for a contract (Sec. 12(b)); and to protect lawful rights and claims (Sec. 13(f))",
            ],
            [
              "Issue BIR invoices, handle Form 2307, and keep tax and contract records",
              "TINs, BIR Forms 2303 and 2307, transaction records",
              "Legal obligation under the Tax Code, as amended by the Ease of Paying Taxes (EOPT) Act (RA 11976) (Sec. 12(c), 13(b)), and to protect lawful rights and claims (Sec. 13(f))",
            ],
            [
              "Accredit customers, check credit, confirm who receives a delivery or pick-up",
              "DTI/SEC papers, Mayor's Permit, PhilGEPS details, receiver's name and signature, and a sight-check of a company or valid ID for high-value deliveries or pick-ups (not copied or kept)",
              "Steps before a contract and our legitimate interest (RA 10173 Sec. 12(b), 12(f)), and protecting lawful rights and claims (Sec. 13(f))",
            ],
            [
              "Share end-user details with brands and distributors for project pricing, deal registration, licensing and warranty",
              "Customer company and contact names, order details",
              "Needed for the contract (Sec. 12(b)), and consent (Sec. 12(a), 13(a))",
            ],
            [
              "Direct 1-to-1 B2B sales outreach, account management, and quotation follow-ups by email, phone, or Viber",
              "Contact details",
              "Legitimate interest (Sec. 12(f)). You can ask us to stop at any time.",
            ],
            [
              'Send order-status texts (Order confirmed, Delivered, Payment received) from sender ID "Hacien ITS" to the buyer or named receiver (as applicable)',
              "Name, mobile number, order reference and status",
              "Needed for the contract with the buyer (RA 10173 Sec. 12(b)) and our legitimate interest in coordinating order delivery with the buyer's named receiver (Sec. 12(f)). Texts are for order status only and contain no ads and no links. Anyone who receives a text in error or wishes to remove their number may email privacy@haciensolutions.com.",
            ],
            [
              "Send marketing emails (such as product updates, offers and newsletters) via Hostinger Reach, when offered and if you opt in",
              "Email address, name, company",
              "Your consent (Sec. 12(a)). We ask with a separate checkbox that is **not ticked** for you. Every marketing email has an unsubscribe link.",
            ],
            [
              "Understand how visitors use our website so we can improve it",
              "Website use data (Google Analytics)",
              "Your consent (Sec. 12(a)), given by clicking Accept in our cookie notice. You can withdraw it at any time (section 9).",
            ],
            [
              "Run the website AI chat and follow up on your inquiry",
              "Work email address, chat messages, agreement timestamp/version, and (if you optionally upload BIR Form 2303 for a quotation request) the extracted registered name, business address, and TIN",
              "Needed to take steps at your request before a contract (RA 10173 Sec. 12(b)) and our legitimate interest in answering B2B inquiries and keeping the chat secure (Sec. 12(f)). Ticking the box before starting the chat records your agreement to our Terms of Use and confirms that you were shown this Privacy Policy (Sec. 16(a)). If you voluntarily upload a BIR Form 2303 in the chat, doing so is your explicit consent for us to extract your registered name, business address, and TIN solely to pre-fill and forward your quotation request to authorized HACIEN staff (Sec. 12(a), 13(a)).",
            ],
            ["Keep the website and the chat secure", "Website and security data", "Legitimate interest (Sec. 12(f))"],
          ],
        },
        p("Order texts go to the contact mobile number on the order. If you give us another person's mobile number (for example, a receiver at your site), please make sure they know they may get these texts. They can ask us to stop at any time by emailing privacy@haciensolutions.com."),
        p("**Marketing email is your choice.** Saying no, or unsubscribing later, does not affect your quotation or order. You will still get the order texts and emails needed to complete your order, and the BIR documents we must issue. Unsubscribing stops marketing emails immediately when you click the unsubscribe link in any marketing email, or within 3 business days if you request it by emailing privacy@haciensolutions.com."),
      ],
    },
    {
      title: "5. Where we get it",
      blocks: [
        ul([
          "From you, when you fill in a form, email, message us on Viber, or send a purchase order or document;",
          "From your company or office, when someone there names you as a contact, buyer or receiver;",
          "From suppliers, distributors and brands, who sometimes refer customer leads to us;",
          "Automatically, from the website (section 9).",
        ]),
      ],
    },
    {
      title: "6. Who can see it inside HACIEN",
      blocks: [
        ul([
          "Customer and supplier records are kept in HACIEN's staff app, which only HACIEN personnel can log into.",
          "**TINs, tax papers and other uploaded documents can be seen only by the Proprietor and authorized HACIEN staff.**",
          "We do not give outside accountants or bookkeepers access. Our books are prepared in the staff app and filed directly with the BIR.",
          "All HACIEN staff follow written confidentiality rules.",
        ]),
      ],
    },
    {
      title: "7. Who we share it with",
      blocks: [
        p("We share only what each party needs:"),
        {
          kind: "table",
          headers: ["Who", "Why", "What"],
          rows: [
            [
              "Suppliers, distributors and brands",
              "To source your order, register the deal, get project or government pricing, register software licences, and register or claim warranty",
              "Company name, contact names, product and delivery details",
            ],
            [
              "Couriers and delivery partners",
              "To deliver your order",
              "Receiver name, phone, delivery address",
            ],
            [
              "BIR and other government offices",
              "When the law requires, such as tax filings, audits or lawful orders",
              "As required",
            ],
            [
              "Cloud, email, messaging and analytics providers listed in section 8 (Hostinger, Google, Apple iCloud, Viber)",
              "To run our website, email, files, messages and website statistics (section 8)",
              "Data stored in or passing through their systems",
            ],
            [
              "UniSMS (Unisoft Ventures Corporation) or a similar Philippine SMS gateway provider",
              "To send order-status texts",
              "Mobile number and text content (contact first name, order reference and status)",
            ],
            [
              "Hostinger (Hostinger Reach)",
              "To send marketing emails to people who opted in (when offered)",
              "Email address, name, company, sign-up and unsubscribe records",
            ],
            [
              "Cloudflare (bot check)",
              "To check that a form is sent by a person",
              "Technical data such as IP address and browser details",
            ],
            [
              "PayMongo Philippines, Inc. / PayMongo Payments, Inc.",
              "To process online payments for confirmed orders (for example by payment link)",
              "Payer name, email, mobile number, amount and order reference. Card and account details are entered on PayMongo's own page.",
            ],
            [
              "Anthropic (Anthropic PBC)",
              "To generate replies in the website chat",
              "The messages you type into the chat, the details you give during the conversation, and any extracted registered name, business address, and TIN from a BIR Form 2303 you optionally upload",
            ],
          ],
        },
        p("These providers act for us as personal information processors. They may use the data only to provide their service to HACIEN."),
        p("We do not sell, rent or trade personal data."),
      ],
    },
    {
      title: "8. Where your data is stored",
      blocks: [
        {
          kind: "table",
          headers: ["Service", "Used for", "Location"],
          rows: [
            [
              "Hostinger",
              "Website hosting and HACIEN email (including sales@ and privacy@)",
              "Hostinger, Singapore",
            ],
            ["HACIEN staff app", "Customer, supplier and order records", "Hostinger, Jakarta, Indonesia"],
            [
              "Google (Gmail, Google Drive)",
              "Email and document storage",
              "Google's servers, which may be outside the Philippines",
            ],
            [
              "Apple iCloud",
              "Document and file storage",
              "Apple's servers, which may be outside the Philippines",
            ],
            ["Viber", "Sales and delivery messages", "Viber's servers, which may be outside the Philippines"],
            [
              "UniSMS (Unisoft Ventures Corporation) or a similar Philippine SMS gateway provider",
              "Order-status texts",
              "UniSMS (Philippines) and its cloud hosting and Philippine telecommunications network providers",
            ],
            [
              "Hostinger Reach (when offered)",
              "Marketing email list and sending",
              "Hostinger and its cloud service providers, which may be located outside the Philippines",
            ],
            [
              "Google LLC (Google Analytics)",
              "Website visit statistics, only if you accept",
              "Google's servers, which may be outside the Philippines",
            ],
            [
              "Anthropic",
              "AI chat replies",
              "Anthropic PBC, United States (and its cloud infrastructure providers)",
            ],
            [
              "PayMongo (PayMongo Philippines, Inc. / PayMongo Payments, Inc.)",
              "Online payment processing and refund reversals (BSP-regulated Operator of Payment Systems / EMI)",
              "Philippines and PayMongo's PCI DSS Level 1 cloud infrastructure",
            ],
          ],
        },
        p("**Processing outside the Philippines:** these services, and the companies they use (their sub-processors, such as cloud providers), may store or process data outside the Philippines. We use them under their own data protection terms, and we remain responsible for your data."),
      ],
    },
    {
      title: "9. Website, cookies and the bot check",
      blocks: [
        ul([
          "**Cookies:** we do not use advertising cookies. We use Google Analytics cookies only if you click Accept in our cookie notice. Until then, and if you click Decline, Google Analytics stays off.",
          "**Google Analytics:** it shows us pages viewed, device and browser type, approximate location (city or country), and how visitors reached our site. Google Analytics 4 does not log or store IP addresses. We keep this data for 2 months. Advertising features and Google signals are turned off. To withdraw consent, click **Cookie settings** in the footer and choose Decline, or clear your browser's cookies for our site.",
          "**Cloudflare bot check:** the chat and the request-tracking lookup use Cloudflare Turnstile to stop spam. Cloudflare handles technical data for this under its own privacy policy (https://www.cloudflare.com/privacypolicy/).",
          "**Browser storage:** your RFQ list on our Products pages is saved in your own browser. It is not sent to us until you send it through the chat. You can clear it by clearing your browser's site data.",
          "**Chat in your browser tab:** while you use the chat, a copy of the conversation (your messages, your work email, your answers, any registered name, business address, and TIN pre-filled from an optional BIR Form 2303 upload, and your agreement record) is saved in your own browser tab so the chat is not lost if you reload or open another page on our site. The uploaded BIR Form 2303 file itself is never saved in your browser tab or on our servers. This copy stays on your device and is not kept on our servers. It is deleted when you close the tab or tap Start over.",
          "**Document tool (Help page):** files you check with this tool are checked in memory on our web server for file type, size (up to 10 MB) and file name only. No outside or AI service reads them, they are not stored after the check finishes, and the tool does not create an official record.",
          "**BIR Form 2303 reader in the chat:** if you voluntarily upload a BIR Form 2303 (Certificate of Registration) in the chat to pre-fill a quotation request, the file is read in memory on our web server solely to extract your registered name, business address, and TIN. The uploaded file is processed in the moment through our AI/extraction service solely to extract your registered name, business address, and TIN (under commercial terms that prohibit AI model training, with API safety logs deleted within 30 days) and is never stored on our servers or forwarded to third parties.",
          "**AI assistant:** our website chat is assisted by an AI service (Anthropic). The messages you type are sent to that service so it can reply, and are handled under its commercial privacy and data processing terms. Under Anthropic's commercial API terms, chat messages sent through our website are **not** used to train AI models. Please do not send passwords, card numbers, government IDs, or tax papers through the chat, except an optional BIR Form 2303 upload to pre-fill a quotation request — we will never ask for any other tax papers or IDs there.",
          "**No decisions by AI:** the assistant's answers are information only. It cannot check live prices or stock, and it does not approve or decide anything. A real person from HACIEN reviews every submitted request.",
        ]),
      ],
    },
    {
      title: "10. How long we keep it",
      blocks: [
        p("These keep times apply while HACIEN is operating. If HACIEN closes, see the paragraph after the table."),
        {
          kind: "table",
          headers: ["Record", "How long", "Why"],
          rows: [
            [
              "Inquiries and RFQs that did not become orders",
              "2 years from your last contact with us (or sooner if you ask us to delete it)",
              "Follow-up and repeat requests",
            ],
            [
              "Customer and supplier records, quotations, POs, DRs, Sales Invoices, Collection Receipts, payment records, Form 2307",
              "At least 5 years, and up to 10 years",
              "BIR tax rules (5 years under NIRC Sec. 235 as amended by the EOPT Act, RA 11976, and up to 10 years under NIRC Sec. 222 and Civil Code Art. 1144 for written contracts and legal claims)",
            ],
            [
              "BIR Form 2303, DTI/SEC papers, permits",
              "At least 5 years, and up to 10 years",
              "Invoicing and tax compliance (same BIR tax rules as the row above)",
            ],
            [
              "Warranty claim records",
              "For the warranty period plus 2 years (or up to 10 years where part of a tax invoice, credit note or refund record)",
              "Handling the claim and tax/contract rules",
            ],
            ["Website security logs and bot-check data", "90 days to 1 year", "Security"],
            ["Google Analytics data (only if you accept)", "2 months", "Website statistics"],
            [
              "Order-text logs (number, status sent, delivery result)",
              "1 year in SMS gateway logs for delivery support; where order status forms part of the main order record, as long as that order record is kept (see above)",
              "Proof of delivery notices, customer support, and BIR record-keeping rules",
            ],
            [
              "Marketing email sign-up and unsubscribe records",
              "While you are subscribed, plus up to 4 years after you unsubscribe (we also keep a minimal suppression record so we do not email you again, unless you ask us to erase it completely)",
              "Proof of consent and to defend against legal or regulatory claims",
            ],
            [
              "Marketing email list entry",
              "Until you unsubscribe or ask us to delete it",
              "Sending the marketing emails you signed up for",
            ],
            [
              "Chat conversations",
              "We do not keep chat transcripts on our servers. Anthropic retains API inputs and outputs for up to 30 days for safety and abuse monitoring before automatic deletion. If you submit a request through the chat, the submitted details are kept under \"Inquiries and RFQs that did not become orders\" above. If you optionally upload a BIR Form 2303 in the chat to pre-fill a quotation request, the uploaded file itself is discarded immediately after extraction and is never stored. If you submit the quotation request, the extracted registered name, business address, and TIN are kept with your inquiry under 'Inquiries and RFQs that did not become orders' above (2 years from your last contact with us, or sooner if you ask us to delete it), unless your inquiry becomes an order.",
              "To answer the conversation; submitted requests follow the normal record rules",
            ],
          ],
        },
        p("If HACIEN closes or stops operating, we will delete records we no longer need (such as unconverted inquiries) and the Proprietor will keep remaining tax, transaction and active warranty records secure, using equivalent offline and physical safeguards, for the rest of the retention period required by law. We will not sell your data, and we will not transfer it to anyone else except as required by law, with your agreement, or to a successor company that continues HACIEN's business under the same privacy protections. After the retention period ends, paper records will be shredded and digital records permanently deleted. During this time, you can reach us at privacy@haciensolutions.com (or any replacement contact address we post before closing)."),
        p("When a record is no longer needed, we delete it. **Paper records are shredded.**"),
      ],
    },
    {
      title: "11. How we protect it",
      blocks: [
        ul([
          "Encrypted (HTTPS) connections on our website;",
          "Two-step login on our accounts;",
          "Regular backups;",
          "Paper files kept in a locked cabinet;",
          "Access to tax papers limited to the Proprietor and authorized HACIEN staff;",
          "Written confidentiality rules for all HACIEN staff.",
        ]),
        p("No system is perfectly safe, but we work to protect your data and act fast if something goes wrong."),
      ],
    },
    {
      title: "12. Your rights",
      blocks: [
        p("Under the Data Privacy Act you have the right to:"),
        ul([
          "**be informed** about how your data is used;",
          "**access** your data and get a copy;",
          "**object** to processing, including direct sales messages, automated decision-making, or profiling;",
          "**withdraw your consent** to marketing emails at any time, using the unsubscribe link in any email or by emailing privacy@haciensolutions.com. This does not affect order texts and emails needed for your order;",
          "**correct** wrong or outdated data;",
          "**have data deleted or blocked** when it is no longer needed, unless the law (such as BIR rules) requires us to keep it (for example, tax records we must keep for at least 5 years, and up to 10 years — see section 10);",
          "**data portability**, where it applies;",
          "**claim damages** if you are harmed by wrong or unlawful use of your data;",
          "**complain** to the National Privacy Commission.",
        ]),
        p("If you are incapacitated or deceased, your lawful heirs or assigns may exercise these rights on your behalf (RA 10173 Sec. 17)."),
        p("**How to make a privacy request:**"),
        ul([
          "Email **privacy@haciensolutions.com**, addressed to The Proprietor (Data Protection Officer); or",
          'Message us through the chat on the [Contact page](/contact) and say it is a **privacy request**; or',
          "Write to The Proprietor at the office address in section 1.",
        ]),
        p("We may ask you to prove who you are before acting on a request. We will confirm we received your request within **5 business days** and resolve it within **15 business days** (or up to **30 business days** for complex requests, in which case we will tell you why)."),
      ],
    },
    {
      title: "13. Complaints to the National Privacy Commission",
      blocks: [
        p("If you are not happy with our answer, you may complain to the National Privacy Commission. Details are on the NPC website: https://privacy.gov.ph."),
      ],
    },
    {
      title: "14. Data breaches",
      blocks: [
        p("If a breach affects your personal data, we will contain it and assess the risk. When the NPC rules require it, we will notify the National Privacy Commission and the people affected within **72 hours** of knowing about the breach."),
      ],
    },
    {
      title: "15. Changes to this policy",
      blocks: [
        p("When we change this policy, we publish the new version here with a new version number and date, and keep earlier versions at [Policy history](/policies/history). For big changes, we will also tell customers directly by email."),
        p("**NPC registration:** HACIEN is below the mandatory registration thresholds in NPC Circular 2022-04. We will check again if we get close to them."),
      ],
    },
  ],
};

export const termsPage: LegalPageModel = {
  path: "/terms",
  eyebrow: "Terms",
  title: "Website Terms of Use",
  description:
    "This website helps you learn about HACIEN and send inquiries and requests for quotation (RFQs).",
  versionLine: `Version ${termsVersions.current.version} · Effective ${termsVersions.current.effective} · ${replacesWithDate(termsVersions)}`,
  historyLink: true,
  showContents: false,
  meta: [
    { label: "Version", value: termsVersions.current.version },
    { label: "Effective", value: termsVersions.current.effective },
    { label: "Replaces", value: replacesBoxWithDate(termsVersions) },
  ],
  intro: [],
  sections: [
    {
      title: "In short",
      blocks: [
        ul([
          "This website helps you learn about HACIEN and send inquiries and requests for quotation (RFQs).",
          "Prices shown on this website are indicative prices in Philippine pesos (PHP). Final price, availability, delivery fees, and payment terms are confirmed in our written quotation under our [Terms of Sale](/terms-of-sale).",
          "Buying from HACIEN is covered by our [Terms of Sale](/terms-of-sale).",
          "Please use the site honestly.",
          "The website chat is assisted by AI. Its answers are guidance only — prices and terms are only in our written quotation.",
        ]),
      ],
    },
    {
      title: "1. Who runs this website",
      blocks: [
        p("haciensolutions.com is run by HACIEN INFORMATION TECHNOLOGY SOLUTIONS. See [Business and Legal Information](/legal)."),
      ],
    },
    {
      title: "2. What the website is for",
      blocks: [
        p("You can read about our products and services, view indicative PHP prices on our store, build an RFQ list, send inquiries, request quotations, track a request, and contact us. Sending an inquiry or request for quotation does not create an order, and no payment is taken when you submit a request. For a confirmed quotation or confirmed store order, HACIEN accepts one-time online payments in Philippine pesos (PHP) processed through our payment provider, PayMongo, under our [Terms of Sale](/terms-of-sale). HACIEN does not charge recurring or automatic payments. Website screens and PayMongo emails are payment confirmations only; HACIEN issues its own BIR-registered Sales Invoice, and a Collection Receipt when payment is received, as described in our Terms of Sale."),
      ],
    },
    {
      title: "3. Website information is for reference",
      blocks: [
        p("Product pages, indicative PHP prices, specifications, photos and brand names help you plan and describe what you need. Because we source every item per order and keep no office stock, final availability and final prices are confirmed in our written quotation. Brand names and logos belong to their owners."),
      ],
    },
    {
      title: "4. Sending a request does not create an order",
      blocks: [
        p("Sending a form, RFQ or file is a request for a quotation. It is not an order and does not bind you or HACIEN. An order is made only as described in our [Terms of Sale](/terms-of-sale)."),
      ],
    },
    {
      title: "5. The AI chat assistant",
      blocks: [
        p("Our website chat is assisted by an automated AI assistant. Its replies are generated automatically, may be incomplete or wrong, and are provided for guidance only."),
        p("Nothing the assistant says is a price, a binding offer, a promise, or a quotation, and the assistant has no authority to bind HACIEN. Section 3 applies to the assistant's replies as it does to the rest of the website: availability and prices are confirmed only in our written quotation."),
        p("The assistant cannot check live stock, prices, or the status of a request. Use the tracking page for request status."),
        p("When you confirm a summary in the chat and send it, it is a request like any form submission (section 4). A real person from HACIEN reviews every request."),
      ],
    },
    {
      title: "6. Your responsibilities",
      blocks: [
        p("When you use the chat or the tracking lookup, please: give true and complete details; upload only files you may share and that relate to your request; and not send government IDs, card numbers, passwords, or tax papers through the chat (except a BIR Form 2303 that you voluntarily upload to pre-fill a quotation request)."),
        p("We may decline or delete requests that look fake, abusive or unrelated."),
      ],
    },
    {
      title: "7. Things you must not do",
      blocks: [
        ul([
          "Try to get into parts of the site or our systems you are not allowed to use;",
          "Scan or test our systems for weaknesses without written permission;",
          "Copy large parts of the site automatically (scraping);",
          "Send spam, malware, or fake requests.",
          "Flood or abuse the chat with automated tools, or try to make the assistant reveal its internal instructions, ignore its rules, or state prices or promises it is not allowed to give.",
          "We may limit chat usage (for example, message limits) to keep the service available and affordable to run.",
        ]),
        p("Unauthorized access may be a crime under Philippine law, including the Cybercrime Prevention Act of 2012 (RA 10175) and the Electronic Commerce Act (RA 8792)."),
      ],
    },
    {
      title: "8. Our content",
      blocks: [
        p("The website's text, design, logo and graphics belong to HACIEN or its licensors. You may view and print pages for your own business use. Please ask us before using them for anything else."),
      ],
    },
    {
      title: "9. Links to other sites",
      blocks: [p("Links to brands or other websites are for convenience. We are not responsible for their content.")],
    },
    {
      title: "10. Website availability",
      blocks: [
        p('We try to keep the website working and correct, but it is provided "as is". It may sometimes be down or contain mistakes. To the extent allowed by law, we are not liable for losses from using the website.'),
      ],
    },
    {
      title: "11. Privacy",
      blocks: [p("Our [Privacy Policy](/privacy) explains how we use the details you send.")],
    },
    {
      title: "12. Governing law and venue",
      blocks: [
        p("These terms are governed by the laws of the Republic of the Philippines. Any court case about them is filed exclusively in the proper courts of Pasig City."),
      ],
    },
    {
      title: "13. Changes",
      blocks: [
        p("We may update these terms. The new version, with its version number and date, is posted here. Earlier versions stay at [Policy history](/policies/history)."),
      ],
    },
  ],
};

/** Terms of Sale section 11, the ONE source for both the section and the
 *  Return, Refund, and Cancellation Policy page (/refund-policy, P-2). The
 *  page renders these blocks unchanged, so the two can never drift. */
export const cancellationsAndReturnsBlocks: LegalBlock[] = [
  p("Because we order every item for you:"),
  ul([
    "**Before we place the supplier order:** you may cancel free of charge.",
    "**After we place the supplier order:** the order can't be cancelled. If we agree to an exception in writing, you pay any fees the supplier charges us.",
    "**Special-order or configured items, and activated software licences or subscriptions:** cannot be cancelled or returned.",
  ]),
  p(`**Refunds.** ${REFUND_TIMING_TEXT}`),
  p("**Change of mind.** We order every item for you, so we don't accept returns or refunds just because you changed your mind, chose the wrong item, or no longer need it. This includes special-order or configured items and software licences once activated."),
  p("**Defective, damaged or wrong items.** This does not affect your rights under Philippine law. If an item is defective, arrives damaged, is not what you ordered, or doesn't match its description or warranty, we will repair it, replace it, or refund you, as the law requires. If you are an individual buying for personal use, you may choose between those remedies where the Consumer Act (RA 7394) gives you that choice. You can bring a warranty claim to us with your receipt or warranty card, and we will pass it to the supplier for you. Hidden defects can be reported within the period the law allows (Civil Code: 6 months from delivery)."),
  p("**Not covered:** damage caused by misuse, mishandling, or unauthorized repair."),
];

export const termsOfSalePage: LegalPageModel = {
  path: "/terms-of-sale",
  eyebrow: "Terms of Sale",
  title: "Terms of Sale",
  description: "We buy every item per order and keep no stock. Prices and lead times depend on our suppliers.",
  versionLine: version(termsOfSaleVersions, `Replaces version ${replacedEntry(termsOfSaleVersions).version}`),
  historyLink: true,
  showContents: true,
  meta: [
    { label: "Version", value: termsOfSaleVersions.current.version },
    { label: "Effective", value: termsOfSaleVersions.current.effective },
    { label: "Replaces", value: replacedEntry(termsOfSaleVersions).version },
  ],
  intro: [],
  sections: [
    {
      title: "In short",
      blocks: [
        ul([
          "We buy every item **per order** and keep no stock. Prices and lead times depend on our suppliers.",
          "A quotation is valid for **15 days** unless the quotation states otherwise.",
          "Payment terms are stated in each quotation and confirmed before an order proceeds. No single default payment schedule applies to all orders.",
          "When you sign our Delivery Receipt, you confirm the **box count and outside condition** only. You then have **3 days** to report problems with what's inside (**24 hours** for visible physical damage). Your legal rights for hidden defects are not affected.",
          "Warranty is the **manufacturer's or supplier's warranty only**. We help you claim it.",
          "Once we order from the supplier, the order can't be cancelled. No change-of-mind returns, but defective, damaged or wrong items are always covered.",
        ]),
      ],
    },
    {
      title: "1. These terms and your documents",
      blocks: [
        p("These terms apply to every sale by HACIEN unless a signed written agreement says otherwise. The terms printed on our Sales Invoice and Delivery Receipt also apply, and these terms follow them. If documents conflict, this order applies:"),
        ol([
          "a signed written agreement for the order;",
          "our written quotation as accepted, and your purchase order where it matches the quotation;",
          "the terms printed on our Sales Invoice and Delivery Receipt;",
          "these Terms of Sale;",
          "website content.",
        ]),
        p("Standard terms printed on a customer's purchase order do not apply unless we agree to them in writing."),
      ],
    },
    {
      title: "2. Quotations",
      blocks: [
        ul([
          "Our quotation lists the items, quantities, prices, delivery terms and any conditions.",
          "A quotation is valid for **15 days** from its date, unless the quotation states otherwise.",
          "Because we buy per order, supplier prices and stock can change. If they change before we confirm your order, we will send a revised quotation.",
          "**Exchange rates:** prices of imported items may change if the exchange rate moves before we place the supplier order. We will tell you and send a revised quotation before ordering.",
        ]),
      ],
    },
    {
      title: "3. Placing and confirming an order",
      blocks: [
        ol([
          "You accept our quotation in any of these ways: a signed quotation, a purchase order (PO) that refers to it, or an email.",
          "We check availability with our supplier.",
          "We confirm the order by email, by signing your PO back, or by giving you a sales order (SO) number. The order is binding only after we confirm it.",
          "We place the supplier order once your order is confirmed and any pre-order payment condition stated in your quotation has been met (section 8).",
        ]),
      ],
    },
    {
      title: "4. Per-order sourcing and substitutes",
      blocks: [
        ul([
          "We keep no office stock. Every item is ordered from our suppliers after your order is confirmed.",
          "Lead times on the quotation are **estimates**, not firm promises.",
          "If an item becomes unavailable, we will offer an equal or better item. We deliver a substitute only after you approve it in writing. If you don't approve it, we remove that line from the order and refund or credit any payment for it.",
        ]),
      ],
    },
    {
      title: "5. Prices and taxes",
      blocks: [
        ul([
          "Prices are in **Philippine pesos (PHP)**, as shown on this website or stated on the quotation.",
          "HACIEN is a **non-VAT registered** business. Our prices and Sales Invoices do not include VAT.",
          '**Withholding tax:** if you are required by Philippine tax law to withhold creditable tax on payments to HACIEN (such as expanded withholding tax, or creditable percentage tax for government agencies), please notify us before paying so we can reflect the deduction on the "Less: Withholding Tax" line of our Sales Invoice, and provide BIR Form 2307 upon payment (or within 20 days after the quarter ends). Any amount withheld without a valid BIR Form 2307 remains payable.',
          "**Delivery fee:** quoted separately on the quotation.",
        ]),
      ],
    },
    {
      title: "6. Delivery and acceptance",
      blocks: [
        ul([
          "**Delivery areas:** nationwide.",
          "**Office pick-up:** pick-ups at our Suntree Tower office are by prior appointment (Monday to Friday, 9:00 AM – 6:00 PM PHT, excluding holidays).",
          "**Schedule:** we agree a delivery date and time with your contact person. Please tell us early about gate passes, building rules, receiving hours or site requirements.",
          {
            text: "**Who may receive and delivery contact number:**",
            ordered: [
              "**Naming a receiver:** You may name another person—such as your staff, warehouse personnel, or a building or site guard—to receive and sign for the delivery on your behalf. Their signature on our Delivery Receipt counts as delivery to you. If your PO does not name a specific receiver, anyone present at your delivery address may receive and sign for the order.",
              "**Permission to share their details:** If you give us another person's name and mobile number, you confirm that you have their permission to share those details with HACIEN for the order.",
              "**Order-status texts only (no ads, no links):** We text that mobile number only for order status updates (**order confirmed**, **delivered**, and **payment received**). Our texts never contain ads, promotions, or clickable links.",
              "**Your responsibility:** You are responsible if the mobile number you give us is wrong, out of date, or shared without that person's permission, and for any missed delivery note or claim that results from it.",
            ],
          },
          "**Delivery Receipt (DR):** every delivery comes with our BIR-accredited Delivery Receipt. The receiver writes their printed name, signature, and the date, and adds a company stamp if available.",
          "**What signing the DR means:** the signed DR confirms the **number of boxes** and their **visible outside condition** only. It does not confirm what is inside the boxes. Please note any missing boxes or visible damage on the DR before signing.",
          REPORTING_WINDOWS_TEXT,
          "**Acceptance:** the box count is accepted when the DR is signed. The goods are fully accepted when the 3-day report period ends with no report. **This does not affect your legal rights for hidden defects** (Civil Code: up to 6 months from delivery), or your rights for online orders under the Internet Transactions Act (RA 11967).",
        ]),
      ],
    },
    {
      title: "7. Invoices and other documents",
      blocks: [
        p("HACIEN issues BIR-accredited pre-printed documents:"),
        ul([
          "**Delivery Receipt (DR):** given on delivery;",
          "**Sales Invoice (SI):** issued for the sale;",
          "**Collection Receipt (CR):** issued when we receive payment.",
        ]),
        p('With some deliveries we also attach a **"PACKING LIST & DELIVERY DETAILS (Attachment to DR No. ___ / SI No. ___)"** sheet with a QR code to our policies page (haciensolutions.com/policies). It is not an official receipt or invoice.'),
        p("Website messages, emails, tracking pages and quotations are not invoices or receipts. If a document has a mistake, contact us with its number. We void it and issue a new one following BIR rules."),
      ],
    },
    {
      title: "8. Payment",
      blocks: [
        ul([
          "**Payment terms:** payment timing, deposit (if any), and method are stated in your quotation and govern your order.",
          "**Pre-order payment conditions:** where your quotation requires full or partial payment before procurement (such as for software licenses or special-order items), we place the supplier order only after that payment is received and cleared.",
          "**Credit terms:** credit terms (such as Net 30) apply only to approved corporate and government accounts, and only when expressly stated in your quotation.",
          "**Payment destination and clearing:** payment is credited to your order only when received in the HACIEN bank account printed on your quotation, settled through an official HACIEN online payment link or online checkout processed by PayMongo, or (where your quotation expressly states cash on delivery) received by our authorized delivery representative against an official HACIEN Sales Invoice or Collection Receipt. Checks are credited only after clearing.",
          "**Payment methods:** online payment in Philippine pesos (PHP) through PayMongo (by payment link or online checkout), bank transfer, check, or cash.",
          `**One-time payments only:** ${ONE_TIME_PAYMENTS_CLAUSE}`,
          "**Where to pay:** only to the payee name (**HACIEN INFORMATION TECHNOLOGY SOLUTIONS**) and bank account printed on your HACIEN quotation or Delivery Details sheet, or through an official PayMongo payment link or checkout issued by HACIEN. Checks are payable to **HACIEN INFORMATION TECHNOLOGY SOLUTIONS**.",
          "**HACIEN will never change its bank details by email or chat alone.** If anyone asks you to pay a different account, call or email us at sales@haciensolutions.com before paying.",
        ]),
      ],
    },
    {
      title: "9. Late payment, collection and ownership",
      blocks: [
        p("These match the terms printed on our Sales Invoice:"),
        ul([
          "**Ownership:** HACIEN keeps ownership (title) of the goods until they are **fully paid**.",
          "**Interest:** accounts not paid within **30 days** are charged interest of **24% per year**.",
          "**Attorney's fees:** if we must file a court case to collect, you also pay **25% of the amount due** as attorney's fees and costs of collection.",
          "**Court venue:** any court case is filed in the proper courts of **Pasig City**.",
        ]),
      ],
    },
    {
      title: "10. Retention",
      blocks: [
        p("We do not accept retention (holding back part of the payment) on our invoices, unless agreed in writing or required by law for government procurement."),
      ],
    },
    {
      title: "11. Cancellations, changes and returns",
      blocks: [
        ...cancellationsAndReturnsBlocks,
      ],
    },
    {
      title: "12. Warranty",
      blocks: [
        p("HACIEN does not give its own warranty. Each product has the **manufacturer's or supplier's warranty only**, which we pass on to you. See [Warranty and Returns](/warranty)."),
      ],
    },
    {
      title: "13. Risk",
      blocks: [
        p("Risk of loss or damage passes to you when the DR is signed. Ownership stays with HACIEN until full payment (section 9)."),
      ],
    },
    {
      title: "14. Responsibility for loss (liability)",
      blocks: [
        p("To the extent allowed by law:"),
        ul([
          "HACIEN is not liable for indirect, incidental or consequential losses, lost profits, lost data, or penalties charged by third parties; and",
          "HACIEN's total liability for any claim is limited to the net price you actually paid for the specific item (line) the claim is about.",
        ]),
        p("Please back up and remove your data before equipment is installed, replaced or sent for repair. To the extent allowed by law, HACIEN is not responsible for data left on equipment sent for repair. We still protect any personal data we see while handling it."),
      ],
    },
    {
      title: "15. Events outside our control",
      blocks: [
        p("We are not responsible for delays caused by events outside our control (Civil Code Art. 1174), such as natural disasters, government acts, customs holds, port congestion, power or telecom outages, and global shortages from manufacturers. If one happens, we will tell you and the delivery date is extended. These events do not excuse payment for goods already delivered, or for special orders we have already bought from the supplier."),
      ],
    },
    {
      title: "16. Governing law and court venue",
      blocks: [
        p("These terms and every sale are governed by the laws of the Republic of the Philippines. If there is a disagreement, please contact us first. We will both try to settle it for **30 days** before going to court. Any court case is filed exclusively in the proper courts of **Pasig City**, as printed on our Sales Invoice."),
      ],
    },
    {
      title: "17. Changes to these terms",
      blocks: [
        p("We may update these terms. Each order follows the version printed on its quotation, or if none is printed, the version in effect on the quotation date. Earlier versions stay at [Policy history](/policies/history)."),
      ],
    },
  ],
};

export const warrantyPage: LegalPageModel = {
  path: "/warranty",
  eyebrow: "Warranty",
  title: "Warranty and Returns",
  description: "HACIEN does not give its own warranty.",
  versionLine: version(warrantyVersions, replacesWithDate(warrantyVersions)),
  historyLink: true,
  showContents: false,
  meta: [
    { label: "Version", value: warrantyVersions.current.version },
    { label: "Effective", value: warrantyVersions.current.effective },
    { label: "Replaces", value: replacesBoxWithDate(warrantyVersions) },
  ],
  intro: [],
  sections: [
    {
      title: "In short",
      blocks: [
        ul([
          "**HACIEN does not give its own warranty.** Your product has the **brand's or distributor's warranty**, and we handle the claim for you.",
          "The warranty period is shown on your quotation, Sales Invoice and the brand's warranty card.",
          "**Dead on arrival within 7 days:** we pay shipping both ways. Shipping is also free whenever the law requires it.",
          "**This does not affect your rights under Philippine law**, including for hidden defects (Civil Code) and online orders (RA 11967).",
        ]),
      ],
    },
    {
      title: "1. What warranty applies",
      blocks: [
        ul([
          "Each item has the warranty of its brand or of the distributor we bought it from.",
          "The warranty period is shown on the **quotation**, the **Sales Invoice** and the **brand's warranty card**.",
          "The brand or distributor checks each claim and decides whether to repair, replace or refund, within what the law requires.",
          "HACIEN does not add to, extend or change their warranty.",
        ]),
      ],
    },
    {
      title: "2. What warranties usually do not cover",
      blocks: [
        p("This depends on each brand. Common exclusions are physical or liquid damage, power surges, unauthorized repairs or opening the unit, misuse, normal wear, consumables (such as ink, toner and batteries), and software problems. Check the warranty card or the brand's website for your product."),
      ],
    },
    {
      title: "3. How to make a warranty claim",
      blocks: [
        ol([
          {
            text: "**Contact us** by email (sales@haciensolutions.com), or request a callback through the chat on the [Contact page](/contact), with:",
            bullets: [
              "your Sales Invoice or DR number, or your warranty card;",
              "the product model and serial number;",
              "a short description of the problem, with photos or a video if you can.",
            ],
          },
          "**Dead on arrival (within 7 days of delivery):** if an item doesn't work when first used, report it within 7 days. **We pay shipping both ways** and swap the item if the supplier allows.",
          "**After 7 days:** bring or ship the item to the brand's service center, or to HACIEN. Drop-offs at our Suntree Tower office are by prior appointment (Monday to Friday, 9:00 AM – 6:00 PM PHT, excluding holidays). If you bring it to us, we handle the claim with the distributor for you. You pay the shipping only for this later warranty help, and only where the law allows. **Shipping is free whenever the law requires it**, for example for defective items bought online (RA 11967 Sec. 20) or under the Consumer Act (RA 7394).",
          "**The brand or distributor checks the item.** Their checking time is outside our control. We update you whenever the claim status changes.",
          "**Before sending equipment**, back up and remove your data (see [Terms of Sale, section 14](/terms-of-sale#14-responsibility-for-loss-liability)).",
        ]),
        p("This does not affect your rights under Philippine law, including for hidden defects (Civil Code) and for online orders (RA 11967)."),
      ],
    },
    {
      title: "4. Items that arrive damaged or wrong",
      blocks: [
        p("These are not warranty claims. Report them within the periods in the [Terms of Sale, section 6](/terms-of-sale#6-delivery-and-acceptance): 3 days for problems with the contents, 24 hours for visible physical damage."),
      ],
    },
    {
      title: "5. Returns",
      blocks: [
        p("Because every item is ordered for you, we don't accept change-of-mind returns. Defective, damaged or wrong items are always covered. See [Terms of Sale, section 11](/terms-of-sale#11-cancellations-changes-and-returns)."),
      ],
    },
    {
      title: "6. Annual software licences",
      blocks: [
        p("1-year annual software licences (one-time payment, manual renewal) and perpetual software licences, when supplied under a confirmed quotation, follow the publisher's licence terms. HACIEN does not offer recurring subscriptions or automatic billing. Once a licence is activated, we can't take it back for change of mind. If a licence key is faulty, wrong, or doesn't work, we will fix, replace, or refund it as the law requires."),
      ],
    },
  ],
};

export const legalPage: LegalPageModel = {
  path: "/legal",
  eyebrow: "Legal",
  title: "Business and Legal Information",
  description: "Who we are, our documents, and where to send notices.",
  versionLine: version(legalVersions, replacesWithDate(legalVersions)),
  historyLink: true,
  showContents: false,
  meta: [
    { label: "Version", value: legalVersions.current.version },
    { label: "Effective", value: legalVersions.current.effective },
    { label: "Replaces", value: replacesBoxWithDate(legalVersions) },
  ],
  intro: [],
  sections: [
    {
      title: "Who we are",
      blocks: [
        {
          kind: "pairs",
          rows: [
            ["Business name", "HACIEN INFORMATION TECHNOLOGY SOLUTIONS"],
            ["Type of business", "DTI-registered sole proprietorship (DTI Business Name No. 8278010)"],
            [
              "Office address",
              "Unit D, 6th Floor, Suntree Tower, 13 Meralco Avenue, Ortigas Center, San Antonio, City of Pasig, Metro Manila, Philippines 1605",
            ],
            ["Tax registration", "Registered with the BIR"],
            ["Email", "sales@haciensolutions.com"],
            ["Privacy contact", "The Proprietor (Data Protection Officer), privacy@haciensolutions.com"],
          ],
        },
        p("The BIR Registration Seal Badge is shown in the footer of every page."),
      ],
    },
    {
      title: "Documents we issue",
      blocks: [
        p("We issue BIR-registered pre-printed forms:"),
        ul([
          "**Delivery Receipt:** proves delivery;",
          "**Sales Invoice:** records the sale;",
          "**Collection Receipt:** records payment.",
        ]),
        p("If you get a document that looks like it's from HACIEN but you're not sure, contact us before paying."),
      ],
    },
    {
      title: "How we work",
      blocks: [
        ul([
          "We source every item per order and keep no office stock.",
          "We pass on the brand's or distributor's warranty. We give no warranty of our own.",
          "Prices, terms and delivery are set only in our written quotation and the [Terms of Sale](/terms-of-sale).",
        ]),
      ],
    },
    {
      title: "Contacting us and formal notices",
      blocks: [
        ul([
          "**Day-to-day matters** (quotations, orders, deliveries, claims): email sales@haciensolutions.com.",
          "**Formal or legal notices:** send by email to sales@haciensolutions.com **and** by courier to The Proprietor, HACIEN INFORMATION TECHNOLOGY SOLUTIONS, at the office address above.",
        ]),
        p("Website forms are for business inquiries, not formal legal notices."),
      ],
    },
    {
      title: "Our policies",
      blocks: [
        p("[Terms of Sale](/terms-of-sale) · [Return, Refund, and Cancellation Policy](/refund-policy) · [Warranty and Returns](/warranty) · [Privacy Policy](/privacy) · [Website Terms of Use](/terms) · [All policies](/policies)"),
      ],
    },
  ],
};

/** The Return, Refund, and Cancellation Policy (P-2): Terms of Sale
 *  section 11 on its own page. Its cancellation, return and refund text
 *  is the shared `cancellationsAndReturnsBlocks`, the reporting windows
 *  are section 6's own words, and the payments line is the section 8
 *  clause, so nothing here can drift from the Terms of Sale. It is not
 *  a separate versioned document: it carries the Terms of Sale version. */
export const refundPolicyPage: LegalPageModel = {
  path: "/refund-policy",
  eyebrow: "Terms of Sale",
  title: "Return, Refund, and Cancellation Policy",
  description:
    "How cancellations, returns and refunds work for HACIEN orders. Part of our Terms of Sale.",
  versionLine: `Part of the Terms of Sale, version ${termsOfSaleVersions.current.version} · Effective ${termsOfSaleVersions.current.effective}`,
  historyLink: true,
  showContents: false,
  meta: [
    { label: "Part of", value: `Terms of Sale v${termsOfSaleVersions.current.version}` },
    { label: "Effective", value: termsOfSaleVersions.current.effective },
  ],
  intro: [
    p("This policy covers cancellations, returns and refunds. For manufacturer or supplier warranty claims, see [Warranty and Returns](/warranty)."),
    p(`It is section 11 of our [Terms of Sale](/terms-of-sale#11-cancellations-changes-and-returns), version ${termsOfSaleVersions.current.version}, shown on its own page.`),
  ],
  sections: [
    {
      title: "Cancellations, changes and returns",
      blocks: cancellationsAndReturnsBlocks,
    },
    {
      title: "Reporting problems after delivery",
      blocks: [p(REPORTING_WINDOWS_STANDALONE_TEXT)],
    },
    {
      title: "Payments",
      blocks: [p(ONE_TIME_PAYMENTS_CLAUSE)],
    },
  ],
};

export const policyHistoryPage: LegalPageModel = {
  path: "/policies/history",
  eyebrow: "Policies",
  title: "Policy history",
  description: `Version 1.0 · Effective ${published}`,
  versionLine: `Version 1.0 · Effective ${published}`,
  historyLink: false,
  showContents: false,
  meta: [
    { label: "Version", value: "1.0" },
    { label: "Effective", value: published },
  ],
  intro: [
    {
      kind: "table",
      headers: ["Policy", "Version", "Effective"],
      rows: [
        ["[Terms of Sale](/terms-of-sale)", `v${termsOfSaleVersions.current.version}`, termsOfSaleVersions.current.effective],
        [
          "[Return, Refund, and Cancellation Policy](/refund-policy)",
          `Terms of Sale v${termsOfSaleVersions.current.version}`,
          termsOfSaleVersions.current.effective,
        ],
        ["[Warranty and Returns](/warranty)", `v${warrantyVersions.current.version}`, warrantyVersions.current.effective],
        ["[Privacy Policy](/privacy)", `v${privacyVersions.current.version}`, privacyVersions.current.effective],
        ["[Website Terms of Use](/terms)", `v${termsVersions.current.version}`, termsVersions.current.effective],
        ["[Business and Legal Information](/legal)", `v${legalVersions.current.version}`, legalVersions.current.effective],
        ["[HACIEN Policies](/policies)", "v1.0", published],
      ],
    },
  ],
  sections: [
    {
      title: "Earlier versions",
      blocks: [
        {
          kind: "table",
          headers: ["Policy", "Version", "Effective"],
          rows: [
            ...earlierVersionRows("Terms of Sale", termsOfSaleVersions),
            ...earlierVersionRows("Warranty and Returns", warrantyVersions),
            ...earlierVersionRows("Privacy Policy", privacyVersions),
            ...earlierVersionRows("Website Terms of Use", termsVersions),
            ...earlierVersionRows("Business and Legal Information", legalVersions),
          ],
        },
        p("**Terms of Sale: changes from v1.0**"),
        ul([
          "Terms of Sale v1.1: Section 6 now explains naming a receiver, sharing their mobile number, order-status texts only (no ads, no links), and your responsibility for the number; quotation validity now reads 15 days unless the quotation states otherwise; added office pick-up by prior appointment.",
        ]),
        p("**Terms of Sale: changes from v1.1**"),
        ul([
          "Terms of Sale v1.2: Payment terms are as stated in your quotation. Unless your quotation states approved credit terms, payment is due before ordering and delivery. The 50% down / 50% on delivery default is removed; software and special orders remain 100% upfront; credit terms apply only when stated in your quotation.",
        ]),
        p("**Terms of Sale: changes from v1.2**"),
        ul([
          "Terms of Sale v1.3: Payment terms are stated in each quotation and govern the order; no single default payment schedule applies to all orders. Withholding tax wording updated for creditable tax required by Philippine tax law, shown on the 'Less: Withholding Tax' line against BIR Form 2307.",
        ]),
        p("**Terms of Sale: changes from v1.3**"),
        ul([
          "Terms of Sale v1.4: confirmed orders can be paid online in Philippine pesos (PHP) through PayMongo, as well as by bank transfer, check or cash (section 8); HACIEN accepts one-time payments only, with no recurring or automatic payments and no auto-renewal (section 8); prices are in PHP as shown on the website or stated on the quotation (section 5); refunds approved under section 11 are issued within 15 business days of approval, and PayMongo payments are refunded to the original payment method where it allows. Section 11 is also published on its own page as the [Return, Refund, and Cancellation Policy](/refund-policy).",
        ]),
        p("**Warranty and Returns: changes from v1.0**"),
        ul([
          "Warranty and Returns v1.1: warranty drop-offs at our Suntree Tower office are by prior appointment (Monday to Friday, 9:00 AM – 6:00 PM PHT, excluding holidays).",
        ]),
        p("**Warranty and Returns: changes from v1.1**"),
        ul([
          "Warranty and Returns v1.2: section 6 renamed from 'Software licences and subscriptions' to 'Annual software licences', clarifying one-time payment and manual renewal with no recurring subscriptions or automatic billing, and confirming statutory remedies for faulty or wrong licence keys.",
        ]),
        p("**Privacy Policy: Changes from v2.8**"),
        ul([
          "Privacy Policy v2.9: PayMongo (PayMongo Philippines, Inc. / PayMongo Payments, Inc.) added to section 7 as the processor of online payments for confirmed orders.",
        ]),
        p("**Privacy Policy: Changes from v2.7**"),
        ul([
          "Privacy Policy v2.8: the website chat accepts one optional upload — a BIR Form 2303 (Certificate of Registration) to pre-fill a quotation request. Only the registered name, business address, and TIN are extracted; the file itself is not stored. Sections 3, 4, 7, 9 and 10 now describe the upload, its consent basis, and how long the extracted details are kept.",
        ]),
        p("**Privacy Policy: Changes from v2.6**"),
        ul([
          `Version 2.7 · Effective ${privacyV27Date} — Order texts now come from sender ID "Hacien ITS" and cover Order confirmed, Delivered and Payment received (no ads, no links), with an opt-out for anyone texted in error; marketing email described as opt-in when offered; tax record keeping restated as 5 years under the EOPT Act and up to 10 years for tax and contract claims; unconverted inquiries now kept 2 years and warranty records for the warranty period plus 2 years; clearer rights section (profiling, heirs, response times).`,
        ]),
        p("**Privacy Policy: Changes from v2.5**"),
        ul([
          `Version 2.6 (${privacyChatTabDate}): Added that an in-progress chat is saved in the visitor's own browser tab until the tab is closed or Start over is tapped.`,
        ]),
        p("**Privacy Policy: Changes from v2.4**"),
        ul([
          `Version 2.5 (${privacyGateDate}): Updated the AI chat section to reflect the start-screen step where visitors enter their work email and confirm the Terms of Use and Privacy Policy (with timestamp and version recorded) before starting a chat.`,
        ]),
        p("**Privacy Policy: Changes from v2.3**"),
        ul([
          "Added the AI-assisted website chat: chat messages are collected, and Anthropic (Anthropic PBC) is named as the service that generates chat replies, processing in the United States. Under Anthropic's commercial API terms, chat messages are not used to train AI models, and Anthropic keeps API inputs and outputs for up to 30 days for safety and abuse monitoring. We do not keep chat transcripts. Added the legal basis for chat processing, and a note that the assistant makes no decisions — a person reviews every submitted request.",
        ]),
        p("**Website Terms of Use: Changes from v2.2**"),
        ul([
          "Website Terms of Use v2.3: section 2 now says confirmed orders can be paid online in Philippine pesos (PHP) through PayMongo, or by bank transfer, check or cash, and that HACIEN issues its own BIR-registered Sales Invoice and Collection Receipt; the summary now says website prices are in PHP and final price and availability are confirmed in the written quotation.",
        ]),
        p("**Business and Legal Information: Changes from v2.0**"),
        ul([
          "Business and Legal Information v2.1: the type of business now reads \"DTI-registered sole proprietorship (DTI Business Name No. 8278010)\"; the Return, Refund, and Cancellation Policy is added to the policy links.",
        ]),
        p("**Website Terms of Use: Changes from v2.1**"),
        ul([
          "Website Terms of Use v2.2: section 6 allows one exception to the chat document rule — a BIR Form 2303 that you voluntarily upload to pre-fill a quotation request.",
        ]),
        p("**Website Terms of Use: Changes from v2.0**"),
        ul([
          "Added a section on the AI chat assistant: its answers are guidance only and are not a price, a binding offer, a promise or a quotation. Added chat wording to the responsibilities and misuse sections, including that chat usage may be limited.",
        ]),
        p("**Privacy Policy: Changes from v2.2**"),
        ul([
          "Added Google Analytics, used only if you click Accept in our cookie notice; data kept 2 months; no advertising features; Google LLC added as a service provider.",
        ]),
        p("**Privacy Policy: Changes from v2.1**"),
        ul([
          "We no longer collect or keep copies of receiving staff's government IDs. For high-value deliveries or pick-ups we only look at a company or valid ID (no photo, upload or storage).",
          "Named where our hosting is: website and email in Singapore, staff app in Jakarta, Indonesia.",
        ]),
        p("**Privacy Policy: Changes from v2.0**"),
        ul([
          'Added order-status texts: we text order updates from sender name "HACIEN" to the mobile number on an order. No promotional texts.',
          "Added opt-in bulk marketing email through Hostinger Reach, with a separate unticked checkbox and an unsubscribe link in every email. Removed the line saying we don't send promo newsletters.",
          "Clarified that 1-to-1 B2B sales outreach and quotation follow-ups (email, phone or Viber) stay under legitimate interest.",
          "Added UniSMS (Unisoft Ventures Corporation) or a similar Philippine SMS gateway provider, and Hostinger Reach, as service providers.",
          "Added keep times for order-text logs, marketing email sign-up and unsubscribe records, and marketing list entries.",
          "Added the right to withdraw marketing email consent. Unsubscribing never stops order texts and emails.",
        ]),
      ],
    },
  ],
};

export const legalPages = [
  policiesPage,
  privacyPage,
  termsPage,
  termsOfSalePage,
  warrantyPage,
  legalPage,
  refundPolicyPage,
  policyHistoryPage,
] as const;
