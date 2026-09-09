import { formatMoney, isKnownCurrency, minorUnitsPerMajor, money } from "@/lib/money";
import { AREA_UNIT_LABELS, isAreaUnit } from "@/lib/units";
import { DEFAULT_LOCALE } from "@/lib/locale";
import type { Mode } from "@/lib/mode";
import { SEARCH_SHAPES, type SearchField, type SearchShape } from "./shapes";

/**
 * Reading a search out of a web address, and writing one back into it.
 *
 * Plain English: a search on HabitatSpot lives entirely in the address bar. A
 * person can copy `/stay/search?where=Kothrud&budget=12000&basis=monthly` into
 * a message and the person who opens it sees exactly the same results. That is
 * only true if one piece of code decides what a valid answer looks like — this
 * one.
 *
 * Two jobs, and they are opposites:
 *
 *   readSearchValues()  the address in, filled-in boxes out
 *   buildSearchQuery()  filled-in boxes in, a tidy address out
 *
 * Anything unrecognised is dropped rather than passed along. Someone editing
 * the address by hand cannot make the search bar show a choice that does not
 * exist, and cannot push their own text through it onto the results page.
 *
 * No React here either: these are plain functions, so the tests read them
 * directly.
 */

/** Everything one search bar can hold, as plain text keyed by field name. */
export type SearchValues = Readonly<Record<string, string>>;

/** The shapes a set of web-address values can arrive in. */
export type SearchParamsInput =
  | URLSearchParams
  | Readonly<Record<string, string | readonly string[] | undefined>>;

/** How long a typed-in answer may be before we stop believing it. */
const MAX_TEXT_LENGTH = 120;

/** The largest figure we will carry in the address: a hundred billion. */
const MAX_AMOUNT = 1e11;

/** Pull one value out of whichever shape the caller had. */
function readOne(params: SearchParamsInput, key: string): string {
  if (typeof URLSearchParams !== "undefined" && params instanceof URLSearchParams) {
    return params.get(key) ?? "";
  }
  const raw = (params as Record<string, string | readonly string[] | undefined>)[key];
  if (Array.isArray(raw)) return raw[0] ?? "";
  return typeof raw === "string" ? raw : "";
}

/**
 * Tidy a line of typed text: one line, no runs of spaces, and short enough
 * that it is a search rather than an attempt to see what breaks.
 */
export function cleanText(raw: string): string {
  return raw.replace(/\s+/g, " ").trim().slice(0, MAX_TEXT_LENGTH);
}

/**
 * Tidy a number somebody typed. Grouping marks and a currency symbol are
 * ignored, because people paste prices in from other places; anything that is
 * still not a positive number comes back empty rather than as a nonsense zero.
 */
export function cleanAmount(raw: string): string {
  const digits = raw.replace(/[^\d.]/g, "");
  if (digits === "") return "";
  const value = Number(digits);
  if (!Number.isFinite(value) || value <= 0) return "";
  const capped = Math.min(value, MAX_AMOUNT);
  // A whole number stays whole: "12000", never "12000.00".
  return String(Number(capped.toFixed(2)));
}

/** The value for one field, as it should appear in a box. */
function cleanField(field: SearchField, params: SearchParamsInput): SearchValues {
  const raw = readOne(params, field.key);

  switch (field.kind) {
    case "place":
    case "text":
      return { [field.key]: cleanText(raw) };

    case "amount":
      return { [field.key]: cleanAmount(raw) };

    case "measure": {
      const unit = readOne(params, field.unitKey);
      return {
        [field.key]: cleanAmount(raw),
        [field.unitKey]: isAreaUnit(unit) ? unit : "",
      };
    }

    case "choice": {
      const known = field.options.some((option) => option.value === raw);
      return { [field.key]: known ? raw : "" };
    }

    case "toggle": {
      const known = field.options.some((option) => option.value === raw);
      return { [field.key]: known ? raw : field.fallback };
    }
  }
}

/**
 * The address in, filled-in boxes out.
 *
 * A field nobody has answered comes back as an empty string, which is what an
 * empty box holds — so the search bar never has to ask "was this missing, or
 * was it empty?".
 */
export function readSearchValues(mode: Mode, params: SearchParamsInput): SearchValues {
  const shape = SEARCH_SHAPES[mode];
  const values: Record<string, string> = {};
  for (const field of shape.fields) Object.assign(values, cleanField(field, params));
  return values;
}

/**
 * Filled-in boxes in, a tidy address out.
 *
 * Empty answers are left out entirely, so a search for "rooms in Kothrud"
 * reads `?where=Kothrud` and not `?where=Kothrud&budget=&occupancy=`. The
 * `basis` toggle is dropped as well when it is still on its everyday setting,
 * because an address should only say what somebody actually chose.
 */
export function buildSearchQuery(mode: Mode, values: SearchValues): SearchValues {
  const shape = SEARCH_SHAPES[mode];
  const clean = readSearchValues(mode, values);
  const query: Record<string, string> = {};

  for (const field of shape.fields) {
    const value = clean[field.key] ?? "";
    if (value === "") continue;
    if (field.kind === "toggle" && value === field.fallback) continue;
    query[field.key] = value;

    if (field.kind === "measure") {
      const unit = clean[field.unitKey] ?? "";
      // A size with no unit means nothing, so the unit travels with it.
      if (unit !== "") query[field.unitKey] = unit;
    }

    if (field.kind === "place") Object.assign(query, readSearchPoint(values));
  }

  return query;
}

/**
 * The exact point on the map, when a place was taken from the suggestions.
 *
 * It rides along beside the words so the results page can measure distance
 * from the right spot rather than guessing at the name a second time. It is
 * only ever written when somebody actually picked a suggestion, and it is
 * dropped the moment the words are edited by hand.
 */
export const POINT_KEYS = { latitude: "lat", longitude: "lon" } as const;

/** A coordinate, or nothing. Degrees only; anything else is not a place. */
function cleanCoordinate(raw: string, limit: number): string {
  if (raw.trim() === "") return "";
  const value = Number(raw);
  if (!Number.isFinite(value) || Math.abs(value) > limit) return "";
  return String(value);
}

/**
 * The point the place box put beside the words, when there is one.
 * Both halves have to be there: half a coordinate is not a place.
 */
export function readSearchPoint(params: SearchParamsInput): SearchValues {
  const latitude = cleanCoordinate(readOne(params, POINT_KEYS.latitude), 90);
  const longitude = cleanCoordinate(readOne(params, POINT_KEYS.longitude), 180);
  if (latitude === "" || longitude === "") return {};
  return { [POINT_KEYS.latitude]: latitude, [POINT_KEYS.longitude]: longitude };
}

/** True when nobody has answered anything at all. */
export function isEmptySearch(mode: Mode, values: SearchValues): boolean {
  return Object.keys(buildSearchQuery(mode, values)).length === 0;
}

/** How the settings that decide wording are handed in. */
export type SearchWordingOptions = {
  /** Three-letter currency code, e.g. `INR`. */
  currency: string;
  /** The reader's formatting tag, e.g. `en-IN`. */
  locale?: string;
};

/** A money figure written the way this reader expects to see it. */
export function formatSearchAmount(
  amount: string,
  { currency, locale = DEFAULT_LOCALE }: SearchWordingOptions,
): string {
  const value = Number(amount);
  if (!Number.isFinite(value) || value <= 0) return "";
  if (!isKnownCurrency(currency)) return amount;
  const minor = Math.round(value * minorUnitsPerMajor(currency));
  return formatMoney(money(minor, currency), { locale });
}

/**
 * The currency mark that sits inside the money box — `₹`, `£`, `€`.
 *
 * It is asked for rather than typed, so a reader in another country sees their
 * own mark without anybody adding a second list of symbols to the project.
 * When the browser has no opinion, the three-letter code is shown instead,
 * which is still correct and never wrong.
 */
export function currencyMark(currency: string, locale: string = DEFAULT_LOCALE): string {
  if (!isKnownCurrency(currency)) return "";
  try {
    const parts = new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      maximumFractionDigits: 0,
    }).formatToParts(0);
    return parts.find((part) => part.type === "currency")?.value ?? currency;
  } catch {
    return currency;
  }
}

/** What one answered field reads as in a sentence. */
function fieldSentence(
  field: SearchField,
  values: SearchValues,
  options: SearchWordingOptions,
): string | null {
  const value = values[field.key] ?? "";
  if (value === "") return null;

  switch (field.kind) {
    case "place":
      return `in ${value}`;
    case "text":
      return value;
    case "amount":
      return `up to ${formatSearchAmount(value, options) || value}`;
    case "measure": {
      const unit = values[field.unitKey] ?? "";
      const words = isAreaUnit(unit) ? AREA_UNIT_LABELS[unit].many : "";
      return `from ${value}${words ? ` ${words}` : ""}`;
    }
    case "toggle":
      // A switch still on its everyday setting is not something anybody chose,
      // so it is not read out — exactly as it is not written into the address.
      if (value === field.fallback) return null;
      return field.options.find((each) => each.value === value)?.label.toLowerCase() ?? null;

    case "choice": {
      const option = field.options.find((each) => each.value === value);
      return option ? option.label.toLowerCase() : null;
    }
  }
}

/**
 * The whole search as one plain sentence — "Find work: delivery rider, in
 * Hyderabad, full time".
 *
 * This is what a screen reader announces when the button is pressed, so the
 * person hears what they are about to ask for rather than only "search".
 */
export function searchSentence(
  mode: Mode,
  values: SearchValues,
  options: SearchWordingOptions,
): string {
  const shape: SearchShape = SEARCH_SHAPES[mode];
  const clean = readSearchValues(mode, values);
  const parts = shape.fields
    .map((field) => fieldSentence(field, clean, options))
    .filter((part): part is string => part !== null && part !== "");

  if (parts.length === 0) return `${shape.label}, with nothing narrowed down yet`;
  return `${shape.label}: ${parts.join(", ")}`;
}
