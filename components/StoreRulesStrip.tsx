/**
 * StoreRulesStrip — the store's rules as ONE quiet strip (Review Board
 * run 131, finding F2): plain single-line items in small muted text
 * under a hairline, no cards. The rules are subordinate reference copy,
 * so they render BELOW the surface's content (the listing or the empty
 * state), never ahead of it, and once per page: ShelfSection renders
 * the strip under its own content on the shelf listings, and the
 * /store index names the catalog component below both shelf sections.
 *
 * Built natively first, then registered in the catalog (A2UI rule 2).
 */

export function RulesStrip({
  rules,
  className = "",
}: {
  rules: readonly string[];
  className?: string;
}) {
  return (
    <div className={`border-t border-grey-200 pt-5 ${className}`}>
      <ul className="flex flex-col gap-1.5 text-[13px] leading-5 text-grey-600 sm:flex-row sm:flex-wrap sm:gap-x-3 sm:gap-y-1.5">
        {rules.map((rule, index) => (
          <li key={rule} className="flex items-baseline gap-3">
            {index > 0 ? (
              <span aria-hidden="true" className="hidden text-grey-300 sm:inline">
                ·
              </span>
            ) : null}
            <span>{rule}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * The strip as a catalog surface node (the /store index): the section
 * framing ShelfSection uses, holding only the strip, so the store-wide
 * rules sit below both shelf sections and appear once on the page.
 */
export function StoreRulesStrip({ rules }: { rules: readonly string[] }) {
  return (
    <section className="px-4 pb-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <RulesStrip rules={rules} />
      </div>
    </section>
  );
}
