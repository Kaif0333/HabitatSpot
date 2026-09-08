/**
 * Where the visitor is, and what that means for money and measurements.
 *
 * Plain English: the hosting platform tells us which country a request came
 * from. From that one two-letter code this file works out three things:
 *
 *   · which currency to show prices in by default (INR, GBP, USD, EUR …);
 *   · whether to show areas in square feet and acres, or square metres and
 *     hectares;
 *   · which privacy rules apply — the European opt-in, the British opt-in, the
 *     American opt-out, or the short notice everywhere else.
 *
 * Two rules that never bend:
 *   1. This is only ever a *default*. The moment a visitor picks a country by
 *      hand it is written to a cookie and this guess never overwrites it.
 *   2. Nothing here decides what anybody is allowed to do. It changes what a
 *      page looks like, and nothing else. A forged country header can make the
 *      site show the wrong currency; it can never unlock anybody's data.
 *
 * There is no network call and no database call in this file. It is a lookup
 * table, so the proxy can use it on every single request without slowing it.
 */

/** The four privacy groups. The consent bar reads this, never the raw country. */
export const REGION_CLASSES = ["eu", "uk", "us", "other"] as const;
export type RegionClass = (typeof REGION_CLASSES)[number];

/** Square feet and acres, or square metres and hectares. */
export const UNIT_SYSTEMS = ["metric", "imperial"] as const;
export type UnitSystem = (typeof UNIT_SYSTEMS)[number];

/** Everything the rest of the site needs to know about a visitor's region. */
export type Region = {
  /** Two-letter country code, upper case, e.g. `IN`. */
  country: string;
  /** Three-letter currency code, upper case, e.g. `INR`. */
  currency: string;
  /** Which measurements to show. */
  units: UnitSystem;
  /** Which privacy rules apply. */
  regionClass: RegionClass;
};

/**
 * The names of the four cookies the proxy writes.
 *
 * They hold a preference and nothing else — no name, no account, no secret —
 * so they are readable by our own scripts and are listed in the privacy notice
 * under "strictly necessary" (product spec §7).
 */
export const REGION_COOKIES = {
  country: "hs_country",
  currency: "hs_currency",
  units: "hs_units",
  regionClass: "hs_region_class",
} as const;

/**
 * The names of the four headers the proxy adds to the *incoming* request.
 *
 * Why both cookies and headers: a cookie set on a response is only visible to
 * the browser on the *next* request. A page rendering the very first visit
 * would otherwise have to guess. These headers let that first page format
 * money correctly straight away.
 */
export const REGION_HEADERS = {
  country: "x-hs-country",
  currency: "x-hs-currency",
  units: "x-hs-units",
  regionClass: "x-hs-region-class",
} as const;

/**
 * What we assume when the platform tells us nothing at all — on a developer's
 * own machine, for instance. India is the pilot country (founder answers, #6).
 */
export const DEFAULT_REGION: Region = {
  country: "IN",
  currency: "INR",
  units: "imperial",
  regionClass: "other",
};

/**
 * The European group: the 27 member states, the three extra countries in the
 * European Economic Area, and Switzerland. All of them get the opt-in consent
 * bar (build plan §6.5).
 */
const EU_LIKE = new Set([
  // European Union
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR",
  "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK",
  "SI", "ES", "SE",
  // European Economic Area, plus Switzerland
  "IS", "LI", "NO", "CH",
]);

/** The United Kingdom and the Crown Dependencies, which follow the same rules. */
const UK_LIKE = new Set(["GB", "GG", "JE", "IM"]);

/** The United States and the territories that use the dollar and its rules. */
const US_LIKE = new Set(["US", "PR", "GU", "VI", "AS", "MP"]);

/**
 * The countries where property is advertised in square feet and acres
 * (product spec §6). Everywhere else gets square metres and hectares.
 */
const IMPERIAL_AREA = new Set([
  "IN", // India — the pilot country
  ...UK_LIKE,
  ...US_LIKE,
]);

/**
 * Country to currency. Deliberately a plain table rather than a library: it is
 * a few hundred bytes, it never needs a network call, and a wrong entry is one
 * line to fix. A country that is not listed falls back to US dollars, which is
 * the one currency every visitor can read.
 */
const CURRENCY_BY_COUNTRY: Record<string, string> = {
  // The eurozone, plus the microstates that use the euro
  AD: "EUR", AT: "EUR", BE: "EUR", HR: "EUR", CY: "EUR", EE: "EUR",
  FI: "EUR", FR: "EUR", DE: "EUR", GR: "EUR", IE: "EUR", IT: "EUR",
  LV: "EUR", LT: "EUR", LU: "EUR", MC: "EUR", ME: "EUR", MT: "EUR",
  NL: "EUR", PT: "EUR", SK: "EUR", SI: "EUR", SM: "EUR", ES: "EUR",
  VA: "EUR", XK: "EUR",
  // European Union members outside the eurozone
  BG: "BGN", CZ: "CZK", DK: "DKK", HU: "HUF", PL: "PLN", RO: "RON",
  SE: "SEK",
  // The rest of Europe
  AL: "ALL", BA: "BAM", BY: "BYN", CH: "CHF", GE: "GEL", IS: "ISK",
  LI: "CHF", MD: "MDL", MK: "MKD", NO: "NOK", RS: "RSD", RU: "RUB",
  TR: "TRY", UA: "UAH",
  // The United Kingdom and the Crown Dependencies
  GB: "GBP", GG: "GBP", IM: "GBP", JE: "GBP",
  // The United States and its territories
  US: "USD", AS: "USD", GU: "USD", MP: "USD", PR: "USD", VI: "USD",
  // South Asia — the launch neighbourhood
  IN: "INR", BD: "BDT", BT: "BTN", LK: "LKR", MV: "MVR", NP: "NPR",
  PK: "PKR", AF: "AFN",
  // The Gulf and the wider Middle East
  AE: "AED", BH: "BHD", IL: "ILS", IQ: "IQD", JO: "JOD", KW: "KWD",
  LB: "LBP", OM: "OMR", QA: "QAR", SA: "SAR", YE: "YER",
  // East and South-East Asia
  CN: "CNY", HK: "HKD", ID: "IDR", JP: "JPY", KH: "KHR", KR: "KRW",
  LA: "LAK", MM: "MMK", MO: "MOP", MY: "MYR", PH: "PHP", SG: "SGD",
  TH: "THB", TW: "TWD", VN: "VND",
  // Central Asia
  AM: "AMD", AZ: "AZN", KG: "KGS", KZ: "KZT", MN: "MNT", TJ: "TJS",
  UZ: "UZS",
  // Africa
  DZ: "DZD", EG: "EGP", ET: "ETB", GH: "GHS", KE: "KES", MA: "MAD",
  MU: "MUR", NG: "NGN", RW: "RWF", SN: "XOF", TN: "TND", TZ: "TZS",
  UG: "UGX", ZA: "ZAR", ZM: "ZMW", ZW: "USD",
  // The Americas
  AR: "ARS", BO: "BOB", BR: "BRL", CA: "CAD", CL: "CLP", CO: "COP",
  CR: "CRC", DO: "DOP", EC: "USD", GT: "GTQ", JM: "JMD", MX: "MXN",
  PA: "PAB", PE: "PEN", PY: "PYG", TT: "TTD", UY: "UYU", VE: "USD",
  // Oceania
  AU: "AUD", FJ: "FJD", NZ: "NZD", PG: "PGK",
};

/** The fallback currency for a country that is not in the table above. */
const FALLBACK_CURRENCY = "USD";

/**
 * Is this a plausible two-letter country code?
 *
 * `XX` and `T1` are what Cloudflare sends for "unknown" and "the Tor network",
 * so both are refused. A code that is real but that we have never heard of
 * still passes; it simply lands on the fallback currency.
 */
export function isCountryCode(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[A-Za-z]{2}$/.test(value) &&
    !["XX", "T1"].includes(value.toUpperCase())
  );
}

/** Is this one of our four privacy groups? Used to check a cookie we are handed. */
export function isRegionClass(value: unknown): value is RegionClass {
  return (
    typeof value === "string" &&
    (REGION_CLASSES as readonly string[]).includes(value)
  );
}

/** Is this one of the two measurement systems? Used to check a cookie. */
export function isUnitSystem(value: unknown): value is UnitSystem {
  return (
    typeof value === "string" &&
    (UNIT_SYSTEMS as readonly string[]).includes(value)
  );
}

/**
 * Is this a plausible currency code?
 *
 * Three letters, and that is all we check. The cookie only ever chooses a
 * format, so a nonsense-but-well-formed value can do no harm; anything with a
 * different shape is thrown away so it can never end up in a page.
 */
export function isCurrencyCode(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z]{3}$/.test(value);
}

/** Which privacy rules apply to this country. */
export function regionClassFor(country: string): RegionClass {
  const code = country.toUpperCase();
  if (EU_LIKE.has(code)) return "eu";
  if (UK_LIKE.has(code)) return "uk";
  if (US_LIKE.has(code)) return "us";
  return "other";
}

/** The default currency for this country. */
export function currencyFor(country: string): string {
  return CURRENCY_BY_COUNTRY[country.toUpperCase()] ?? FALLBACK_CURRENCY;
}

/** Square feet and acres, or square metres and hectares, for this country. */
export function unitsFor(country: string): UnitSystem {
  return IMPERIAL_AREA.has(country.toUpperCase()) ? "imperial" : "metric";
}

/**
 * The whole answer for one country code.
 *
 * Hand it anything at all — `null`, an empty string, a stray query value — and
 * it returns the default region rather than throwing. The proxy runs on every
 * request, so a surprise input must never be able to break a page.
 */
export function regionFor(country: string | null | undefined): Region {
  if (!isCountryCode(country)) return DEFAULT_REGION;
  const code = country.toUpperCase();
  return {
    country: code,
    currency: currencyFor(code),
    units: unitsFor(code),
    regionClass: regionClassFor(code),
  };
}

/**
 * The headers hosting platforms use to tell us the visitor's country, in the
 * order we trust them. Only the platform in front of us can set these — they
 * are overwritten on the way in, so a browser cannot fake one.
 */
const COUNTRY_HEADERS = [
  "x-vercel-ip-country", // our own hosting platform
  "cf-ipcountry", // the network in front of it
  "x-appengine-country",
  "x-geo-country",
  "x-country-code",
] as const;

/** The country the platform attached to this request, or `null` if it did not. */
export function countryFromHeaders(headers: Headers): string | null {
  for (const name of COUNTRY_HEADERS) {
    const value = headers.get(name);
    if (isCountryCode(value)) return value.toUpperCase();
  }
  return null;
}

/**
 * What a visitor has already chosen by hand, read back from their cookies.
 *
 * Every field is checked before it is trusted, and a value that fails its check
 * is treated as "not chosen" rather than passed on. A cookie is text a browser
 * hands us; it is never taken at face value.
 */
export function regionFromCookies(read: (name: string) => string | undefined): Partial<Region> {
  const chosen: Partial<Region> = {};

  const country = read(REGION_COOKIES.country);
  if (isCountryCode(country)) chosen.country = country.toUpperCase();

  const currency = read(REGION_COOKIES.currency);
  if (isCurrencyCode(currency)) chosen.currency = currency.toUpperCase();

  const units = read(REGION_COOKIES.units);
  if (isUnitSystem(units)) chosen.units = units;

  const regionClass = read(REGION_COOKIES.regionClass);
  if (isRegionClass(regionClass)) chosen.regionClass = regionClass;

  return chosen;
}

/**
 * The region for this request: what the visitor chose, filled in from the
 * country the platform detected, filled in from the default.
 *
 * The order is the whole point — a hand-picked value always wins.
 */
export function resolveRegion(
  detectedCountry: string | null,
  chosen: Partial<Region>,
): Region {
  const guess = regionFor(detectedCountry);
  return {
    country: chosen.country ?? guess.country,
    currency: chosen.currency ?? guess.currency,
    units: chosen.units ?? guess.units,
    regionClass: chosen.regionClass ?? guess.regionClass,
  };
}
