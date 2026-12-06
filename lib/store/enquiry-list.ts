/**
 * Enquiry lists — the store's guest enquiry cart domain (build plan,
 * Decision B + Slice 3). Pure line logic behind the screens: the React
 * provider (`components/EnquiryListProvider.tsx`) owns the state and
 * the persistence; every rule-shaped decision lives here so it is
 * testable without a browser.
 *
 * The model: ONE list per shelf (two lists maximum, each shelf-pure —
 * a submission never mixes shelves, rev 4 §1). A stored line is the
 * minimum that re-resolves against the catalogue later:
 *
 * - Shelf 1 (products): slug + quantity.
 * - Shelf 2 (subscriptions): slug + chosen term + chosen seats — the
 *   per-shelf line fields of §6.
 *
 * Lines resolve against the CURRENT catalogue at render/submit time:
 *
 * - an entry that turned `hidden`, was removed, or went malformed
 *   drops its line at render (Decision D precedence, §6);
 * - an entry that is still visible but no longer addable (turned
 *   quote-only, indicative, on-quotation, or consumption-billed)
 *   leaves the line visible but STALE — unsubmittable, excluded from
 *   the payload, with the quotation route offered instead (§6);
 * - a plan line whose recorded term the plan no longer offers, or
 *   whose seats fall outside the plan's current seat rule, likewise
 *   resolves STALE — stored choices are re-validated against the
 *   current catalogue, never submitted verbatim;
 * - anything else is a ready line.
 *
 * The add rule itself is Decision B's selector (`canAddToEnquiryList`):
 * this module refuses at the list layer too, so no caller — card,
 * template, or a future surface — can put a refused entry on a list.
 */

import {
  catalogueProducts,
  type Product,
  type StoreProduct,
  type StoreShelf,
} from "@/data/products";
import {
  canAddToEnquiryList,
  displayPrice,
  isStoreProduct,
} from "@/lib/store/catalogue";

/** The store lists' own storage key — never the RFQ package's (G8). */
export const ENQUIRY_LISTS_STORAGE_KEY = "hacien_enquiry_lists_v1";

/** A sane ceiling for a Shelf-1 quantity: an enquiry is a list of
 *  items a team will quote, not a stock order. */
export const MAX_ENQUIRY_QUANTITY = 999;

export interface StoredEnquiryLine {
  slug: string;
  /** Shelf 1: how many. Shelf 2 lines carry no quantity. */
  quantity?: number;
  /** Shelf 2: the chosen term (e.g. "Annual"). */
  term?: string;
  /** Shelf 2: the chosen seat count, within the plan's seat rule. */
  seats?: number;
}

export interface EnquiryLists {
  products: StoredEnquiryLine[];
  subscriptions: StoredEnquiryLine[];
}

export interface ResolvedEnquiryLine {
  shelf: StoreShelf;
  line: StoredEnquiryLine;
  product: StoreProduct;
  /** `ready` lines may be submitted; `stale` lines stay visible but
   *  are excluded from the payload (see the header note). */
  state: "ready" | "stale";
}

export interface ResolvedEnquiryLists {
  products: ResolvedEnquiryLine[];
  subscriptions: ResolvedEnquiryLine[];
  /** Lines dropped at resolution (hidden / removed / malformed). */
  dropped: number;
}

export function emptyEnquiryLists(): EnquiryLists {
  return { products: [], subscriptions: [] };
}

/** A line's identity inside its shelf's list: products key by slug;
 *  plans key by slug + chosen term (a plan under two terms is two
 *  lines). */
export function enquiryLineKey(shelf: StoreShelf, line: StoredEnquiryLine): string {
  return shelf === "subscriptions" ? `${line.slug}::${line.term ?? ""}` : line.slug;
}

function clampQuantity(value: unknown): number {
  const numeric = typeof value === "number" && Number.isFinite(value) ? Math.trunc(value) : 1;
  return Math.min(MAX_ENQUIRY_QUANTITY, Math.max(1, numeric));
}

function sanitizeLine(shelf: StoreShelf, raw: unknown): StoredEnquiryLine | null {
  if (typeof raw !== "object" || raw === null) return null;
  const record = raw as Record<string, unknown>;
  if (typeof record.slug !== "string" || record.slug.length === 0) return null;
  if (shelf === "products") {
    return { slug: record.slug, quantity: clampQuantity(record.quantity) };
  }
  const line: StoredEnquiryLine = { slug: record.slug };
  if (typeof record.term === "string" && record.term.length > 0) line.term = record.term;
  if (typeof record.seats === "number" && Number.isInteger(record.seats) && record.seats >= 1) {
    line.seats = record.seats;
  }
  return line;
}

/**
 * Parse a stored lists value (localStorage) defensively: anything
 * unreadable becomes empty lists, malformed lines are dropped,
 * duplicates collapse by key, quantities are clamped. Stored data is
 * visitor-owned input and is never trusted.
 */
export function parseEnquiryLists(raw: string | null): EnquiryLists {
  if (!raw) return emptyEnquiryLists();
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return emptyEnquiryLists();
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return emptyEnquiryLists();
  }
  const lists = emptyEnquiryLists();
  for (const shelf of ["products", "subscriptions"] as const) {
    const stored = (parsed as Record<string, unknown>)[shelf];
    if (!Array.isArray(stored)) continue;
    const seen = new Set<string>();
    for (const item of stored) {
      const line = sanitizeLine(shelf, item);
      if (!line) continue;
      const key = enquiryLineKey(shelf, line);
      if (seen.has(key)) continue;
      seen.add(key);
      lists[shelf].push(line);
    }
  }
  return lists;
}

export interface AddEnquiryOptions {
  quantity?: number;
  term?: string;
  seats?: number;
}

/**
 * Add an entry to its shelf's list, merging duplicates: a products
 * line's quantity grows (clamped); a plan line is keyed by slug +
 * term, and a re-add replaces the seats only when the caller states
 * them (a card add never clobbers a seat count chosen on the template).
 * Refused entries (Decision B's rule) change nothing.
 */
export function addToEnquiryList(
  lists: EnquiryLists,
  product: Product,
  options: AddEnquiryOptions = {},
): { lists: EnquiryLists; added: boolean } {
  if (!isStoreProduct(product) || !canAddToEnquiryList(product)) {
    return { lists, added: false };
  }
  const shelf = product.shelf;

  if (shelf === "products") {
    const quantity = clampQuantity(options.quantity ?? 1);
    const existing = lists.products.find((line) => line.slug === product.slug);
    const products = existing
      ? lists.products.map((line) =>
          line.slug === product.slug
            ? { ...line, quantity: clampQuantity((line.quantity ?? 1) + quantity) }
            : line,
        )
      : [...lists.products, { slug: product.slug, quantity }];
    return { lists: { ...lists, products }, added: true };
  }

  const term = options.term ?? product.termOptions?.[0];
  const seats = options.seats ?? product.seats?.min;
  const key = enquiryLineKey(shelf, { slug: product.slug, term });
  const existing = lists.subscriptions.find(
    (line) => enquiryLineKey(shelf, line) === key,
  );
  const subscriptions = existing
    ? lists.subscriptions.map((line) =>
        enquiryLineKey(shelf, line) === key
          ? { ...line, ...(options.seats !== undefined ? { seats: options.seats } : {}) }
          : line,
      )
    : [
        ...lists.subscriptions,
        {
          slug: product.slug,
          ...(term !== undefined ? { term } : {}),
          ...(seats !== undefined ? { seats } : {}),
        },
      ];
  return { lists: { ...lists, subscriptions }, added: true };
}

/** Remove one line (by slug on Shelf 1, by slug + term on Shelf 2). */
export function removeFromEnquiryList(
  lists: EnquiryLists,
  shelf: StoreShelf,
  target: { slug: string; term?: string },
): EnquiryLists {
  const key = enquiryLineKey(shelf, target);
  const kept = lists[shelf].filter((line) => enquiryLineKey(shelf, line) !== key);
  return kept.length === lists[shelf].length ? lists : { ...lists, [shelf]: kept };
}

/** Remove exactly the given lines from one shelf — the post-submit
 *  clear, which takes the submitted lines and leaves stale ones. */
export function removeEnquiryLines(
  lists: EnquiryLists,
  shelf: StoreShelf,
  lines: readonly StoredEnquiryLine[],
): EnquiryLists {
  const keys = new Set(lines.map((line) => enquiryLineKey(shelf, line)));
  const kept = lists[shelf].filter((line) => !keys.has(enquiryLineKey(shelf, line)));
  return kept.length === lists[shelf].length ? lists : { ...lists, [shelf]: kept };
}

/** Set a Shelf-1 line's quantity (clamped; removal is separate). */
export function setEnquiryLineQuantity(
  lists: EnquiryLists,
  slug: string,
  quantity: number,
): EnquiryLists {
  if (!lists.products.some((line) => line.slug === slug)) return lists;
  return {
    ...lists,
    products: lists.products.map((line) =>
      line.slug === slug ? { ...line, quantity: clampQuantity(quantity) } : line,
    ),
  };
}

export function clearEnquiryList(lists: EnquiryLists, shelf: StoreShelf): EnquiryLists {
  return lists[shelf].length === 0 ? lists : { ...lists, [shelf]: [] };
}

/**
 * Whether a stored plan line's chosen term/seats still fit the plan's
 * CURRENT rules: a term the plan no longer offers, or a seat count
 * outside the plan's seat rule (below the minimum, above the maximum,
 * off-step), means the recorded choices no longer describe something
 * the plan sells. Only values the line carries are checked, and only
 * against rules the plan declares — a plan with no term options or no
 * seat rule stales nothing here.
 */
function planChoicesStillFit(line: StoredEnquiryLine, product: StoreProduct): boolean {
  if (
    line.term !== undefined &&
    product.termOptions !== undefined &&
    product.termOptions.length > 0 &&
    !product.termOptions.includes(line.term)
  ) {
    return false;
  }
  if (line.seats !== undefined && product.seats !== undefined) {
    const rule = product.seats;
    if (line.seats < rule.min) return false;
    if (rule.max !== undefined && line.seats > rule.max) return false;
    if (
      Number.isInteger(rule.step) &&
      rule.step > 0 &&
      (line.seats - rule.min) % rule.step !== 0
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Resolve stored lines against the current catalogue: hidden, removed,
 * malformed, and shelf-moved entries drop their lines; visible but
 * unaddable entries resolve as stale; a plan line whose recorded
 * term/seats no longer fit the plan's current rules resolves as stale
 * too; the rest are ready.
 */
export function resolveEnquiryLists(
  lists: EnquiryLists,
  catalogue: readonly Product[] = catalogueProducts,
): ResolvedEnquiryLists {
  const bySlug = new Map<string, Product>();
  for (const entry of catalogue) {
    if (!bySlug.has(entry.slug)) bySlug.set(entry.slug, entry);
  }
  let dropped = 0;
  const resolveShelf = (shelf: StoreShelf): ResolvedEnquiryLine[] => {
    const resolved: ResolvedEnquiryLine[] = [];
    for (const line of lists[shelf]) {
      const entry = bySlug.get(line.slug);
      if (
        !entry ||
        !isStoreProduct(entry) ||
        entry.shelf !== shelf ||
        entry.availability === "hidden"
      ) {
        dropped += 1;
        continue;
      }
      const ready =
        canAddToEnquiryList(entry) &&
        (shelf !== "subscriptions" || planChoicesStillFit(line, entry));
      resolved.push({
        shelf,
        line,
        product: entry,
        state: ready ? "ready" : "stale",
      });
    }
    return resolved;
  };
  return {
    products: resolveShelf("products"),
    subscriptions: resolveShelf("subscriptions"),
    dropped,
  };
}

export interface EnquiryContact {
  name: string;
  email: string;
  company?: string;
  phone?: string;
  notes?: string;
}

export interface EnquirySubmissionMeta {
  /** Honeypot value — always empty for a human. */
  website: string;
  /** Milliseconds since epoch when the visitor reached the list. */
  formStartedAt: string;
  /** Cloudflare Turnstile token from the cart form. */
  turnstileToken: string;
}

/** One itemised enquiry-body line: Shelf 1 as SKU + quantity, Shelf 2
 *  as plan + term + seats (§6), each with its firm price. */
export function formatEnquiryLine(resolved: ResolvedEnquiryLine): string {
  const { product, line } = resolved;
  const price = displayPrice(product);
  const priceText = price ? ` — ${price.format()}` : "";
  if (resolved.shelf === "products") {
    return `- ${product.name} — SKU: ${product.sku ?? product.slug} — Quantity: ${line.quantity ?? 1}${priceText} each`;
  }
  const term = line.term ?? product.termOptions?.[0];
  const termText = term ? ` — Term: ${term}` : "";
  const seatsText = line.seats !== undefined ? ` — Seats: ${line.seats}` : "";
  return `- ${product.name}${termText}${seatsText}${priceText}`;
}

/**
 * Compose the lead-chain payload for one list's ready lines (§6: the
 * payload shape itemises the lines and passes
 * `lib/validation/inquiry.ts`). It rides the same composed-field shape
 * the site's requirement-package builder uses — the itemisation is a
 * composed field, held to that path's absolute ceiling rather than the
 * single-field cap, so a full list validates. Stale lines never reach
 * here: the caller submits ready lines only.
 */
export function buildEnquirySubmission(
  readyLines: readonly ResolvedEnquiryLine[],
  contact: EnquiryContact,
  meta: EnquirySubmissionMeta,
): Record<string, unknown> {
  return {
    type: "Universal RFQ Gateway Submission",
    website: meta.website,
    formStartedAt: meta.formStartedAt,
    turnstileToken: meta.turnstileToken,
    name: contact.name,
    company: contact.company ?? "",
    email: contact.email,
    phone: contact.phone ?? "",
    intakePath: "Store enquiry list",
    notes: contact.notes ?? "",
    requirements: readyLines.map(formatEnquiryLine).join("\n"),
    requirementCount: readyLines.length,
    sourceUrl: "/store/enquiry-list",
    submittedAt: new Date().toISOString(),
  };
}
