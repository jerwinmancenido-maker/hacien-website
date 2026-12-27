/**
 * Store feature flags (Stage 1, P-4d / B5).
 *
 * The second shelf, renamed "1-year annual software licences (one-time
 * payment, manual renewal)", stays built but is OFF unless the
 * server-side environment variable HACIEN_ANNUAL_LICENCES_SHELF is set to
 * exactly "on". Any other value — unset, empty, "true", "ON", "1" — keeps
 * it off. The variable is never NEXT_PUBLIC_, so it is not sent to the
 * browser: in client code it reads as unset, which is off.
 *
 * While it is off: its entries are visible nowhere (the catalogue
 * selectors drop them), /store/subscriptions redirects to /store, the
 * route is out of the sitemap, the /solutions/cloud-productivity and
 * /solutions/software-licensing pages, their cards and sitemap entries
 * are gone, and no nav, footer, homepage or /store surface links to it
 * or names it.
 *
 * Pages are prerendered at build time, so the value that counts is the
 * one present when the site is built and started: switching it needs a
 * rebuild and restart, and only after PayMongo approval, a distributor
 * software reseller letter on hand, and Jerwin's OK.
 */
export const ANNUAL_LICENCES_SHELF_ENV = "HACIEN_ANNUAL_LICENCES_SHELF";

export function isAnnualLicencesShelfEnabled(
  env: Readonly<Record<string, string | undefined>> = process.env,
): boolean {
  return env[ANNUAL_LICENCES_SHELF_ENV] === "on";
}

/** The shelf's public name, for when the flag is turned on. */
export const SOFTWARE_LICENCES_SHELF_NAME =
  "1-year annual software licences (one-time payment, manual renewal)";
