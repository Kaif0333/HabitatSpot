/**
 * Reading the "which countries are switched off?" setting.
 *
 * Plain English: this is the one place that asks the database which countries
 * the founder has closed. It is deliberately tiny, and it is deliberately
 * forgiving — if the database is slow, unreachable, or simply has no such row
 * yet, the answer is "everywhere is open" rather than an error page. Failing
 * the other way would close a country because a query timed out, which is the
 * one outcome nobody could defend.
 *
 * A note for whoever picks this up next. Every other read on the site goes
 * through `src/server/dal/*`. The one that exists for this table,
 * `getAdminConfig`, starts with `requireAdmin()` — right for a settings screen,
 * wrong here, because the person who needs to be told their country is closed
 * is a visitor. Migration 001 gives `admin_config` no read rule for anybody but
 * an administrator either. So until a later ticket adds both — a public read
 * rule for the `region.` names and a `getPublicRegionAvailability()` in the
 * data layer — this reads through the ordinary session-scoped client, gets
 * nothing back for a visitor, and honestly reports "everywhere is open". The
 * exact change needed is written up in this ticket's report.
 */

import { getServerDbClient } from "@/server/db/client";

import { REGION_PAUSED_CONFIG_KEY, parsePausedCountries } from "./availability";

/**
 * The countries that are switched off right now.
 *
 * Never throws. A refusal, a missing row and a database that is not reachable
 * all give the same answer: an empty list.
 */
export async function readPausedCountries(): Promise<readonly string[]> {
  try {
    const db = await getServerDbClient();
    const { data, error } = await db
      .from("admin_config")
      .select("value")
      .eq("key", REGION_PAUSED_CONFIG_KEY)
      .maybeSingle();

    if (error || !data) return [];
    return parsePausedCountries(data.value);
  } catch {
    return [];
  }
}
