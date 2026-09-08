/**
 * Who is reading, and how their part of the world writes things down.
 *
 * Plain English: `region.ts` next door answers "which country is this visitor
 * in, and therefore which currency and which measurements?". This file answers
 * the next question — "so how do we actually write a number, a date and a time
 * for them?" — and it holds the two facts the rest of the site keeps needing:
 *
 *   · the reader's own time zone, so a countdown never lies;
 *   · Indian time, because the company is Indian and every Spotlight cycle
 *     boundary is named in Indian time as well as the reader's (spec §6).
 *
 * English is the only language at launch, so there is no message file and no
 * language in the web address (build plan, Part 3, decision 1). What changes
 * per country is the *formatting*: `en-IN` groups a number as 1,23,456 while
 * `en-GB` groups it as 123,456. That is why a formatting tag is built from the
 * country rather than fixed.
 *
 * Nothing here reads the clock or the network. Every function that depends on
 * "now" is handed the moment to use, so a cached page and a test both get the
 * same answer.
 */

import {
  DEFAULT_REGION,
  isCountryCode,
  type Region,
  type UnitSystem,
} from "@/lib/region";

/** Indian time. Named once, because several files need exactly this string. */
export const IST_TIME_ZONE = "Asia/Kolkata";

/** English, everywhere, at launch. */
export const DEFAULT_LANGUAGE = "en";

/** What we format with when we know nothing at all: Indian English. */
export const DEFAULT_LOCALE = "en-IN";

/**
 * One minute in the units the language's own date maths uses.
 *
 * This is calendar arithmetic, not a motion timing. Motion timings are design
 * tokens and live only in `globals.css`.
 */
export const MILLISECONDS_PER_MINUTE = 60_000;

/** Which way the writing runs. Latin scripts run left to right. */
export type TextDirection = "ltr" | "rtl";

/** Everything a page needs in order to write a number, a date or a price. */
export type LocaleSettings = {
  /** The formatting tag handed to the browser's own formatters, e.g. `en-IN`. */
  locale: string;
  /** The language part on its own, e.g. `en`. */
  language: string;
  /** Two-letter country code, upper case, e.g. `IN`. */
  country: string;
  /** Three-letter currency code, upper case, e.g. `INR`. */
  currency: string;
  /** Square feet and acres, or square metres and hectares. */
  units: UnitSystem;
  /** The reader's own time zone, e.g. `Europe/London`. */
  timeZone: string;
  /** Which way the writing runs, so layouts can be direction-neutral. */
  direction: TextDirection;
};

/**
 * The languages that are written right to left.
 *
 * None of them ship today. The list exists so that spacing, alignment and this
 * one function are already asking the right question, and adding a language
 * later is a translation job rather than a rebuild (spec §6).
 */
const RTL_LANGUAGES = new Set([
  "ar", // Arabic
  "arc", // Aramaic
  "ckb", // Sorani Kurdish
  "dv", // Divehi
  "fa", // Persian
  "he", // Hebrew
  "ks", // Kashmiri
  "ps", // Pashto
  "sd", // Sindhi
  "ug", // Uyghur
  "ur", // Urdu
  "yi", // Yiddish
]);

/**
 * Is this a plausible language code? Two or three letters, and that is all we
 * check — the tag only ever chooses a format.
 */
export function isLanguageCode(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z]{2,3}$/.test(value);
}

/**
 * The formatting tag for a country: `en` plus the country, e.g. `en-IN`.
 *
 * A country we have never heard of still gets a well-formed tag; the browser's
 * formatters fall back on their own and nothing breaks.
 */
export function localeFor(
  country: string | null | undefined,
  language: string = DEFAULT_LANGUAGE,
): string {
  const lang = isLanguageCode(language)
    ? language.toLowerCase()
    : DEFAULT_LANGUAGE;
  if (!isCountryCode(country)) return `${lang}-${DEFAULT_REGION.country}`;
  return `${lang}-${country.toUpperCase()}`;
}

/** The language part of a formatting tag, lower case. */
export function languageOf(locale: string): string {
  const first = locale.split("-")[0]?.toLowerCase() ?? "";
  return isLanguageCode(first) ? first : DEFAULT_LANGUAGE;
}

/** Which way the writing runs for this formatting tag. */
export function directionFor(locale: string): TextDirection {
  return RTL_LANGUAGES.has(languageOf(locale)) ? "rtl" : "ltr";
}

/**
 * Is this a time zone the browser actually knows?
 *
 * A time zone reaches us from a script in the visitor's browser, so as far as
 * we are concerned it is text a stranger typed. Asking the formatter is the
 * only honest check: an unknown name makes it throw.
 */
export function isValidTimeZone(value: unknown): value is string {
  if (typeof value !== "string" || value.length === 0) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/**
 * The time zone to write times in: the reader's own if we know it, Indian time
 * if we do not. Indian time is the fallback on purpose — the company is Indian,
 * so a time with nothing better behind it is at least honestly labelled.
 */
export function resolveTimeZone(hint: string | null | undefined): string {
  return isValidTimeZone(hint) ? hint : IST_TIME_ZONE;
}

/** How far a time zone was from UTC, in minutes, at one particular moment. */
export function offsetMinutesAt(timeZone: string, at: Date): number {
  const zone = resolveTimeZone(timeZone);
  // Read the wall-clock reading in that zone, then ask how far it is from UTC.
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(at);

  const read = (type: Intl.DateTimeFormatPartTypes): number =>
    Number(parts.find((part) => part.type === type)?.value ?? "0");

  const asUtc = Date.UTC(
    read("year"),
    read("month") - 1,
    read("day"),
    // Midnight reads as 24 in some builds; both mean the same clock reading.
    read("hour") % 24,
    read("minute"),
    read("second"),
  );
  return Math.round((asUtc - at.getTime()) / MILLISECONDS_PER_MINUTE);
}

/**
 * Are these two zones showing the same clock reading at this moment?
 *
 * It decides whether a Spotlight cycle needs a second line at all: a reader in
 * Kolkata should never be told the same time twice.
 */
export function isSameTimeZone(a: string, b: string, at: Date): boolean {
  if (resolveTimeZone(a) === resolveTimeZone(b)) return true;
  return offsetMinutesAt(a, at) === offsetMinutesAt(b, at);
}

/**
 * The digit blocks we fold back to plain 0-9.
 *
 * Each entry is the code point of that script's zero; its nine other digits
 * follow it in order. A soft keyboard in Persian, Hindi or Thai sends these,
 * and the language's own number reader throws on them — so every number a
 * person types is folded here first (see `parseMoney`, `toE164`).
 */
const DIGIT_BLOCK_STARTS = [
  0x0660, // Arabic-Indic
  0x06f0, // Extended Arabic-Indic (Persian)
  0x0966, // Devanagari
  0x09e6, // Bengali
  0x0a66, // Gurmukhi
  0x0ae6, // Gujarati
  0x0b66, // Odia
  0x0be6, // Tamil
  0x0c66, // Telugu
  0x0ce6, // Kannada
  0x0d66, // Malayalam
  0x0e50, // Thai
  0x0ed0, // Lao
  0x1040, // Myanmar
  0x17e0, // Khmer
  0xff10, // Full-width
];

/** Separators that mean "decimal point" in some scripts. */
const DECIMAL_SEPARATORS = new Set([
  0x066b, // Arabic decimal separator
]);

/** Separators that only group digits, and so are simply dropped. */
const GROUPING_SEPARATORS = new Set([
  0x066c, // Arabic thousands separator
  0x00a0, // no-break space
  0x2009, // thin space
  0x202f, // narrow no-break space
  0x2019, // the Swiss grouping apostrophe
]);

/**
 * Fold anything a keyboard might send into plain digits and separators.
 *
 * `١٢٣` becomes `123`; `1٫5` becomes `1.5` — one and a half, not fifteen, which
 * is a real and expensive mistake; a narrow space between thousands is dropped;
 * and a typographic minus becomes an ordinary one. Nothing else is touched, so
 * the caller still decides what is and is not a valid number.
 */
export function normaliseDigits(input: string): string {
  let out = "";
  for (const character of input) {
    const code = character.codePointAt(0) ?? 0;

    if (DECIMAL_SEPARATORS.has(code)) {
      out += ".";
      continue;
    }
    if (GROUPING_SEPARATORS.has(code)) continue;
    if (code === 0x2212 || code === 0x2013) {
      // A typographic minus or an en dash where a hyphen was meant.
      out += "-";
      continue;
    }

    let folded: string | null = null;
    for (const start of DIGIT_BLOCK_STARTS) {
      if (code >= start && code <= start + 9) {
        folded = String.fromCharCode(0x30 + (code - start));
        break;
      }
    }
    out += folded ?? character;
  }
  return out;
}

/**
 * Everything a page needs to format for this reader, in one object.
 *
 * The region comes from the proxy (guessed, or whatever the visitor chose by
 * hand); the time zone comes from the browser and is checked before it is
 * trusted. Neither can decide what anybody is allowed to do — this changes what
 * a page looks like, and nothing else.
 */
export function resolveLocaleSettings(
  region: Region = DEFAULT_REGION,
  timeZoneHint?: string | null,
  language: string = DEFAULT_LANGUAGE,
): LocaleSettings {
  const locale = localeFor(region.country, language);
  return {
    locale,
    language: languageOf(locale),
    country: region.country,
    currency: region.currency,
    units: region.units,
    timeZone: resolveTimeZone(timeZoneHint),
    direction: directionFor(locale),
  };
}
