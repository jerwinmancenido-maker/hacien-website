/**
 * StoreNotice — a plain-words notice band for store surfaces (build
 * plan, Decision C catalog): shelf rules, a display-only notice, the
 * cross-shelf note. It carries words and nothing else — no action
 * (that is CTABand's job), no styling decisions for a spec to make.
 *
 * Built natively first, then registered in the catalog (A2UI rule 2);
 * specs name it for the static notices, and store components compose
 * it for the dynamic ones (the enquiry cart's cross-shelf note).
 */

export function StoreNotice({
  title,
  text,
  flush = false,
}: {
  title?: string;
  text: string;
  /** Drop the band's own page padding when a padded surface (the
   *  enquiry cart) composes the notice inside itself. */
  flush?: boolean;
}) {
  return (
    <section className={flush ? "" : "px-4 py-6 sm:px-6 lg:px-8"}>
      <div className="mx-auto max-w-7xl rounded-lg border border-grey-200 bg-grey-50 px-5 py-4">
        {title ? <h2 className="text-base font-bold text-ink">{title}</h2> : null}
        <p className={`text-sm leading-6 text-grey-700 ${title ? "mt-1" : ""}`}>{text}</p>
      </div>
    </section>
  );
}
