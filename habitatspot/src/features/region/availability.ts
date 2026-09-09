/**
 * Switching a country off, honestly.
 *
 * Plain English: HabitatSpot is open worldwide with Hyderabad as the pilot
 * city, and there will be days when a country has to be closed for a while —
 * a rule we cannot meet yet, a payment method we do not have, a place we
 * cannot moderate properly. When that happens the visitor deserves one short,
 * honest sentence, not a marketplace that looks broken.
 *
 * Two rules this file exists to keep:
 *
 *  1. **It is a setting, not a deployment.** The list of closed countries
 *     lives in the `admin_config` table under one name, so closing or opening
 *     a country is a form an administrator fills in. Nothing is rebuilt and
 *     nobody waits for a release.
 *  2. **Closed means "not yet", not "go away".** The person can still read
 *     everything, still change their country, and still see when we expect to
 *     be there. Nothing is hidden and no door is slammed.
 *
 * The reading side lives next door in `availability.server.ts`, because it
 * needs the database. Everything here is plain data handling, so the rules can
 * be tested without one.
 */

import { isCountryCode } from "@/lib/region";

import { countryName } from "./settings";

/**
 * The one name this setting is stored under.
 *
 * The value is a list of two-letter country codes, e.g. `["PK", "RU"]`. An
 * empty list, or no row at all, means every country is open — which is the
 * state the site ships in.
 */
export const REGION_PAUSED_CONFIG_KEY = "region.paused_countries";

/**
 * Turn whatever is in the settings row into a clean list of country codes.
 *
 * The row is typed as free-form data in the database, so it is treated here
 * exactly like something a stranger sent: anything that is not a plausible
 * country code is dropped, and a shape we did not expect gives an empty list
 * rather than an exception. The safe answer is always "everywhere is open",
 * because a bug that closes a country by accident is far worse than a bug that
 * fails to close one.
 */
export function parsePausedCountries(value: unknown): readonly string[] {
  if (!Array.isArray(value)) return [];
  const codes: string[] = [];
  for (const entry of value) {
    if (!isCountryCode(entry)) continue;
    const code = entry.toUpperCase();
    if (!codes.includes(code)) codes.push(code);
  }
  return codes;
}

/** Is this country closed at the moment? */
export function isCountryPaused(paused: readonly string[], country: string): boolean {
  if (!isCountryCode(country)) return false;
  return paused.includes(country.toUpperCase());
}

/**
 * The notice itself: one heading and one sentence, with the country named.
 *
 * It says what is true — there is nothing to show here yet — what we are not
 * doing — taking money, pretending otherwise — and what the person can do
 * next, which is look somewhere else or leave the country set and come back.
 */
export function pausedNotice(country: string): {
  readonly title: string;
  readonly body: string;
} {
  const name = countryName(country);
  return {
    title: `HabitatSpot is not open in ${name} yet`,
    body:
      `We have switched ${name} off for now, so there is nothing here to show you and nothing ` +
      `you could pay for. Everything else on the site is still readable, and you can set a ` +
      `different country if you are looking somewhere else. When ${name} opens, this notice ` +
      `goes and the marketplace appears — there is nothing you need to do.`,
  };
}
