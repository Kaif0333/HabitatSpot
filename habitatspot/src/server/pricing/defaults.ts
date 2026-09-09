import { DEFAULT_TAX_BASIS_POINTS, type PriceBook } from "./book";

/**
 * The prices HabitatSpot starts with.
 *
 * Plain English, because this is the file a founder changes:
 *
 *  · Every number below is straight out of the written plan
 *    (`03-product-spec.md` §5.3, accepted as the launch prices in
 *    `09-founder-answers.md`, answer 7). Not one of them was invented here.
 *  · They are the **fallback**. The site reads its prices from the settings
 *    table first; these are what it charges until somebody sets them there, and
 *    what it falls back to if that read ever fails. A page never carries a price
 *    of its own, so there is exactly one place a price can be wrong.
 *  · Amounts are whole paise. ₹299 is written 29_900. Multiply the rupee figure
 *    by 100 and nothing else.
 *  · Every amount already includes tax. ₹299 is what leaves the card.
 *  · Indian rupees only at launch (product spec §6): other currencies switch on
 *    when international payments are activated, and until then a reader abroad
 *    is shown the rupee price with an approximate conversion underneath.
 *
 * Two rules the plan attaches to these numbers, both of which the figures below
 * keep, and both of which must still hold if they are ever changed:
 *
 *  1. The Indian monthly Premium price stays under the amount above which a
 *     recurring payment needs the payer to type their PIN again — over that
 *     line, renewals fail silently. ₹299 is far under it.
 *  2. The cheapest Spotlight slot stays dearer than a week of Premium (₹299 a
 *     month is about ₹69 a week; the cheapest slot is ₹99 a week), so a slot is
 *     always the stronger and pricier lever of the two.
 */

/** Whole rupees to whole paise. Written out so no calculation is done by eye. */
function rupees(amount: number): number {
  return Math.round(amount * 100);
}

export const DEFAULT_PRICE_BOOK: PriceBook = {
  currency: "INR",
  taxBasisPoints: DEFAULT_TAX_BASIS_POINTS,

  premium: {
    /** One owner with a handful of rooms — the ordinary case. */
    owner: {
      terms: [
        { cycle: "month", price: { minor: rupees(299), upToMinor: null } },
        { cycle: "quarter", price: { minor: rupees(749), upToMinor: null } },
        { cycle: "year", price: { minor: rupees(1_999), upToMinor: null } },
      ],
    },
    /** An owner or operator running many listings at once. */
    multi: {
      terms: [{ cycle: "month", price: { minor: rupees(899), upToMinor: null } }],
    },
    /**
     * An employer. The plan gives a range rather than one number, because what
     * a shop in a student town will pay and what a small business in a large
     * city will pay are genuinely different. Both ends are printed.
     */
    employer: {
      terms: [
        { cycle: "month", price: { minor: rupees(499), upToMinor: rupees(1_499) } },
      ],
    },
  },

  spotlight: {
    /** Stay: a week, three slots, a flat price per city. */
    stay: {
      cycle: "week",
      slots: [
        { minor: rupees(199), upToMinor: null },
        { minor: rupees(149), upToMinor: null },
        { minor: rupees(99), upToMinor: null },
      ],
    },
    /** Buy: four weeks, three slots, a flat price. */
    buy: {
      cycle: "four-weeks",
      slots: [
        { minor: rupees(1_499), upToMinor: null },
        { minor: rupees(999), upToMinor: null },
        { minor: rupees(599), upToMinor: null },
      ],
    },
    /**
     * Jobs: a week, three slots, one price for all three — it varies by city
     * and by the kind of work rather than by which slot you land in, so the
     * plan sets a range and not a ladder.
     */
    jobs: {
      cycle: "week",
      slots: [{ minor: rupees(199), upToMinor: rupees(499) }],
    },
  },
};
