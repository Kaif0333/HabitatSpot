/**
 * Phone numbers — stored in full international form, and never judged by one
 * country's rules.
 *
 * Plain English: every number the site keeps looks like `+919876543210` — a
 * plus, the country's calling code, then the number, with no spaces, brackets
 * or dashes. That form is called E.164, and it is the only form anything is
 * stored in (spec §6).
 *
 * Why it matters here more than in most products: HabitatSpot hides contact
 * details behind chat, and the redactor has to recognise a number wherever it
 * appears. One stored shape means one thing to recognise, one thing to compare
 * and one thing to dial.
 *
 * The rule that goes with it: a number is **never** checked against a single
 * country's pattern. "Ten digits starting with 6-9" is the Indian rule, and
 * quietly building it in is how a genuine German landline gets refused. The
 * only length check here is E.164's own — at most fifteen digits — and it is
 * the same check for everybody.
 */

import { normaliseDigits } from "@/lib/locale";
import { isCountryCode } from "@/lib/region";

/**
 * A stored number: a plus, then 7 to 15 digits, the first of which is never a
 * zero. This is the whole of our validity rule, for every country alike.
 */
export const E164_PATTERN = /^\+[1-9]\d{6,14}$/;

/** The most digits E.164 allows after the plus. */
export const E164_MAX_DIGITS = 15;

/** The fewest digits we will accept. Short codes are not phone numbers to us. */
export const E164_MIN_DIGITS = 7;

/** Is this already a stored-form number? */
export function isE164(value: unknown): value is string {
  return typeof value === "string" && E164_PATTERN.test(value);
}

/**
 * Country to calling code. A plain table, like the currency one next door: a
 * few hundred bytes, no network call, and a wrong entry is one line to fix.
 */
const CALLING_CODES: Readonly<Record<string, string>> = {
  // South Asia — the launch neighbourhood
  IN: "91", PK: "92", BD: "880", LK: "94", NP: "977", BT: "975", MV: "960",
  AF: "93",
  // Europe
  AD: "376", AL: "355", AT: "43", BA: "387", BE: "32", BG: "359", BY: "375",
  CH: "41", CY: "357", CZ: "420", DE: "49", DK: "45", EE: "372", ES: "34",
  FI: "358", FR: "33", GE: "995", GR: "30", HR: "385", HU: "36", IE: "353",
  IS: "354", IT: "39", LI: "423", LT: "370", LU: "352", LV: "371", MC: "377",
  MD: "373", ME: "382", MK: "389", MT: "356", NL: "31", NO: "47", PL: "48",
  PT: "351", RO: "40", RS: "381", RU: "7", SE: "46", SI: "386", SK: "421",
  SM: "378", TR: "90", UA: "380", VA: "39", XK: "383",
  // Britain, the Crown Dependencies and Ireland's neighbours
  GB: "44", GG: "44", IM: "44", JE: "44",
  // North America (all on the same calling code)
  US: "1", CA: "1", PR: "1", VI: "1", GU: "1", AS: "1", MP: "1", JM: "1",
  DO: "1", TT: "1",
  // Latin America
  AR: "54", BO: "591", BR: "55", CL: "56", CO: "57", CR: "506", EC: "593",
  GT: "502", MX: "52", PA: "507", PE: "51", PY: "595", UY: "598", VE: "58",
  // The Gulf and the wider Middle East
  AE: "971", BH: "973", IL: "972", IQ: "964", JO: "962", KW: "965",
  LB: "961", OM: "968", QA: "974", SA: "966", YE: "967",
  // East and South-East Asia
  CN: "86", HK: "852", ID: "62", JP: "81", KH: "855", KR: "82", LA: "856",
  MM: "95", MO: "853", MY: "60", PH: "63", SG: "65", TH: "66", TW: "886",
  VN: "84",
  // Central Asia
  AM: "374", AZ: "994", KG: "996", KZ: "7", MN: "976", TJ: "992", UZ: "998",
  // Africa
  DZ: "213", EG: "20", ET: "251", GH: "233", KE: "254", MA: "212",
  MU: "230", NG: "234", RW: "250", SN: "221", TN: "216", TZ: "255",
  UG: "256", ZA: "27", ZM: "260", ZW: "263",
  // Oceania
  AU: "61", FJ: "679", NZ: "64", PG: "675",
};

/**
 * The countries where a leading zero is part of the number rather than a
 * dialling prefix. Italy keeps it; almost nowhere else does.
 */
const KEEPS_LEADING_ZERO = new Set(["IT"]);

/** The calling code for a country, without the plus, or `null`. */
export function callingCodeFor(country: string): string | null {
  if (!isCountryCode(country)) return null;
  return CALLING_CODES[country.toUpperCase()] ?? null;
}

/** Every calling code we know, longest first, for matching a stored number. */
const CALLING_CODES_BY_LENGTH = Array.from(
  new Set(Object.values(CALLING_CODES)),
).sort((a, b) => b.length - a.length);

/** Which calling code a stored number starts with, if we recognise one. */
export function callingCodeFromE164(value: string): string | null {
  if (!isE164(value)) return null;
  const digits = value.slice(1);
  return (
    CALLING_CODES_BY_LENGTH.find((code) => digits.startsWith(code)) ?? null
  );
}

/** Why a typed-in number could not be stored. */
export type PhoneParseFailure =
  | "empty"
  | "not-a-number"
  | "too-short"
  | "too-long"
  | "unknown-country";

/** Either the stored form, or a plain reason it could not be read. */
export type PhoneParseResult =
  | { readonly ok: true; readonly value: string }
  | { readonly ok: false; readonly reason: PhoneParseFailure };

/**
 * Turn what somebody typed into the one stored form.
 *
 * It copes with the ways real people write a number: `+91 98765 43210`,
 * `0091-98765-43210`, `(020) 7946 0958`, digits from a Devanagari or Persian
 * keyboard. What it will not do is decide that a number is wrong because it
 * does not look Indian.
 *
 * A number with no country in it needs `defaultCountry` — normally the country
 * the person picked on their own address or in the region sheet. Without one we
 * refuse rather than assume India.
 */
export function toE164(
  input: string,
  options: { defaultCountry?: string | null } = {},
): PhoneParseResult {
  const folded = normaliseDigits(input).trim();
  if (folded.length === 0) return { ok: false, reason: "empty" };

  // Everything a person might type between the digits, and nothing else: a
  // letter anywhere means this was not a phone number.
  const stripped = folded.replace(/[\s().\-/]/g, "");
  if (!/^(\+|00)?\d+$/.test(stripped)) {
    return { ok: false, reason: "not-a-number" };
  }

  let digits: string;
  if (stripped.startsWith("+")) {
    digits = stripped.slice(1);
  } else if (stripped.startsWith("00")) {
    // The old international prefix, still printed on plenty of signage.
    digits = stripped.slice(2);
  } else {
    const country = options.defaultCountry ?? "";
    const code = callingCodeFor(country);
    if (code === null) return { ok: false, reason: "unknown-country" };

    const national =
      !KEEPS_LEADING_ZERO.has(country.toUpperCase()) && stripped.startsWith("0")
        ? stripped.replace(/^0+/, "")
        : stripped;
    digits = `${code}${national}`;
  }

  if (digits.length === 0 || digits.startsWith("0")) {
    return { ok: false, reason: "not-a-number" };
  }
  if (digits.length < E164_MIN_DIGITS) return { ok: false, reason: "too-short" };
  if (digits.length > E164_MAX_DIGITS) return { ok: false, reason: "too-long" };

  return { ok: true, value: `+${digits}` };
}

/**
 * Group the digits of a number so a person can read it back.
 *
 * Cosmetic only, and deliberately simple: it never claims to know each
 * country's own printing convention, so it can never make a number look wrong
 * by getting one of them wrong. The stored value is untouched.
 */
function groupNationalDigits(digits: string): string {
  const n = digits.length;
  if (n <= 4) return digits;
  if (n === 7) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
  if (n % 2 === 0) {
    const half = n / 2;
    return `${digits.slice(0, half)} ${digits.slice(half)}`;
  }
  const head = digits.slice(0, 3);
  return `${head} ${groupNationalDigits(digits.slice(3))}`;
}

/**
 * A stored number, written out to be read: `+91 98765 43210`.
 *
 * Phone numbers always read left to right, whichever way the page runs, so a
 * page in a right-to-left language shows this inside an element marked as
 * left-to-right. The control characters that do that job are never added here,
 * because they must never end up back in storage or in a search.
 */
export function formatPhoneForDisplay(value: string): string {
  if (!isE164(value)) return value;
  const code = callingCodeFromE164(value);
  if (code === null) return value;

  const national = value.slice(1 + code.length);
  if (national.length === 0) return `+${code}`;

  // North America is the one convention worth honouring: everyone writes it
  // as three, three and four.
  const grouped =
    code === "1" && national.length === 10
      ? `${national.slice(0, 3)} ${national.slice(3, 6)} ${national.slice(6)}`
      : groupNationalDigits(national);

  return `+${code} ${grouped}`;
}
