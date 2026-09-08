import { z } from "zod";

import { settingOr } from "./config";
import { fetchUpstreamJson, upstreamUrl } from "./http";

/**
 * The daily exchange rate behind the approximate price line under a price.
 *
 * Plain English: a price is always shown in the currency it was set in. Under
 * it we sometimes show a rough conversion, so somebody reading from another
 * country knows whether a place is worth a second look. That rough figure needs
 * yesterday's rates, and nothing more.
 *
 * The numbers are the European Central Bank's, published through
 * frankfurter.app. Nothing about a visitor is involved: a scheduled job asks
 * once a day for a table of numbers, and pages read the table.
 *
 * The rule that matters: **a stale rate hides the approximate line.** Showing a
 * wrong conversion is worse than showing none, so `fetchedAt` comes back with
 * every table and the page decides.
 */

/** Where the rates come from when nothing else is set. */
const DEFAULT_UPSTREAM = "https://api.frankfurter.app";

/** After this long, the table is too old to show a conversion from. */
export const RATES_STALE_AFTER_HOURS = 36;

/** A table of rates, all against one base currency. */
export type ExchangeRates = {
  /** The three-letter code every rate below is measured against. */
  base: string;
  /** The date the rates are for, as the source published it. */
  date: string;
  /** When we fetched them, so a page can tell whether they are stale. */
  fetchedAt: string;
  /** Three-letter code to how many of it one unit of the base buys. */
  rates: Readonly<Record<string, number>>;
};

/** The whole of what the rest of the project may do with exchange rates. */
export type ExchangeRatesService = {
  readonly ready: boolean;
  fetchRates(base: string): Promise<ExchangeRates>;
};

const currencySchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, "A currency is three letters, such as INR or GBP.");

const answerSchema = z.object({
  base: z.string(),
  date: z.string(),
  rates: z.record(z.string(), z.number()),
});

/** True when a table is too old to show a conversion from. */
export function ratesAreStale(rates: ExchangeRates, now: Date = new Date()): boolean {
  const fetched = Date.parse(rates.fetchedAt);
  if (Number.isNaN(fetched)) return true;
  const hoursOld = (now.getTime() - fetched) / (60 * 60 * 1000);
  return hoursOld > RATES_STALE_AFTER_HOURS;
}

/**
 * The exchange-rate service.
 *
 * No stub half: the source needs no key, and the setting exists only so the
 * source can be changed without a deployment.
 */
export function getExchangeRatesService(): ExchangeRatesService {
  const upstream = settingOr("FX_RATES_UPSTREAM", DEFAULT_UPSTREAM);

  return {
    ready: true,
    async fetchRates(base) {
      const code = currencySchema.parse(base);

      const answer = answerSchema.parse(
        await fetchUpstreamJson<unknown>({
          service: "exchange-rates",
          url: upstreamUrl("exchange-rates", upstream, "latest", { from: code }),
        }),
      );

      return {
        base: answer.base,
        date: answer.date,
        fetchedAt: new Date().toISOString(),
        rates: answer.rates,
      };
    },
  };
}
