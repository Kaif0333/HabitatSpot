/**
 * Where a region choice is kept on the device, and how it is read back.
 *
 * Plain English: four small cookies already exist. The proxy writes them on a
 * first visit with its best guess — country, currency, units and which privacy
 * rules apply — and it deliberately writes them where our own scripts can read
 * them, because they hold a preference and nothing else: no name, no account,
 * no secret. That is what lets the sheet open with every box already filled
 * without the page having to ask the server first.
 *
 * This file adds the two the sheet needs on top of those four:
 *
 *  · `hs_language` — which language the site is written in for this person.
 *    English is the only one today; the cookie exists so that adding a second
 *    one later is a translation job rather than a rebuild.
 *  · `hs_region_chosen` — the date somebody set this by hand. Its whole
 *    purpose is to make "chosen" and "guessed" tell apart, so that a later
 *    guess can never quietly overwrite a real decision.
 *
 * They last a year, they are readable by our own scripts, and every one of
 * them is listed on the cookie page under "strictly necessary".
 */

import { REGION_COOKIES } from "@/lib/region";

import { readRegionSettings, type RegionSettings } from "./settings";

/** The cookie holding the language. */
export const REGION_LANGUAGE_COOKIE = "hs_language";

/**
 * The cookie that says "a person set this themselves". Its value is the day
 * they did it, in the ordinary year-month-day form, which makes a support
 * conversation about "when did this change?" answerable.
 */
export const REGION_CHOSEN_COOKIE = "hs_region_chosen";

/** One year, in seconds — the same life the proxy gives the other four. */
export const REGION_COOKIE_SECONDS = 60 * 60 * 24 * 365;

/** Every cookie name the sheet writes, in one list. */
export const REGION_SETTING_COOKIES: Readonly<Record<keyof RegionSettings, string>> =
  Object.freeze({
    country: REGION_COOKIES.country,
    currency: REGION_COOKIES.currency,
    units: REGION_COOKIES.units,
    language: REGION_LANGUAGE_COOKIE,
  });

/**
 * Pull one cookie out of a whole cookie header or `document.cookie`.
 *
 * Written by hand rather than with a library because it runs in the browser on
 * the first tap of the region control, and because the string it is handed is
 * text the browser wrote — a name that is not there is simply `undefined`,
 * never an exception.
 */
export function readCookie(jar: string, name: string): string | undefined {
  for (const part of jar.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    if (part.slice(0, separator).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(separator + 1).trim());
    } catch {
      // A cookie somebody edited by hand can be badly encoded. Treat it as
      // missing rather than letting it throw inside a render.
      return undefined;
    }
  }
  return undefined;
}

/**
 * Everything the sheet needs, read out of a cookie string.
 *
 * The four values go through `readRegionSettings`, so a cookie somebody edited
 * by hand is dropped rather than shown: a stray value can change what a page
 * looks like and nothing else.
 */
export function regionCookiesFrom(jar: string): {
  readonly saved: Partial<RegionSettings>;
  /** True when somebody set this by hand, rather than it being a guess. */
  readonly chosenByHand: boolean;
} {
  return {
    saved: readRegionSettings((name) => readCookie(jar, REGION_SETTING_COOKIES[name])),
    chosenByHand: readCookie(jar, REGION_CHOSEN_COOKIE) !== undefined,
  };
}

/** The cookie jar this browser can see, or an empty one on the server. */
export function browserCookieJar(): string {
  return typeof document === "undefined" ? "" : document.cookie;
}
