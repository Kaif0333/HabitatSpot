/**
 * Money — whole minor units and a currency code, and never anything else.
 *
 * Plain English: a price is stored as a whole number of the smallest coin in
 * that currency, plus the three-letter code. ₹299 is stored as `29900` and
 * `"INR"`. £4.50 is `450` and `"GBP"`. ¥500 is `500` and `"JPY"`, because the
 * yen has no smaller coin at all.
 *
 * Why we are this strict (spec §2.1 and §6):
 *
 *   · A decimal number on a computer cannot hold 0.01 exactly. Add a few
 *     thousand of them and the total quietly drifts. A whole number of paise
 *     cannot drift.
 *   · A currency symbol never goes in the database. `₹` is a thing we print at
 *     the last moment for one reader; the stored fact is `INR`.
 *   · "Divide by 100" is wrong for most of the world. The yen divides by 1, the
 *     Kuwaiti dinar by 1000. Every scaling in this file goes through the
 *     currency's own exponent, and an unknown currency is refused rather than
 *     guessed at.
 *
 * A listing is always priced and shown in the currency of the country it is in,
 * because that is the money that will actually change hands. The reader's own
 * currency may appear underneath as an approximate conversion — and if the rate
 * table is stale, that line disappears rather than showing a wrong number.
 */

import { normaliseDigits } from "@/lib/locale";

/** A price: a whole number of the smallest coin, plus the currency it is in. */
export type Money = {
  /** Whole minor units — paise, cents, fils. Never a decimal. */
  readonly minor: number;
  /** Three-letter currency code, upper case. Never a symbol. */
  readonly currency: string;
};

/** The row shape money takes in the database: an integer and a code. */
export type MoneyRow = {
  readonly amount_minor: number;
  readonly currency: string;
};

/** Asked to work with a currency we do not ship. */
export class UnknownCurrencyError extends Error {
  readonly kind = "unknown-currency" as const;
  constructor(code: string) {
    super(`Unknown currency code: ${code}`);
    this.name = "UnknownCurrencyError";
  }
}

/** Asked to add rupees to pounds. That is a bug, not a user mistake. */
export class CurrencyMismatchError extends Error {
  readonly kind = "currency-mismatch" as const;
  constructor(a: string, b: string) {
    super(`Cannot combine ${a} with ${b}: convert first, or keep them apart`);
    this.name = "CurrencyMismatchError";
  }
}

/** Currencies with no smaller coin at all: the price is already whole. */
const EXPONENT_0 = [
  "CLP", "ISK", "JPY", "KRW", "PYG", "RWF", "UGX", "VND", "VUV",
  "XAF", "XOF", "XPF", "BIF", "DJF", "GNF", "KMF",
];

/** Currencies whose smallest coin is a thousandth. */
const EXPONENT_3 = ["BHD", "IQD", "JOD", "KWD", "LYD", "OMR", "TND"];

/**
 * Currencies whose smallest coin is a hundredth. Written out rather than
 * assumed: "default to two decimals" is exactly how a yen price ends up a
 * hundred times too big.
 */
const EXPONENT_2 = [
  // South Asia
  "INR", "AFN", "BDT", "BTN", "LKR", "MVR", "NPR", "PKR",
  // Europe
  "ALL", "BAM", "BGN", "BYN", "CHF", "CZK", "DKK", "EUR", "GBP", "GEL",
  "HUF", "MDL", "MKD", "NOK", "PLN", "RON", "RSD", "RUB", "SEK", "TRY",
  "UAH",
  // The Americas
  "ARS", "BOB", "BRL", "CAD", "COP", "CRC", "DOP", "GTQ", "JMD", "MXN",
  "PAB", "PEN", "TTD", "USD", "UYU",
  // The Middle East and Africa
  "AED", "DZD", "EGP", "ETB", "GHS", "ILS", "KES", "LBP", "MAD", "MUR",
  "NGN", "QAR", "SAR", "TZS", "YER", "ZAR", "ZMW",
  // Asia and the Pacific
  "AMD", "AUD", "AZN", "CNY", "FJD", "HKD", "IDR", "KGS", "KHR", "KZT",
  "LAK", "MMK", "MNT", "MOP", "MYR", "NZD", "PGK", "PHP", "SGD", "THB",
  "TJS", "TWD", "UZS",
];

/**
 * Every currency we ship, and how many decimal places it really has.
 *
 * A currency missing from this table is a typed failure everywhere, never a
 * quiet guess. Adding one is a single line here.
 */
export const CURRENCY_EXPONENTS: Readonly<Record<string, number>> =
  Object.freeze({
    ...Object.fromEntries(EXPONENT_0.map((code) => [code, 0])),
    ...Object.fromEntries(EXPONENT_2.map((code) => [code, 2])),
    ...Object.fromEntries(EXPONENT_3.map((code) => [code, 3])),
  });

/** Do we ship this currency? */
export function isKnownCurrency(code: unknown): code is string {
  return (
    typeof code === "string" &&
    Object.hasOwn(CURRENCY_EXPONENTS, code.toUpperCase())
  );
}

/**
 * How many minor units make one major unit: 100 for the rupee, 1 for the yen,
 * 1000 for the dinar. The only place a scaling number ever comes from.
 */
export function minorUnitsPerMajor(code: string): number {
  const upper = code.toUpperCase();
  const exponent = CURRENCY_EXPONENTS[upper];
  if (exponent === undefined) throw new UnknownCurrencyError(code);
  return 10 ** exponent;
}

/** How many decimal places this currency writes. */
export function currencyExponent(code: string): number {
  const exponent = CURRENCY_EXPONENTS[code.toUpperCase()];
  if (exponent === undefined) throw new UnknownCurrencyError(code);
  return exponent;
}

/**
 * Build a price. The amount must already be whole minor units — anything with a
 * decimal point in it is a bug caught here rather than a rounding error found
 * six months later in an invoice.
 */
export function money(minor: number, currency: string): Money {
  const code = currency.toUpperCase();
  if (!isKnownCurrency(code)) throw new UnknownCurrencyError(currency);
  if (!Number.isSafeInteger(minor)) {
    throw new TypeError(
      `Money must be whole minor units; received ${String(minor)}`,
    );
  }
  return { minor, currency: code };
}

/** Nothing, in this currency. */
export function zeroMoney(currency: string): Money {
  return money(0, currency);
}

/** Why a typed-in amount could not be read. */
export type MoneyParseFailure =
  | "empty"
  | "unknown-currency"
  | "not-a-number"
  | "out-of-range";

/** Either the price, or a plain reason it could not be read. */
export type MoneyParseResult =
  | { readonly ok: true; readonly value: Money }
  | { readonly ok: false; readonly reason: MoneyParseFailure };

/** The currency symbols people paste in front of an amount. */
const CURRENCY_SYMBOLS =
  /[$¢-¥֏؋߾߿৲৳৻૱௹฿៛₠-₿﷼﹩＄￠￡￥￦]/g;

/**
 * Whole-number helpers, spelled the long way round because this project
 * targets a language version older than the short spelling. They mean the
 * ordinary numbers zero, one, two and ten.
 */
const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);
const TEN = BigInt(10);

/** Ten to the power of n, as an exact whole number. */
function tenToThe(power: number): bigint {
  return TEN ** BigInt(power);
}

/**
 * Divide exactly, rounding half to even ("banker's rounding").
 *
 * Half to even is the rule that does not drift: rounding halves always upwards
 * quietly adds money over thousands of invoices. This is the one rounding site
 * for every division in this file.
 */
function divideRoundHalfEven(numerator: bigint, denominator: bigint): bigint {
  const negative = numerator < ZERO !== denominator < ZERO;
  const top = numerator < ZERO ? -numerator : numerator;
  const bottom = denominator < ZERO ? -denominator : denominator;

  const whole = top / bottom;
  const remainder = top % bottom;
  const twice = remainder * TWO;

  let rounded = whole;
  if (twice > bottom) rounded = whole + ONE;
  else if (twice === bottom && whole % TWO === ONE) rounded = whole + ONE;

  return negative ? -rounded : rounded;
}

/**
 * Read an amount somebody typed.
 *
 * Digits from any keyboard are folded to plain ones first, a pasted currency
 * symbol is dropped, spaces and grouping commas are ignored, and the result is
 * scaled by the currency's own exponent. More decimals than the currency has
 * are rounded once, here, and never again.
 *
 * The interface is English at launch, so a full stop is the decimal point and a
 * comma only groups digits. That is stated rather than assumed, because it is
 * the sort of thing that changes when a language is added.
 */
export function parseMoney(input: string, currency: string): MoneyParseResult {
  if (!isKnownCurrency(currency)) return { ok: false, reason: "unknown-currency" };

  const cleaned = normaliseDigits(input)
    .replace(CURRENCY_SYMBOLS, "")
    .replace(/[\s,_]/g, "")
    .trim();

  if (cleaned.length === 0) return { ok: false, reason: "empty" };
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(cleaned)) {
    return { ok: false, reason: "not-a-number" };
  }

  const negative = cleaned.startsWith("-");
  const unsigned = cleaned.replace(/^[+-]/, "");
  const [whole = "", fraction = ""] = unsigned.split(".");
  const digits = BigInt(`${whole || "0"}${fraction}`);
  const exponent = currencyExponent(currency);

  const minorBig =
    fraction.length <= exponent
      ? digits * tenToThe(exponent - fraction.length)
      : divideRoundHalfEven(digits, tenToThe(fraction.length - exponent));

  const signed = negative ? -minorBig : minorBig;
  if (
    signed > BigInt(Number.MAX_SAFE_INTEGER) ||
    signed < BigInt(Number.MIN_SAFE_INTEGER)
  ) {
    return { ok: false, reason: "out-of-range" };
  }

  return { ok: true, value: money(Number(signed), currency) };
}

/** How the currency is named beside the number. */
export type CurrencyDisplay = "symbol" | "narrowSymbol" | "code" | "name";

export type FormatMoneyOptions = {
  /** The reader's formatting tag, e.g. `en-IN`. */
  locale?: string;
  /** `₹299`, `INR 299` or `299 Indian rupees`. */
  display?: CurrencyDisplay;
  /**
   * `auto` hides the decimals on a whole amount, so a price reads ₹299 rather
   * than ₹299.00. `always` keeps them, which is what an invoice line needs.
   */
  fractions?: "auto" | "always";
  /** `compact` writes ₹1.2Cr for an Indian reader. Off by default. */
  notation?: "standard" | "compact";
};

/**
 * Write a price for one reader.
 *
 * The symbol appears here and only here — it is never stored. Formatting is
 * done on the server so a cached page cannot flash the wrong currency (build
 * plan, Part 3.3).
 */
export function formatMoney(
  value: Money,
  options: FormatMoneyOptions = {},
): string {
  const {
    locale = "en-IN",
    display = "symbol",
    fractions = "auto",
    notation = "standard",
  } = options;

  const exponent = currencyExponent(value.currency);
  const perMajor = minorUnitsPerMajor(value.currency);
  const major = value.minor / perMajor;
  const isWhole = value.minor % perMajor === 0;
  const digits = fractions === "always" || !isWhole ? exponent : 0;

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: value.currency,
    currencyDisplay: display,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    notation,
  }).format(major);
}

/** The amount on its own, with no symbol — for an input box the reader edits. */
export function formatMoneyAmount(value: Money, locale = "en-IN"): string {
  const exponent = currencyExponent(value.currency);
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: exponent,
    maximumFractionDigits: exponent,
    useGrouping: false,
  }).format(value.minor / minorUnitsPerMajor(value.currency));
}

/** The two columns money occupies in the database. */
export function moneyToRow(value: Money): MoneyRow {
  return { amount_minor: value.minor, currency: value.currency };
}

/** A price read back out of the database. */
export function moneyFromRow(row: MoneyRow): Money {
  return money(row.amount_minor, row.currency);
}

/** Are these two amounts in the same currency? */
export function isSameCurrency(a: Money, b: Money): boolean {
  return a.currency === b.currency;
}

/** Insist that two amounts are in the same currency before combining them. */
function assertSameCurrency(a: Money, b: Money): void {
  if (!isSameCurrency(a, b)) {
    throw new CurrencyMismatchError(a.currency, b.currency);
  }
}

/** Add two prices in the same currency. */
export function addMoney(a: Money, b: Money): Money {
  assertSameCurrency(a, b);
  return money(a.minor + b.minor, a.currency);
}

/** Take one price away from another, in the same currency. */
export function subtractMoney(a: Money, b: Money): Money {
  assertSameCurrency(a, b);
  return money(a.minor - b.minor, a.currency);
}

/** Order two prices in the same currency: -1, 0 or 1. */
export function compareMoney(a: Money, b: Money): number {
  assertSameCurrency(a, b);
  return a.minor === b.minor ? 0 : a.minor < b.minor ? -1 : 1;
}

/**
 * Multiply a price by a plain fraction — three months of a monthly plan, or a
 * price per square metre. The single rounding is half to even.
 */
export function scaleMoney(
  value: Money,
  numerator: number,
  denominator = 1,
): Money {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator)) {
    throw new TypeError("A price can only be scaled by a real number");
  }
  if (denominator === 0) throw new TypeError("Cannot scale a price by zero");

  // Work in whole numbers: turn the fraction into two integers first. Nine
  // decimal places is far more than any real price needs, and staying under
  // that keeps the lifted numbers exact.
  const decimals = Math.min(
    9,
    Math.max(decimalPlaces(numerator), decimalPlaces(denominator)),
  );
  const lift = tenToThe(decimals);
  const top = BigInt(Math.round(numerator * Number(lift)));
  const bottom = BigInt(Math.round(denominator * Number(lift)));

  const scaled = divideRoundHalfEven(BigInt(value.minor) * top, bottom);
  return money(Number(scaled), value.currency);
}

/** How many decimal places a plain number is written with. */
function decimalPlaces(value: number): number {
  if (Number.isInteger(value)) return 0;
  const text = value.toString();
  if (text.includes("e") || text.includes("E")) return 0;
  return text.split(".")[1]?.length ?? 0;
}

/**
 * Split a whole amount across weights so that the parts add up to it exactly.
 *
 * Plain English: three people splitting ₹10.01 get 334, 334 and 333 paise — not
 * three roundings that quietly lose or invent a paisa. Every division of money
 * on this site goes through this one function, so "the parts add up to the
 * whole" is proved once instead of hoped for in twenty places.
 *
 * The leftover goes to the largest remainders first, and ties go to the earlier
 * position, so the same input always gives the same answer.
 */
export function allocate(amount: number, weights: readonly number[]): number[] {
  if (!Number.isSafeInteger(amount)) {
    throw new TypeError("Only a whole amount can be split");
  }
  const count = weights.length;
  if (count === 0) return [];
  if (amount < 0) return allocate(-amount, weights).map((share) => -share);

  const cleaned = weights.map((weight) =>
    Number.isFinite(weight) && weight > 0 ? Math.round(weight) : 0,
  );
  const weightSum = cleaned.reduce((total, weight) => total + weight, 0);
  // Weights that add up to nothing means "split it evenly" rather than a crash.
  const used = weightSum === 0 ? cleaned.map(() => 1) : cleaned;
  const total = BigInt(weightSum === 0 ? count : weightSum);

  const shares: number[] = [];
  const remainders: { remainder: bigint; index: number }[] = [];
  let distributed = 0;

  for (let index = 0; index < count; index += 1) {
    // Multiply first, then divide: no fraction is ever created.
    const product = BigInt(amount) * BigInt(used[index] ?? 0);
    const share = Number(product / total);
    shares.push(share);
    distributed += share;
    remainders.push({ remainder: product % total, index });
  }

  remainders.sort((a, b) =>
    a.remainder === b.remainder
      ? a.index - b.index
      : a.remainder > b.remainder
        ? -1
        : 1,
  );

  let leftover = amount - distributed;
  for (let position = 0; leftover > 0; position += 1, leftover -= 1) {
    const target = remainders[position]?.index ?? 0;
    shares[target] = (shares[target] ?? 0) + 1;
  }

  return shares;
}

/** The same split, handed back as prices. */
export function allocateMoney(
  value: Money,
  weights: readonly number[],
): Money[] {
  return allocate(value.minor, weights).map((share) =>
    money(share, value.currency),
  );
}

/** Indian tax on Premium and Spotlight: 18%, written in hundredths of a percent. */
export const INDIA_TAX_BASIS_POINTS = 1_800;

/**
 * Prices are shown tax-inclusive (spec §5.3), so the tax is worked backwards
 * out of the total rather than added on top. The two parts always add back up
 * to the price the person was shown.
 */
export function splitTaxInclusive(
  total: Money,
  basisPoints: number = INDIA_TAX_BASIS_POINTS,
): { readonly net: Money; readonly tax: Money } {
  if (!Number.isFinite(basisPoints) || basisPoints < 0) {
    throw new TypeError("A tax rate cannot be negative");
  }
  const taxMinor = divideRoundHalfEven(
    BigInt(total.minor) * BigInt(Math.round(basisPoints)),
    BigInt(10_000 + Math.round(basisPoints)),
  );
  const tax = money(Number(taxMinor), total.currency);
  return { net: subtractMoney(total, tax), tax };
}

/**
 * One day's exchange rates, stamped with the moment they were fetched.
 *
 * The nightly job refreshes this from the European Central Bank's published
 * rates (founder answers, #10). The stamp is the point: without it we could not
 * tell a fresh rate from a fortnight-old one.
 */
export type RateTable = {
  /** The currency every rate is quoted against, e.g. `EUR`. */
  readonly base: string;
  /** How many units of each currency one base unit buys. */
  readonly rates: Readonly<Record<string, number>>;
  /** When these rates were fetched, as an ISO instant in UTC. */
  readonly fetchedAt: string;
};

/**
 * How old a rate table may be before we stop using it: two days, which covers a
 * weekend gap in the published rates plus one failed refresh.
 */
export const RATE_STALE_AFTER_HOURS = 48;

/** One hour, in the units the language's date maths uses. Calendar arithmetic. */
const MILLISECONDS_PER_HOUR = 3_600_000;

/** How many hours old this rate table is at the given moment. */
export function rateAgeHours(table: RateTable, now: Date): number {
  const fetched = new Date(table.fetchedAt).getTime();
  if (Number.isNaN(fetched)) return Number.POSITIVE_INFINITY;
  return (now.getTime() - fetched) / MILLISECONDS_PER_HOUR;
}

/**
 * Is this rate table too old to quote?
 *
 * A table stamped in the future is treated as stale too: a clock that disagrees
 * with ours is not something to build a price on.
 */
export function isRateTableStale(
  table: RateTable,
  now: Date,
  maxAgeHours: number = RATE_STALE_AFTER_HOURS,
): boolean {
  const age = rateAgeHours(table, now);
  return !Number.isFinite(age) || age < 0 || age > maxAgeHours;
}

/** How many units of `to` one unit of `from` buys, or `null` if we cannot say. */
export function rateBetween(
  table: RateTable,
  from: string,
  to: string,
): number | null {
  const source = from.toUpperCase();
  const target = to.toUpperCase();
  if (source === target) return 1;

  const base = table.base.toUpperCase();
  const rateOf = (code: string): number | null => {
    if (code === base) return 1;
    const rate = table.rates[code];
    return typeof rate === "number" && Number.isFinite(rate) && rate > 0
      ? rate
      : null;
  };

  const fromRate = rateOf(source);
  const toRate = rateOf(target);
  if (fromRate === null || toRate === null) return null;
  return toRate / fromRate;
}

/**
 * The reader's own currency, underneath the listing's real price — or nothing.
 *
 * `null` is a first-class answer here, and the page is built to show nothing at
 * all when it comes back. That happens when the rates are stale, when we have
 * no rate for one of the currencies, or when the reader's currency is already
 * the listing's own. **A stale rate hides the line rather than showing a wrong
 * number** (spec §6) — a price a person acts on must never be a guess we could
 * not stand behind.
 */
export function convertApproximate(
  amount: Money,
  targetCurrency: string,
  table: RateTable,
  now: Date,
  maxAgeHours: number = RATE_STALE_AFTER_HOURS,
): Money | null {
  const target = targetCurrency.toUpperCase();
  if (!isKnownCurrency(target)) return null;
  if (target === amount.currency) return null;
  if (isRateTableStale(table, now, maxAgeHours)) return null;

  const rate = rateBetween(table, amount.currency, target);
  if (rate === null) return null;

  const majors = (amount.minor / minorUnitsPerMajor(amount.currency)) * rate;
  const converted = Math.round(majors * minorUnitsPerMajor(target));
  if (!Number.isSafeInteger(converted)) return null;

  return money(converted, target);
}
