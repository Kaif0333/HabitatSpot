/**
 * The four settings behind the region sheet, and the order they are worked out
 * in.
 *
 * Plain English: a visitor should never have to tell us where they are before
 * the site is usable. So the sheet opens with an answer already in every box,
 * and the whole job of this file is to decide which answer that is — honestly,
 * and in the same order every time:
 *
 *   1. **What this person chose.** If they have ever set this by hand, that
 *      wins, for good. Nothing below is allowed to overwrite it.
 *   2. **What was last saved on this device.** The cookies the proxy writes on
 *      a first visit live here. If a later lookup fails, these are still the
 *      last thing that was true.
 *   3. **What the hosting platform guessed** from where the request came from.
 *   4. **India, rupees, square feet.** India is the pilot country (founder
 *      answers, #6), so a page with nothing at all behind it is at least
 *      honestly Indian rather than quietly American.
 *
 * Nothing in this file reads a cookie, a header or a database. It is handed
 * what was found and returns what to show, which is why the whole ladder is
 * tested in `tests/unit/region.spec.ts` without a browser.
 */

import { DEFAULT_LANGUAGE, isLanguageCode } from "@/lib/locale";
import {
  DEFAULT_REGION,
  currencyFor,
  isCountryCode,
  isCurrencyCode,
  isUnitSystem,
  regionFor,
  unitsFor,
  type UnitSystem,
} from "@/lib/region";

import { COUNTRY_NAMES, CURRENCY_NAMES } from "./catalogue";

/* ─────────────────────────────────────────────────────────────────────────────
 * The shape
 * ───────────────────────────────────────────────────────────────────────── */

/** The four things the sheet sets. */
export type RegionSettings = {
  /** Two-letter country code, upper case, e.g. `IN`. */
  readonly country: string;
  /** Three-letter currency code, upper case, e.g. `INR`. */
  readonly currency: string;
  /** Square feet and acres, or square metres and hectares. */
  readonly units: UnitSystem;
  /** Two-letter language code. `en` is the only one today. */
  readonly language: string;
};

/** What we show when we have been told nothing at all: India, rupees, sq ft. */
export const DEFAULT_REGION_SETTINGS: RegionSettings = Object.freeze({
  country: DEFAULT_REGION.country,
  currency: DEFAULT_REGION.currency,
  units: DEFAULT_REGION.units,
  language: DEFAULT_LANGUAGE,
});

/* ─────────────────────────────────────────────────────────────────────────────
 * The lists the sheet offers
 * ───────────────────────────────────────────────────────────────────────── */

/** One row of a picker: the value stored, and the words a person reads. */
export type RegionOption = {
  readonly value: string;
  readonly label: string;
};

/** Every country, already in reading order. */
export const COUNTRY_OPTIONS: readonly RegionOption[] = Object.freeze(
  Object.entries(COUNTRY_NAMES).map(([value, label]) => Object.freeze({ value, label })),
);

/** Every currency, in code order, written as "Indian Rupee (INR)". */
export const CURRENCY_OPTIONS: readonly RegionOption[] = Object.freeze(
  Object.entries(CURRENCY_NAMES).map(([value, label]) =>
    Object.freeze({ value, label: `${label} (${value})` }),
  ),
);

/**
 * The two measurement systems, said the way somebody looking for a flat would
 * say them rather than the way a standards body would.
 */
export const UNIT_OPTIONS: readonly { readonly value: UnitSystem; readonly label: string }[] =
  Object.freeze([
    Object.freeze({ value: "imperial" as UnitSystem, label: "Square feet and acres" }),
    Object.freeze({ value: "metric" as UnitSystem, label: "Square metres and hectares" }),
  ]);

/**
 * The languages the site is written in.
 *
 * English is the only one at launch and the control exists anyway, so that
 * adding a second language later is a translation job rather than a rebuild
 * (build plan Part 3, decision 1). A language that is not ready would be
 * listed as not ready rather than hidden — a hidden control cannot be planned
 * for — which is why the row carries a `ready` flag from day one.
 */
export const LANGUAGE_OPTIONS: readonly {
  readonly value: string;
  readonly label: string;
  readonly ready: boolean;
}[] = Object.freeze([Object.freeze({ value: "en", label: "English", ready: true })]);

/** Is this a country the sheet offers? */
export function isOfferedCountry(value: unknown): value is string {
  return (
    isCountryCode(value) &&
    Object.prototype.hasOwnProperty.call(COUNTRY_NAMES, value.toUpperCase())
  );
}

/** Is this a currency the sheet offers? */
export function isOfferedCurrency(value: unknown): value is string {
  return (
    isCurrencyCode(value) &&
    Object.prototype.hasOwnProperty.call(CURRENCY_NAMES, value.toUpperCase())
  );
}

/** Is this a language the site is actually written in today? */
export function isOfferedLanguage(value: unknown): value is string {
  if (!isLanguageCode(value)) return false;
  const code = value.toLowerCase();
  return LANGUAGE_OPTIONS.some((option) => option.value === code && option.ready);
}

/** The country name, or the code back again if we have never heard of it. */
export function countryName(code: string): string {
  return COUNTRY_NAMES[code.toUpperCase()] ?? code.toUpperCase();
}

/** The currency name, or the code back again. */
export function currencyName(code: string): string {
  return CURRENCY_NAMES[code.toUpperCase()] ?? code.toUpperCase();
}

/** What each measurement system is called on screen. */
export function unitsLabel(units: UnitSystem): string {
  return UNIT_OPTIONS.find((option) => option.value === units)?.label ?? units;
}

/* ─────────────────────────────────────────────────────────────────────────────
 * The ladder
 * ───────────────────────────────────────────────────────────────────────── */

/** The currency and units a country uses, when nobody has said otherwise. */
export function defaultsForCountry(country: string): {
  readonly currency: string;
  readonly units: UnitSystem;
} {
  if (!isOfferedCountry(country)) {
    return {
      currency: DEFAULT_REGION_SETTINGS.currency,
      units: DEFAULT_REGION_SETTINGS.units,
    };
  }
  const code = country.toUpperCase();
  return { currency: currencyFor(code), units: unitsFor(code) };
}

/** Anything we found, before it has been checked. Every field may be missing. */
export type RegionHints = {
  /** What this person set by hand, or what was last saved on this device. */
  readonly saved?: Partial<RegionSettings> | undefined;
  /** The country the hosting platform attached to the request, if it did. */
  readonly detectedCountry?: string | null | undefined;
};

/**
 * Fill every box, in the order at the top of this file.
 *
 * A value that fails its own check is treated as missing rather than passed on,
 * so a hand-edited cookie can change what a page looks like and nothing else.
 */
export function resolveRegionSettings(hints: RegionHints = {}): RegionSettings {
  const saved = hints.saved ?? {};

  const savedCountry = isOfferedCountry(saved.country) ? saved.country.toUpperCase() : null;
  const guessed = regionFor(hints.detectedCountry ?? null);
  const guessedCountry = isOfferedCountry(guessed.country) ? guessed.country : null;

  const country = savedCountry ?? guessedCountry ?? DEFAULT_REGION_SETTINGS.country;
  const fromCountry = defaultsForCountry(country);

  return {
    country,
    currency: isOfferedCurrency(saved.currency)
      ? saved.currency.toUpperCase()
      : fromCountry.currency,
    units: isUnitSystem(saved.units) ? saved.units : fromCountry.units,
    language: isOfferedLanguage(saved.language)
      ? saved.language.toLowerCase()
      : DEFAULT_REGION_SETTINGS.language,
  };
}

/**
 * Read a whole settings object out of something a stranger sent — a form, a
 * web address, a cookie jar.
 *
 * Every field is checked on its own, and a field that does not pass simply is
 * not there, so one bad value never throws away the other three.
 */
export function readRegionSettings(
  read: (name: keyof RegionSettings) => string | null | undefined,
): Partial<RegionSettings> {
  const found: {
    country?: string;
    currency?: string;
    units?: UnitSystem;
    language?: string;
  } = {};

  const country = read("country");
  if (isOfferedCountry(country)) found.country = country.toUpperCase();

  const currency = read("currency");
  if (isOfferedCurrency(currency)) found.currency = currency.toUpperCase();

  const units = read("units");
  if (isUnitSystem(units)) found.units = units;

  const language = read("language");
  if (isOfferedLanguage(language)) found.language = language.toLowerCase();

  return found;
}

/** Are these two settings the same in every box? */
export function sameRegionSettings(a: RegionSettings, b: RegionSettings): boolean {
  return (
    a.country === b.country &&
    a.currency === b.currency &&
    a.units === b.units &&
    a.language === b.language
  );
}
