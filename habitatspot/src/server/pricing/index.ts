/**
 * Prices, in one door.
 *
 * A page asks here for the price list and never writes a price of its own.
 * Everything else in this folder is the machinery behind that one sentence:
 * the shape a price takes (`book.ts`), the prices we start with
 * (`defaults.ts`), where the real ones are read from (`config.ts`), and the
 * exchange rates behind the approximate second line (`rates.ts`).
 */

export {
  DEFAULT_TAX_BASIS_POINTS,
  PREMIUM_PLAN_IDS,
  cheapestLine,
  isPriceRange,
  mergePriceBook,
  priceBookOverrideSchema,
  priceCeilingOf,
  priceOf,
  readPriceBookOverride,
  taxRateInWords,
  type BillingCycle,
  type PremiumCycle,
  type PremiumPlan,
  type PremiumPlanId,
  type PremiumTerm,
  type PriceBook,
  type PriceBookOverride,
  type PriceLine,
  type SpotlightCycle,
  type SpotlightPlan,
} from "./book";

export { DEFAULT_PRICE_BOOK } from "./defaults";
export { PRICING_CACHE_TAG, PRICING_CONFIG_KEY, getPriceBook } from "./config";
export { approximateRates } from "./rates";
