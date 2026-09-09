import { describe, expect, it } from "vitest";

import { MODES } from "@/lib/mode";
import { formatMoney, splitTaxInclusive } from "@/lib/money";
import {
  DEFAULT_PRICE_BOOK,
  PREMIUM_PLAN_IDS,
  cheapestLine,
  isPriceRange,
  mergePriceBook,
  priceCeilingOf,
  priceOf,
  readPriceBookOverride,
  taxRateInWords,
  type PriceBook,
} from "@/server/pricing";

/**
 * The price list.
 *
 * Plain English: these tests hold the pricing page to the promises the plan
 * makes about money. They are deliberately about the *rules* rather than about
 * one screen, so they still bite after the founder changes a price:
 *
 *   · every price is a whole number of paise in one currency we ship;
 *   · the tax is inside the price and the two halves add back up to it exactly;
 *   · a Spotlight slot never becomes cheaper than a week of Premium, which is
 *     the anti-cannibalisation rule from the product specification;
 *   · a setting from the database replaces a price, and a broken setting is
 *     thrown away rather than shown.
 */

/** One week as a fraction of a month, for comparing a weekly slot with a subscription. */
const WEEKS_PER_MONTH = 52 / 12;

/** The monthly Premium Owner price, which several rules below are measured against. */
function ownerMonthlyMinor(book: PriceBook): number {
  const term = book.premium.owner.terms.find((one) => one.cycle === "month");
  if (!term) throw new Error("No monthly Premium Owner price in the price list.");
  return term.price.minor;
}

describe("the price list we ship", () => {
  it("prices everything in one currency, in whole minor units", () => {
    const book = DEFAULT_PRICE_BOOK;
    expect(book.currency).toBe("INR");

    const everyLine = [
      ...PREMIUM_PLAN_IDS.flatMap((id) => book.premium[id].terms.map((term) => term.price)),
      ...MODES.flatMap((mode) => book.spotlight[mode].slots),
    ];
    expect(everyLine.length).toBeGreaterThan(0);

    for (const line of everyLine) {
      expect(Number.isSafeInteger(line.minor)).toBe(true);
      expect(line.minor).toBeGreaterThan(0);
      // Building the money is the check: an unknown currency or a decimal throws.
      expect(priceOf(book, line).currency).toBe("INR");
      if (line.upToMinor !== null) {
        expect(Number.isSafeInteger(line.upToMinor)).toBe(true);
        expect(line.upToMinor).toBeGreaterThanOrEqual(line.minor);
      }
    }
  });

  it("carries the anchors from the product specification", () => {
    const book = DEFAULT_PRICE_BOOK;
    expect(ownerMonthlyMinor(book)).toBe(29_900); // ₹299 a month
    expect(book.premium.multi.terms[0]?.price.minor).toBe(89_900); // ₹899 a month
    expect(book.spotlight.stay.cycle).toBe("week");
    expect(book.spotlight.buy.cycle).toBe("four-weeks");
    expect(book.spotlight.jobs.cycle).toBe("week");
    expect(book.spotlight.stay.slots.map((slot) => slot.minor)).toEqual([
      19_900, 14_900, 9_900,
    ]);
    expect(book.spotlight.buy.slots.map((slot) => slot.minor)).toEqual([
      149_900, 99_900, 59_900,
    ]);
  });

  it("orders the Stay and Buy slot ladders from dearest to cheapest", () => {
    for (const mode of ["stay", "buy"] as const) {
      const amounts = DEFAULT_PRICE_BOOK.spotlight[mode].slots.map((slot) => slot.minor);
      expect(amounts).toEqual([...amounts].sort((a, b) => b - a));
    }
  });

  it("keeps the cheapest weekly slot dearer than a week of Premium", () => {
    // The rule from product spec §5.3: a slot must always be the stronger and
    // the pricier of the two levers, or nobody would ever buy one.
    const book = DEFAULT_PRICE_BOOK;
    const premiumPerWeek = ownerMonthlyMinor(book) / WEEKS_PER_MONTH;

    const weekly = MODES.flatMap((mode) =>
      book.spotlight[mode].cycle === "week" ? book.spotlight[mode].slots : [],
    );
    const cheapest = cheapestLine(weekly);
    expect(cheapest).not.toBeNull();
    expect(cheapest?.minor ?? 0).toBeGreaterThan(premiumPerWeek);
  });

  it("keeps the longer subscriptions cheaper per month than the monthly one", () => {
    const book = DEFAULT_PRICE_BOOK;
    const monthsIn = { month: 1, quarter: 3, year: 12 } as const;
    const monthly = ownerMonthlyMinor(book);

    for (const term of book.premium.owner.terms) {
      const perMonth = term.price.minor / monthsIn[term.cycle];
      expect(perMonth).toBeLessThanOrEqual(monthly);
    }
  });
});

describe("tax", () => {
  it("is inside the price, and the two halves add back up to it exactly", () => {
    const book = DEFAULT_PRICE_BOOK;
    const total = priceOf(book, { minor: ownerMonthlyMinor(book), upToMinor: null });
    const { net, tax } = splitTaxInclusive(total, book.taxBasisPoints);

    expect(net.minor + tax.minor).toBe(total.minor);
    expect(net.currency).toBe(total.currency);
    // ₹299 tax-inclusive at 18% is ₹253.39 plus ₹45.61.
    expect(net.minor).toBe(25_339);
    expect(tax.minor).toBe(4_561);
  });

  it("is written as 18% in ordinary words", () => {
    expect(taxRateInWords(DEFAULT_PRICE_BOOK)).toBe("18%");
  });

  it("prints a price with the symbol and no stray decimals", () => {
    const book = DEFAULT_PRICE_BOOK;
    const written = formatMoney(priceOf(book, { minor: 29_900, upToMinor: null }), {
      locale: "en-IN",
    });
    expect(written).toContain("299");
    expect(written).not.toContain(".00");
  });
});

describe("a price that varies by city", () => {
  it("is a range, and both ends of it can be written", () => {
    const book = DEFAULT_PRICE_BOOK;
    const employer = book.premium.employer.terms[0]?.price;
    expect(employer).toBeDefined();
    if (!employer) return;

    expect(isPriceRange(employer)).toBe(true);
    expect(priceCeilingOf(book, employer)?.minor).toBe(149_900);
  });

  it("is not a range when the price is flat", () => {
    const flat = { minor: 29_900, upToMinor: null };
    expect(isPriceRange(flat)).toBe(false);
    expect(priceCeilingOf(DEFAULT_PRICE_BOOK, flat)).toBeNull();
  });
});

describe("settings from the database", () => {
  it("replace one plan and leave the rest exactly as it shipped", () => {
    const override = readPriceBookOverride({
      spotlight: {
        stay: {
          cycle: "week",
          slots: [{ minor: 24_900 }, { minor: 17_900 }, { minor: 11_900 }],
        },
      },
    });
    expect(override).not.toBeNull();

    const book = mergePriceBook(DEFAULT_PRICE_BOOK, override);
    expect(book.spotlight.stay.slots.map((slot) => slot.minor)).toEqual([
      24_900, 17_900, 11_900,
    ]);
    // Everything else is untouched.
    expect(book.spotlight.buy).toEqual(DEFAULT_PRICE_BOOK.spotlight.buy);
    expect(book.premium).toEqual(DEFAULT_PRICE_BOOK.premium);
    expect(book.currency).toBe(DEFAULT_PRICE_BOOK.currency);
  });

  it("fills in the missing top of a range as 'no range'", () => {
    const override = readPriceBookOverride({
      premium: { multi: { terms: [{ cycle: "month", price: { minor: 99_900 } }] } },
    });
    expect(override?.premium?.multi?.terms[0]?.price.upToMinor).toBeNull();
  });

  it("throws away a setting that is not the right shape", () => {
    for (const bad of [
      null,
      "₹299",
      { premium: { owner: { terms: [] } } }, // a plan with no price at all
      { spotlight: { stay: { cycle: "fortnight", slots: [{ minor: 100 }] } } },
      { premium: { owner: { terms: [{ cycle: "month", price: { minor: 299.5 } }] } } },
      { premium: { owner: { terms: [{ cycle: "month", price: { minor: -1 } }] } } },
      { currency: "XYZ" },
      { taxBasisPoints: 20_000 },
      { somethingElse: true },
    ]) {
      expect(readPriceBookOverride(bad)).toBeNull();
    }
  });

  it("leaves the price list alone when there is no setting at all", () => {
    expect(mergePriceBook(DEFAULT_PRICE_BOOK, null)).toEqual(DEFAULT_PRICE_BOOK);
    expect(mergePriceBook(DEFAULT_PRICE_BOOK, readPriceBookOverride(undefined))).toEqual(
      DEFAULT_PRICE_BOOK,
    );
  });
});

describe("the cheapest line", () => {
  it("is the smallest amount, and nothing at all in an empty list", () => {
    expect(cheapestLine([])).toBeNull();
    expect(
      cheapestLine([
        { minor: 19_900, upToMinor: null },
        { minor: 9_900, upToMinor: null },
        { minor: 14_900, upToMinor: null },
      ])?.minor,
    ).toBe(9_900);
  });
});
