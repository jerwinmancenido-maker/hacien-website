/**
 * StoreProductDetail — the store product template's body (build plan,
 * Slice 2). Store entries are NEVER fed to the legacy `ProductDetail`:
 * that component renders `availability` verbatim into its RFQ fields,
 * prices through the legacy purchase-mode module (a second price
 * renderer — Decision D gives price rendering to PriceBlock alone), and
 * carries the RFQ package's add button plus the ERP manual-payment
 * machinery. The store template is its own path, like the store card
 * (Slice 1): it renders the entry through the store's own rules —
 * PriceBlock for the price treatment, TermSelector for Shelf-2 terms,
 * the published warranty/delivery lines and the sourced-per-order line
 * on Shelf 1 (rev 4 §2), and the standing Request a quotation route on
 * every page.
 *
 * The entry arrives already resolved through the visibility selectors,
 * so everything here is a complete, visible store entry.
 */

import Link from "next/link";

import { getCategory, type StoreProduct } from "@/data/products";
import { PriceBlock } from "@/components/PriceBlock";
import { TermSelector } from "@/components/TermSelector";

/**
 * The Shelf-1 terms lines, worded from the published terms: sourcing
 * posture (no stock, sourced per order), delivery (timing confirmed on
 * the quotation — never a fixed date), and warranty (the brand's or
 * distributor's warranty, handled by HACIEN; DOA within 7 days with
 * shipping both ways paid — /warranty, "In short").
 */
const SHELF_1_LINES: readonly { label: string; text: string }[] = [
  {
    label: "Sourced per order",
    text: "We hold no stock. This item is sourced for your order after you enquire.",
  },
  {
    label: "Delivery",
    text: "Delivery timing is confirmed on the quotation.",
  },
  {
    label: "Warranty",
    text: "Covered by the brand's or distributor's warranty, and HACIEN handles the claim for you. Dead on arrival within 7 days: we pay shipping both ways.",
  },
];

function seatsText(seats: NonNullable<StoreProduct["seats"]>): string {
  const range =
    seats.max !== undefined ? `${seats.min} to ${seats.max} seats` : `${seats.min} seats and up`;
  return seats.step > 1 ? `${range}, in steps of ${seats.step}` : range;
}

export function StoreProductDetail({ product }: { product: StoreProduct }) {
  const category = getCategory(product.categorySlug);
  const isSubscriptions = product.shelf === "subscriptions";
  const shelfHref = isSubscriptions ? "/store/subscriptions" : "/store/products";
  const shelfBackLabel = isSubscriptions
    ? "Back to the subscriptions shelf"
    : "Back to the products shelf";
  const hasPlanFacts = Boolean(
    product.publisher ||
      product.seats ||
      product.renewalBehaviour ||
      (product.termOptions && product.termOptions.length > 0),
  );

  return (
    <section className="bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <Link
          href={shelfHref}
          className="interactive-link focus-ring text-sm font-medium text-blue hover:underline"
        >
          {shelfBackLabel}
        </Link>

        <div
          className={`mt-6 grid gap-8 ${product.image ? "lg:grid-cols-[0.82fr_1.18fr]" : ""}`}
        >
          {product.image ? (
            <div className="min-w-0">
              <div className="surface overflow-hidden rounded-lg">
                {/* eslint-disable-next-line @next/next/no-img-element -- catalogue photo URLs are not in the image optimizer allowlist */}
                <img
                  src={product.image}
                  alt={product.name}
                  fetchPriority="high"
                  className="h-full max-h-[480px] w-full object-cover"
                />
              </div>
            </div>
          ) : null}

          <div className="min-w-0">
            <div className="flex items-center justify-between gap-2 text-sm font-semibold text-grey-600">
              <span>{category?.name ?? ""}</span>
              {product.publisher ? <span>{product.publisher}</span> : null}
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-5xl">
              {product.name}
            </h1>
            {product.sku ? (
              <p className="mt-2 text-sm text-grey-600">SKU: {product.sku}</p>
            ) : null}
            <p className="mt-4 text-base leading-7 text-grey-600">{product.longDescription}</p>

            <div className="mt-6">
              <PriceBlock product={product} />
            </div>

            {isSubscriptions && product.termOptions && product.termOptions.length > 1 ? (
              <div className="mt-5">
                <TermSelector termOptions={product.termOptions} />
              </div>
            ) : null}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/quote"
                className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full bg-blue px-6 py-3 text-center text-sm font-medium text-white hover:bg-blue-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
              >
                Request a quotation
              </Link>
              <Link
                href="/store"
                className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-grey-300 bg-white px-6 py-3 text-center text-sm font-medium text-ink hover:bg-grey-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
              >
                Back to the store
              </Link>
            </div>
          </div>
        </div>

        {product.specs.length > 0 ? (
          <div className="mt-10">
            <h2 className="text-2xl font-bold text-ink sm:text-3xl">Specifications</h2>
            <ul className="mt-4 grid gap-3 text-sm text-grey-700">
              {product.specs.map((spec) => (
                <li key={spec} className="flex gap-3">
                  <span className="mt-2 h-1.5 w-1.5 rounded bg-blue" />
                  <span>{spec}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {product.technicalSpecs.length > 0 ? (
          <div className="mt-10 rounded-lg border border-grey-200">
            <div className="border-b border-grey-200 bg-grey-100 px-5 py-4">
              <h2 className="text-2xl font-bold text-ink sm:text-3xl">Technical specifications</h2>
            </div>
            <div className="w-full max-w-full overflow-x-auto">
              <table className="w-full min-w-0 border-collapse text-left text-sm sm:min-w-[520px]">
                <thead className="hidden bg-white text-xs uppercase tracking-[0.12em] text-grey-600 sm:table-header-group">
                  <tr>
                    <th scope="col" className="border-b border-grey-200 px-5 py-3 font-bold">
                      Field
                    </th>
                    <th scope="col" className="border-b border-grey-200 px-5 py-3 font-bold">
                      Specification
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {product.technicalSpecs.map((spec) => (
                    <tr
                      key={spec.label}
                      className="flex flex-col px-5 py-3.5 sm:table-row sm:px-0 sm:py-0"
                    >
                      <th
                        scope="row"
                        className="font-semibold text-ink sm:w-48 sm:px-5 sm:py-4 sm:align-top"
                      >
                        {spec.label}
                      </th>
                      <td className="mt-1 leading-6 text-grey-600 sm:mt-0 sm:px-5 sm:py-4">
                        {spec.value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {!isSubscriptions ? (
          <div className="mt-10 rounded-lg border border-grey-200 bg-grey-50 p-5">
            <dl className="grid gap-4 sm:grid-cols-3">
              {SHELF_1_LINES.map((line) => (
                <div key={line.label}>
                  <dt className="text-sm font-bold text-ink">{line.label}</dt>
                  <dd className="mt-1 text-sm leading-6 text-grey-700">{line.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}

        {isSubscriptions && hasPlanFacts ? (
          <div className="mt-10 rounded-lg border border-grey-200 bg-grey-50 p-5">
            <dl className="grid gap-4 sm:grid-cols-3">
              {product.publisher ? (
                <div>
                  <dt className="text-sm font-bold text-ink">Publisher</dt>
                  <dd className="mt-1 text-sm leading-6 text-grey-700">{product.publisher}</dd>
                </div>
              ) : null}
              {product.termOptions && product.termOptions.length > 0 ? (
                <div>
                  <dt className="text-sm font-bold text-ink">Terms available</dt>
                  <dd className="mt-1 text-sm leading-6 text-grey-700">
                    {product.termOptions.join(", ")}
                  </dd>
                </div>
              ) : null}
              {product.seats ? (
                <div>
                  <dt className="text-sm font-bold text-ink">Seats</dt>
                  <dd className="mt-1 text-sm leading-6 text-grey-700">
                    {seatsText(product.seats)}
                  </dd>
                </div>
              ) : null}
              {product.renewalBehaviour ? (
                <div>
                  <dt className="text-sm font-bold text-ink">Renewals</dt>
                  <dd className="mt-1 text-sm leading-6 text-grey-700">
                    {product.renewalBehaviour}
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>
        ) : null}

        {product.procurementNotes ? (
          <div className="mt-6 rounded border border-grey-200 bg-grey-50 p-5 text-sm leading-6 text-grey-700">
            <strong className="text-ink">Procurement note:</strong> {product.procurementNotes}
          </div>
        ) : null}
      </div>
    </section>
  );
}
