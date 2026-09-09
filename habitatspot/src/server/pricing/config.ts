import { cacheLife, cacheTag } from "next/cache";

import { DEFAULT_PRICE_BOOK } from "./defaults";
import { mergePriceBook, readPriceBookOverride, type PriceBook, type PriceBookOverride } from "./book";

/**
 * Where the site's prices come from.
 *
 * Plain English, because a founder may read this:
 *
 *  · Prices belong in the settings table (`admin_config`), under one name, so
 *    that changing a price is a form to fill in and not a deployment to wait
 *    for. That is written down in the plan (build plan, open item 7).
 *  · Until that setting has been written, and any time the read fails, the site
 *    charges the starting prices in `defaults.ts` — which are the numbers from
 *    the product specification. A missing setting never means a missing price.
 *  · The result is held for days. The pricing page is one of the pages that is
 *    built once and served from the cache until the next deployment, and a
 *    price is not something that changes between two visitors, so nothing here
 *    is allowed to look at who is reading. That is also why the reader's own
 *    currency is worked out separately, outside this cache.
 *
 * The name below is the one an administrator's price form will write to, so it
 * is written here once rather than typed into two places later.
 */
export const PRICING_CONFIG_KEY = "pricing.book";

/**
 * The label that lets a price change take effect without a deployment.
 *
 * Anything that changes a price calls `updateTag(PRICING_CACHE_TAG)` afterwards
 * and every cached copy of the price list is thrown away at once.
 */
export const PRICING_CACHE_TAG = "pricing";

/**
 * Read the price settings out of the database.
 *
 * ── Why this hands back nothing today ─────────────────────────────────────
 * The settings table is administrators-only in the database's own rules
 * (migration 001: `admin_config` has a read rule for an administrator and for
 * nobody else), and the only door into it — `src/server/dal/adminConfig.ts` —
 * starts by resolving the reader's session. A page that is built once and
 * cached for days has no reader and no session, so it cannot use that door, and
 * a signed-out visitor could not read the row through it in any case.
 *
 * What is missing is a *public* read: a small allow-list of setting names that
 * anybody may read (prices are printed on a public page, so they are public by
 * definition), a read rule in the database to match, and one function in the
 * data layer that resolves no session. That belongs with the money work in
 * stage S4, and this is the single line that changes when it lands:
 *
 *     return readPriceBookOverride(await readPublicConfig(PRICING_CONFIG_KEY));
 *
 * Everything either side of it — the shape, the checking, the laying of the
 * setting over the starting prices, the cache and its label — is already built
 * and tested, so the change is that one line and nothing else.
 */
async function readPricingOverride(): Promise<PriceBookOverride | null> {
  // No public read of the settings table exists yet. See the note above.
  return readPriceBookOverride(undefined);
}

/**
 * The price list the site charges: the settings, laid over the starting prices.
 *
 * Held for days and labelled, so a price change clears it at once.
 */
export async function getPriceBook(): Promise<PriceBook> {
  "use cache";
  cacheLife("days");
  cacheTag(PRICING_CACHE_TAG);

  return mergePriceBook(DEFAULT_PRICE_BOOK, await readPricingOverride());
}
