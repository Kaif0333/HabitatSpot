import { cacheLife } from "next/cache";

import type { RateTable } from "@/lib/money";
import { getExchangeRatesService } from "@/server/services/exchangeRates";

/**
 * The exchange rates behind the approximate line under a price.
 *
 * Plain English, because a founder may read this:
 *
 *  · HabitatSpot bills in Indian rupees, and the rupee price is always what is
 *    shown. Somebody reading from Berlin also gets a rough figure in euros
 *    underneath, clearly marked approximate, so they know roughly what they are
 *    looking at.
 *  · The numbers are the European Central Bank's, fetched once and then held
 *    for hours. Nothing about the visitor is sent anywhere — we ask for a table
 *    of numbers and nothing else. The request happens on our own server, so the
 *    reader's browser never touches an outside address.
 *  · If the rates cannot be fetched, this hands back nothing and the page prints
 *    no second line at all. **A rate we cannot stand behind is worse than no
 *    conversion** (product spec §6), and every part of the page is built so
 *    that the missing line simply is not there rather than showing a dash.
 */
export async function approximateRates(base: string): Promise<RateTable | null> {
  "use cache";
  cacheLife("hours");

  try {
    const table = await getExchangeRatesService().fetchRates(base);
    return { base: table.base, rates: table.rates, fetchedAt: table.fetchedAt };
  } catch {
    // Unreachable, slow, or an answer we could not read. The page shows the
    // rupee price on its own, which is the price that is actually charged.
    return null;
  }
}
