import { reportServiceConfiguration } from "@/server/services/boot";

/**
 * Runs once, when a server starts.
 *
 * Plain English: the site talks to a handful of outside companies — the email
 * sender, the map, the payment page. Each one needs a setting filled in before
 * it can work. Rather than letting the first visitor discover a missing setting,
 * the server says so in its own log the moment it starts, naming the setting,
 * the company and the checkpoint it is needed by.
 *
 * It never throws, and it prints once per server.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    reportServiceConfiguration();
    // Hand the "how many times may this person do this?" counting to the
    // database, so every copy of the server shares one allowance. Migration
    // 002 (consume_token, prune_rate_limits) is live on the project — this
    // must never run before that migration is applied. The import is lazy so
    // the database code is never bundled for the edge runtime, which also
    // loads this file but has no database access.
    const { installDatabaseRateLimiter } = await import("@/server/rules/limits");
    installDatabaseRateLimiter();
  }
}
