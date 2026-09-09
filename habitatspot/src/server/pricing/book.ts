import { z } from "zod";

import { MODES, type Mode } from "@/lib/mode";
import { INDIA_TAX_BASIS_POINTS, isKnownCurrency, money, type Money } from "@/lib/money";

/**
 * The price list, as a shape rather than as numbers.
 *
 * Plain English, because a founder may read this:
 *
 *  · This file says what a HabitatSpot price *is* — a whole number of paise, a
 *    currency, and whether it is flat or varies by city. It contains no actual
 *    prices at all. The starting prices are next door in `defaults.ts`, and the
 *    prices the site really charges come from the settings table so they can be
 *    changed with a form rather than a deployment.
 *  · Every amount is stored the way money is stored everywhere on this site:
 *    whole minor units (paise) plus a three-letter code. ₹299 is 29900 and
 *    "INR". Never a decimal, never a ₹ sign. The sign is printed at the last
 *    moment, for one reader, by `src/lib/money.ts`.
 *  · Every price here is **tax-inclusive**. What is written is what is charged
 *    (product spec §5.3). The tax is worked backwards out of it for the invoice,
 *    never added on top at the last step.
 */

/** How often a price is charged. */
export type BillingCycle = "month" | "quarter" | "year" | "week" | "four-weeks";

/**
 * One line of the price list.
 *
 * `upToMinor` exists because two of our prices genuinely are not one number:
 * Premium for an employer and a Jobs Spotlight slot both depend on the city and
 * the kind of work. Rather than pick a number and pretend, the price list
 * carries the honest range and the page prints both ends of it.
 */
export type PriceLine = {
  /** Whole minor units, tax included. */
  readonly minor: number;
  /** The top of the range where the price varies by city; `null` when it is flat. */
  readonly upToMinor: number | null;
};

/** The three subscriptions, by name. */
export const PREMIUM_PLAN_IDS = ["owner", "multi", "employer"] as const;
export type PremiumPlanId = (typeof PREMIUM_PLAN_IDS)[number];

/** The three lengths a subscription can be bought for. */
export type PremiumCycle = Extract<BillingCycle, "month" | "quarter" | "year">;

/** One way to pay for one subscription: a length and its price. */
export type PremiumTerm = {
  readonly cycle: PremiumCycle;
  readonly price: PriceLine;
};

/** One subscription and every length it is sold in, monthly first. */
export type PremiumPlan = {
  readonly terms: readonly PremiumTerm[];
};

/** A Spotlight cycle is a week for Stay and Jobs, four weeks for Buy. */
export type SpotlightCycle = Extract<BillingCycle, "week" | "four-weeks">;

/**
 * What a Spotlight slot costs in one mode.
 *
 * `slots` holds three lines where the plan sets a ladder (slot one, two and
 * three), and a single line where the price varies by city and category
 * instead. The page reads the length rather than being told which is which.
 */
export type SpotlightPlan = {
  readonly cycle: SpotlightCycle;
  readonly slots: readonly PriceLine[];
};

/** The whole price list. */
export type PriceBook = {
  /** The currency every amount above is in. INR only at launch (spec §6). */
  readonly currency: string;
  /** The tax already inside every price, in hundredths of a percent. */
  readonly taxBasisPoints: number;
  readonly premium: Readonly<Record<PremiumPlanId, PremiumPlan>>;
  readonly spotlight: Readonly<Record<Mode, SpotlightPlan>>;
};

/* ---------------------------------------------------------------------------
   Reading a price list somebody typed into the settings table
   ------------------------------------------------------------------------ */

const minorSchema = z
  .number()
  .int("A price is a whole number of paise, never a decimal.")
  .nonnegative("A price cannot be negative.")
  .max(Number.MAX_SAFE_INTEGER);

const priceLineSchema = z.object({
  minor: minorSchema,
  upToMinor: minorSchema.nullable().default(null),
});

const premiumCycleSchema = z.enum(["month", "quarter", "year"]);

const premiumPlanSchema = z.object({
  terms: z
    .array(z.object({ cycle: premiumCycleSchema, price: priceLineSchema }))
    .min(1, "A subscription needs at least one length it can be bought for."),
});

const spotlightPlanSchema = z.object({
  cycle: z.enum(["week", "four-weeks"]),
  slots: z
    .array(priceLineSchema)
    .min(1, "A Spotlight plan needs at least one price.")
    .max(3, "There are only ever three slots."),
});

/**
 * What the settings table is allowed to hold under the pricing key.
 *
 * Everything is optional: a setting may change one mode's Spotlight prices and
 * leave the rest of the list exactly as it shipped. Anything not listed here is
 * rejected outright rather than quietly ignored, so a typed setting name is a
 * loud failure instead of a price that silently did not change.
 */
export const priceBookOverrideSchema = z
  .object({
    currency: z
      .string()
      .trim()
      .toUpperCase()
      .refine(isKnownCurrency, "We do not ship that currency.")
      .optional(),
    taxBasisPoints: z.number().int().min(0).max(10_000).optional(),
    premium: z.partialRecord(z.enum(PREMIUM_PLAN_IDS), premiumPlanSchema).optional(),
    spotlight: z.partialRecord(z.enum(MODES), spotlightPlanSchema).optional(),
  })
  .strict();

/** A partly-filled price list, as read out of the settings table. */
export type PriceBookOverride = z.infer<typeof priceBookOverrideSchema>;

/**
 * Lay the settings on top of the starting prices.
 *
 * A plan is replaced as a whole, never field by field. That is deliberate: a
 * founder setting the Stay Spotlight prices sets all three slots together, so
 * there is no way to end up with slot two dearer than slot one because only one
 * of them was changed.
 */
export function mergePriceBook(
  defaults: PriceBook,
  override: PriceBookOverride | null | undefined,
): PriceBook {
  if (!override) return defaults;

  const premium = { ...defaults.premium };
  for (const id of PREMIUM_PLAN_IDS) {
    const replacement = override.premium?.[id];
    if (replacement) premium[id] = replacement;
  }

  const spotlight = { ...defaults.spotlight };
  for (const mode of MODES) {
    const replacement = override.spotlight?.[mode];
    if (replacement) spotlight[mode] = replacement;
  }

  return {
    currency: override.currency ?? defaults.currency,
    taxBasisPoints: override.taxBasisPoints ?? defaults.taxBasisPoints,
    premium,
    spotlight,
  };
}

/**
 * Read a settings value that may be anything at all.
 *
 * A value that does not fit the shape above is thrown away and the starting
 * prices are used instead. A wrong price on a public page is worse than an old
 * one, so this never guesses at what was meant.
 */
export function readPriceBookOverride(value: unknown): PriceBookOverride | null {
  const parsed = priceBookOverrideSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/* ---------------------------------------------------------------------------
   Turning a line of the price list into money
   ------------------------------------------------------------------------ */

/** The bottom of a price line, as money. */
export function priceOf(book: PriceBook, line: PriceLine): Money {
  return money(line.minor, book.currency);
}

/** The top of a price line, as money — or `null` when the price is flat. */
export function priceCeilingOf(book: PriceBook, line: PriceLine): Money | null {
  return line.upToMinor === null ? null : money(line.upToMinor, book.currency);
}

/** Is this price a range rather than one number? */
export function isPriceRange(line: PriceLine): boolean {
  return line.upToMinor !== null && line.upToMinor !== line.minor;
}

/** The cheapest line in a list — what a "from" price on the page is built out of. */
export function cheapestLine(lines: readonly PriceLine[]): PriceLine | null {
  return lines.reduce<PriceLine | null>(
    (best, line) => (best === null || line.minor < best.minor ? line : best),
    null,
  );
}

/** The tax rate as ordinary words: "18%". */
export function taxRateInWords(book: PriceBook): string {
  const percent = book.taxBasisPoints / 100;
  return `${Number.isInteger(percent) ? percent : percent.toFixed(2)}%`;
}

/** The tax rate we ship with, so a caller need not reach into money.ts for it. */
export const DEFAULT_TAX_BASIS_POINTS = INDIA_TAX_BASIS_POINTS;
