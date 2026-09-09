/**
 * The region module, in one door.
 *
 * Plain English: everything to do with "which country, which currency, which
 * measurements, which language" lives in this folder, and the rest of the site
 * asks for it here. Two kinds of file are deliberately NOT re-exported:
 *
 *  · `availability.server.ts`, `visitor.server.ts` and the ready-made
 *    `PausedBanner.server.tsx`, which read the database, the cookies and the
 *    request headers, so a browser file can never pull one of them in by
 *    accident. A server page imports those by their own name;
 *  · `save.ts` and `account.ts`, for the same reason;
 *  · `actions.ts`, which is the form action itself — a form imports it
 *    directly, so that the "this is a server action" mark is never one hop
 *    away from where it is used.
 */

export {
  COUNTRY_OPTIONS,
  CURRENCY_OPTIONS,
  DEFAULT_REGION_SETTINGS,
  LANGUAGE_OPTIONS,
  UNIT_OPTIONS,
  countryName,
  currencyName,
  defaultsForCountry,
  isOfferedCountry,
  isOfferedCurrency,
  isOfferedLanguage,
  readRegionSettings,
  resolveRegionSettings,
  sameRegionSettings,
  unitsLabel,
  type RegionHints,
  type RegionOption,
  type RegionSettings,
} from "./settings";

export {
  REGION_CHOSEN_COOKIE,
  REGION_COOKIE_SECONDS,
  REGION_LANGUAGE_COOKIE,
  REGION_SETTING_COOKIES,
  browserCookieJar,
  readCookie,
  regionCookiesFrom,
} from "./cookies";

export {
  REGION_PAUSED_CONFIG_KEY,
  isCountryPaused,
  parsePausedCountries,
  pausedNotice,
} from "./availability";

export { idleRegionState, type RegionFormState } from "./formState";

export { PausedNotice } from "./PausedNotice";
export { RegionForm } from "./RegionForm";
export { RegionSheet } from "./RegionSheet";
