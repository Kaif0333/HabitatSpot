/**
 * Writing things down for one particular reader.
 *
 * Plain English: everywhere else in the site a price is a whole number of
 * paise, an area is a number of square metres and a time is an instant in UTC.
 * This file is the last step, where those become "₹12,500", "1,200 sq ft" and
 * "Monday, 7 September 2026, 5:30 pm".
 *
 * Three habits worth knowing about:
 *
 *   1. Formatting happens on the server, so a page that has been cached and
 *      handed to thousands of people cannot flash the wrong currency at anyone
 *      (build plan, Part 3.3).
 *   2. Nothing here reads the clock. Anything that depends on "now" is handed
 *      the moment to use, so a cached page, a test and a screenshot all agree.
 *   3. A listing is always shown in its own country's money. The reader's own
 *      currency may appear underneath as an approximation — and if the rates
 *      are stale, that line simply is not there.
 */

import {
  formatMoney,
  convertApproximate,
  type CurrencyDisplay,
  type Money,
  type RateTable,
} from "@/lib/money";
import {
  IST_TIME_ZONE,
  MILLISECONDS_PER_MINUTE,
  isSameTimeZone,
  resolveTimeZone,
} from "@/lib/locale";
import {
  AREA_UNIT_LABELS,
  DISTANCE_UNIT_LABELS,
  areaTo,
  distanceTo,
  type Area,
  type AreaUnit,
  type Distance,
  type DistanceUnit,
} from "@/lib/units";

/** The formatting tag used when a caller has not said who is reading. */
const FALLBACK_LOCALE = "en-IN";

/** Calendar arithmetic, not motion timings — those live in `globals.css`. */
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;

/** Anything that can stand for a moment in time. */
export type Instant = Date | string | number;

/** Turn whatever we were handed into a real moment, or `null` if it is not one. */
export function toDate(value: Instant): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** A plain number, grouped the way this reader's country groups numbers. */
export function formatNumber(
  value: number,
  options: {
    locale?: string;
    minimumFractionDigits?: number;
    maximumFractionDigits?: number;
    notation?: "standard" | "compact";
  } = {},
): string {
  const {
    locale = FALLBACK_LOCALE,
    minimumFractionDigits,
    maximumFractionDigits,
    notation = "standard",
  } = options;
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits,
    maximumFractionDigits,
    notation,
  }).format(value);
}

/** A share written as a percentage: `0.18` becomes `18%`. */
export function formatPercent(
  fraction: number,
  options: { locale?: string; maximumFractionDigits?: number } = {},
): string {
  const { locale = FALLBACK_LOCALE, maximumFractionDigits = 0 } = options;
  return new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits,
  }).format(fraction);
}

/**
 * An area in one unit: "1,200 sq ft", "111.48 sq m", "2 acres".
 *
 * Square feet and square metres are shown whole, because nobody measures a room
 * to a hundredth. Acres and hectares keep two decimals, because on land that
 * is a real difference.
 */
export function formatArea(
  value: Area,
  unit: AreaUnit,
  options: { locale?: string; maximumFractionDigits?: number } = {},
): string {
  const { locale = FALLBACK_LOCALE } = options;
  const size = areaTo(value, unit);
  const decimals =
    options.maximumFractionDigits ??
    (unit === "acre" || unit === "hectare" ? 2 : 0);
  const number = formatNumber(size, {
    locale,
    maximumFractionDigits: decimals,
  });
  const labels = AREA_UNIT_LABELS[unit];
  // The label follows the number as it is printed, so a plot that reads "1
  // acre" never reads "1 acres".
  const shown = Number(size.toFixed(decimals));
  const label = Math.abs(shown) === 1 ? labels.one : labels.many;
  return `${number} ${label}`;
}

/**
 * The same area in both systems, which is what a Buy listing shows: "1,200 sq
 * ft · 111 sq m" (spec §6).
 */
export function formatAreaBoth(
  value: Area,
  options: { locale?: string; imperialFirst?: boolean } = {},
): string {
  const { locale = FALLBACK_LOCALE, imperialFirst = true } = options;
  const imperial = formatArea(value, "sqft", { locale });
  const metric = formatArea(value, "sqm", { locale });
  return imperialFirst
    ? `${imperial} · ${metric}`
    : `${metric} · ${imperial}`;
}

/** A distance: "3.2 km" or "2 mi". */
export function formatDistance(
  value: Distance,
  unit: DistanceUnit,
  options: { locale?: string; maximumFractionDigits?: number } = {},
): string {
  const { locale = FALLBACK_LOCALE, maximumFractionDigits = 1 } = options;
  const size = distanceTo(value, unit);
  return `${formatNumber(size, { locale, maximumFractionDigits })} ${DISTANCE_UNIT_LABELS[unit]}`;
}

/** How much of a date to write out. */
export type DateStyle = "short" | "long" | "dayMonth";

const DATE_STYLE_OPTIONS: Record<DateStyle, Intl.DateTimeFormatOptions> = {
  short: { day: "numeric", month: "short", year: "numeric" },
  long: { weekday: "long", day: "numeric", month: "long", year: "numeric" },
  dayMonth: { day: "numeric", month: "short" },
};

/** A date in the reader's own time zone: "7 Sep 2026". */
export function formatDate(
  value: Instant,
  options: { locale?: string; timeZone?: string; style?: DateStyle } = {},
): string {
  const date = toDate(value);
  if (date === null) return "";
  const {
    locale = FALLBACK_LOCALE,
    timeZone = IST_TIME_ZONE,
    style = "short",
  } = options;
  return new Intl.DateTimeFormat(locale, {
    ...DATE_STYLE_OPTIONS[style],
    timeZone: resolveTimeZone(timeZone),
  }).format(date);
}

/** A time of day in the reader's own zone: "5:30 pm". */
export function formatTimeOfDay(
  value: Instant,
  options: { locale?: string; timeZone?: string; withZoneName?: boolean } = {},
): string {
  const date = toDate(value);
  if (date === null) return "";
  const {
    locale = FALLBACK_LOCALE,
    timeZone = IST_TIME_ZONE,
    withZoneName = false,
  } = options;
  return new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
    timeZone: resolveTimeZone(timeZone),
    ...(withZoneName ? { timeZoneName: "short" as const } : {}),
  }).format(date);
}

/** A date and a time together, with the zone named when it is asked for. */
export function formatDateTime(
  value: Instant,
  options: {
    locale?: string;
    timeZone?: string;
    style?: DateStyle;
    withZoneName?: boolean;
  } = {},
): string {
  const date = toDate(value);
  if (date === null) return "";
  const {
    locale = FALLBACK_LOCALE,
    timeZone = IST_TIME_ZONE,
    style = "short",
    withZoneName = false,
  } = options;
  return new Intl.DateTimeFormat(locale, {
    ...DATE_STYLE_OPTIONS[style],
    hour: "numeric",
    minute: "2-digit",
    timeZone: resolveTimeZone(timeZone),
    ...(withZoneName ? { timeZoneName: "short" as const } : {}),
  }).format(date);
}

/** The steps a relative time is written in, largest first. */
const RELATIVE_STEPS: { unit: Intl.RelativeTimeFormatUnit; minutes: number }[] =
  [
    { unit: "year", minutes: MINUTES_PER_HOUR * HOURS_PER_DAY * 365 },
    { unit: "month", minutes: MINUTES_PER_HOUR * HOURS_PER_DAY * 30 },
    { unit: "week", minutes: MINUTES_PER_HOUR * HOURS_PER_DAY * 7 },
    { unit: "day", minutes: MINUTES_PER_HOUR * HOURS_PER_DAY },
    { unit: "hour", minutes: MINUTES_PER_HOUR },
    { unit: "minute", minutes: 1 },
  ];

/**
 * "3 days ago", "in 2 hours", "just now".
 *
 * The moment to measure against is handed in rather than read from the clock,
 * so a cached page cannot age in the reader's browser and a test never flakes.
 */
export function formatRelativeTime(
  value: Instant,
  now: Date,
  options: { locale?: string } = {},
): string {
  const date = toDate(value);
  if (date === null) return "";
  const { locale = FALLBACK_LOCALE } = options;

  const minutes =
    (date.getTime() - now.getTime()) / MILLISECONDS_PER_MINUTE;
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });

  for (const step of RELATIVE_STEPS) {
    if (Math.abs(minutes) >= step.minutes) {
      const amount = Math.trunc(minutes / step.minutes);
      return formatter.format(amount, step.unit);
    }
  }
  return "just now";
}

/** How long is left, broken into pieces a countdown can show. */
export type TimeRemaining = {
  readonly days: number;
  readonly hours: number;
  readonly minutes: number;
  /** True once the moment has passed. */
  readonly ended: boolean;
};

/** How long until a moment, measured from a moment we are handed. */
export function timeRemaining(target: Instant, now: Date): TimeRemaining {
  const date = toDate(target);
  if (date === null) return { days: 0, hours: 0, minutes: 0, ended: true };

  const totalMinutes = Math.floor(
    (date.getTime() - now.getTime()) / MILLISECONDS_PER_MINUTE,
  );
  if (totalMinutes <= 0) return { days: 0, hours: 0, minutes: 0, ended: true };

  const minutesPerDay = MINUTES_PER_HOUR * HOURS_PER_DAY;
  return {
    days: Math.floor(totalMinutes / minutesPerDay),
    hours: Math.floor((totalMinutes % minutesPerDay) / MINUTES_PER_HOUR),
    minutes: totalMinutes % MINUTES_PER_HOUR,
    ended: false,
  };
}

/** "2 days 4 hours left", or "Ended" once the moment has passed. */
export function formatTimeRemaining(target: Instant, now: Date): string {
  const left = timeRemaining(target, now);
  if (left.ended) return "Ended";
  if (left.days > 0) return `${left.days}d ${left.hours}h left`;
  if (left.hours > 0) return `${left.hours}h ${left.minutes}m left`;
  return `${left.minutes}m left`;
}

/** A Spotlight cycle boundary, said twice so nobody has to do the sums. */
export type CycleWindowText = {
  /** The window in Indian time, always. */
  readonly indian: string;
  /** The same window in the reader's own time, or `null` if that is the same. */
  readonly reader: string | null;
};

/**
 * When a Spotlight cycle starts and ends.
 *
 * The company is Indian, so every cycle boundary is named in Indian time. A
 * reader in London is also told what that is for them, because a countdown that
 * quietly means "half past five in a city you have never been to" is a
 * countdown that lies (spec §6). A reader who is already on Indian time is told
 * once, not twice.
 */
export function formatCycleWindow(
  start: Instant,
  end: Instant,
  options: { locale?: string; timeZone?: string } = {},
): CycleWindowText {
  const from = toDate(start);
  const to = toDate(end);
  if (from === null || to === null) return { indian: "", reader: null };

  const { locale = FALLBACK_LOCALE, timeZone = IST_TIME_ZONE } = options;
  const readerZone = resolveTimeZone(timeZone);

  const window = (zone: string): string =>
    `${formatDateTime(from, { locale, timeZone: zone, withZoneName: true })} to ${formatDateTime(
      to,
      { locale, timeZone: zone, withZoneName: true },
    )}`;

  const indian = window(IST_TIME_ZONE);
  const sameClock = isSameTimeZone(readerZone, IST_TIME_ZONE, from);

  return { indian, reader: sameClock ? null : window(readerZone) };
}

/** A pay range or a budget: "₹15,000 – ₹22,000". */
export function formatMoneyRange(
  from: Money | null,
  to: Money | null,
  options: { locale?: string; display?: CurrencyDisplay } = {},
): string {
  const { locale = FALLBACK_LOCALE, display = "symbol" } = options;
  const write = (value: Money) => formatMoney(value, { locale, display });

  if (from && to) {
    return from.minor === to.minor
      ? write(from)
      : `${write(from)} – ${write(to)}`;
  }
  if (from) return `From ${write(from)}`;
  if (to) return `Up to ${write(to)}`;
  // Jobs say so plainly rather than hiding an empty pay range (spec §2.3).
  return "Not disclosed";
}

/** How often a pay figure is paid. */
export type PayPeriod = "hour" | "day" | "week" | "month" | "year";

const PAY_PERIOD_LABELS: Record<PayPeriod, string> = {
  hour: "an hour",
  day: "a day",
  week: "a week",
  month: "a month",
  year: "a year",
};

/** "₹15,000 – ₹22,000 a month", or "Not disclosed". */
export function formatPayRange(
  from: Money | null,
  to: Money | null,
  period: PayPeriod,
  options: { locale?: string; display?: CurrencyDisplay } = {},
): string {
  const range = formatMoneyRange(from, to, options);
  if (!from && !to) return range;
  return `${range} ${PAY_PERIOD_LABELS[period]}`;
}

/** A listing's price, and the approximate line underneath it — or no line. */
export type PriceLines = {
  /** The listing's own currency. Always present, always the real price. */
  readonly primary: string;
  /** The reader's currency, or `null` when we will not stand behind a number. */
  readonly approximate: string | null;
  /** The plain-words note that goes with the approximate line. */
  readonly approximateNote: string | null;
};

/**
 * The price as a listing page shows it.
 *
 * The rule, in one place: a listing is priced in the currency of the country it
 * is in, because that is the money that will actually change hands, and that
 * price is always what is shown first. The reader's own currency appears
 * underneath only when we have a rate we would stand behind. **A stale rate
 * hides the second line rather than showing a wrong number** (spec §6): the
 * caller renders `approximate` when it is there and nothing at all when it is
 * `null`.
 */
export function formatListingPrice(
  amount: Money,
  options: {
    locale?: string;
    display?: CurrencyDisplay;
    readerCurrency?: string | null;
    rates?: RateTable | null;
    /** The moment to judge the rates against. Without it, no second line. */
    now?: Date | null;
    maxAgeHours?: number;
  } = {},
): PriceLines {
  const {
    locale = FALLBACK_LOCALE,
    display = "symbol",
    readerCurrency = null,
    rates = null,
    now = null,
    maxAgeHours,
  } = options;

  const primary = formatMoney(amount, { locale, display });
  const none: PriceLines = { primary, approximate: null, approximateNote: null };

  if (!readerCurrency || !rates || !now) return none;

  const converted =
    maxAgeHours === undefined
      ? convertApproximate(amount, readerCurrency, rates, now)
      : convertApproximate(amount, readerCurrency, rates, now, maxAgeHours);
  if (converted === null) return none;

  return {
    primary,
    approximate: `≈ ${formatMoney(converted, { locale, display })}`,
    approximateNote: `Approximate. The price is set in ${amount.currency}.`,
  };
}
