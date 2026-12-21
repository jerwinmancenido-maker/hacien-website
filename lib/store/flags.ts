/**
 * Store feature flags (Stage 1, P-4d).
 *
 * The second shelf, renamed "1-year annual software licences (one-time
 * payment, manual renewal)", stays built but is OFF. While it is off:
 * its entries are visible nowhere (the catalogue selectors drop them),
 * /store/subscriptions redirects to /store, the route is out of the
 * sitemap, and no nav, footer, homepage or /store surface links to it
 * or names it. Turning it on is its own reviewed change, not a config
 * toggle: flip this constant in a PR.
 */
export const SUBSCRIPTIONS_SHELF_ENABLED: boolean = false;

/** The shelf's public name, for when the flag is turned on. */
export const SOFTWARE_LICENCES_SHELF_NAME =
  "1-year annual software licences (one-time payment, manual renewal)";
