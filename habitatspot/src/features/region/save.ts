/**
 * Saving a region choice — the whole of it, in one place.
 *
 * Plain English: somebody presses Save on the region sheet and four things
 * have to happen, in this order:
 *
 *   1. the rate limiter is asked whether this device is allowed to save again;
 *   2. the four values are checked against the lists the site actually offers;
 *   3. they are written to this device as cookies, plus one extra cookie that
 *      says "a person chose this", which is what stops any later guess from
 *      overwriting it;
 *   4. the account copy is attempted — a stub today, and an honest one.
 *
 * Two things it deliberately does NOT do:
 *
 *  · **It never touches the privacy-rules cookie.** Which consent rules apply
 *    is a fact about where somebody actually is, not about which country they
 *    are shopping in. If choosing "India" here also chose "the short notice
 *    everywhere else", a visitor in Germany could opt themselves out of
 *    European law with a dropdown. The proxy owns that cookie and keeps it.
 *  · **It never decides what anybody is allowed to do.** These four settings
 *    change what a page looks like, and nothing else.
 */

import { cookies, headers } from "next/headers";
import { z } from "zod";

import { isUnitSystem, type UnitSystem } from "@/lib/region";
import { getSession } from "@/server/auth/session";
import { withLimit, type ServerAction } from "@/server/rules/limits";

import { saveRegionToAccount } from "./account";
import { isCountryPaused, pausedNotice } from "./availability";
import { readPausedCountries } from "./availability.server";
import {
  REGION_CHOSEN_COOKIE,
  REGION_COOKIE_SECONDS,
  REGION_SETTING_COOKIES,
} from "./cookies";
import {
  isOfferedCountry,
  isOfferedCurrency,
  isOfferedLanguage,
  type RegionSettings,
} from "./settings";

/** The header the proxy attaches: a one-way key made from the address. */
const CLIENT_KEY_HEADER = "x-hs-client-key";

/**
 * What a caller may send.
 *
 * Each of the four is checked against the list the sheet actually offers, not
 * merely against its shape — so "ZZ" and "BTC" are refused here rather than
 * turning into a page that cannot format a price.
 */
const settingsSchema = z.object({
  country: z.string().refine(isOfferedCountry, "Choose one of the countries listed."),
  currency: z.string().refine(isOfferedCurrency, "Choose one of the currencies listed."),
  units: z.string().refine(isUnitSystem, "Choose square feet or square metres."),
  language: z.string().refine(isOfferedLanguage, "English is the only language today."),
});

/** What the screen gets back. A refusal is a value, never an exception. */
export type SaveRegionOutcome =
  | {
      readonly ok: true;
      /** Exactly what was saved, so the screen can show it back. */
      readonly settings: RegionSettings;
      /** True when there is somebody signed in. */
      readonly signedIn: boolean;
      /** True once the account copy is real and it worked. */
      readonly savedToAccount: boolean;
      /** Set when the country they chose is switched off at the moment. */
      readonly paused: { readonly title: string; readonly body: string } | null;
    }
  | {
      readonly ok: false;
      readonly reason: "not-understood" | "could-not-save";
    };

/** The day, written the ordinary way, for the "a person chose this" cookie. */
function today(now: Date): string {
  return now.toISOString().slice(0, "0000-00-00".length);
}

/**
 * Save the four settings.
 *
 * `withLimit` is what makes this a server action at all: a plain function does
 * not fit the type, so an endpoint without a rate limit does not compile. The
 * bucket is the site's ordinary one — sixty a minute per address — because
 * nothing here is expensive; the limit is only there so a script cannot sit
 * and hammer it.
 */
export const saveRegionSettings: ServerAction<unknown, SaveRegionOutcome> = withLimit(
  "api_route",
  async () => {
    const [headerList, session] = await Promise.all([headers(), getSession()]);
    return {
      accountId: session?.userId ?? null,
      addressKey: headerList.get(CLIENT_KEY_HEADER),
    };
  },
  async (input) => {
    const parsed = settingsSchema.safeParse(input);
    if (!parsed.success) return { ok: false, reason: "not-understood" };

    const settings: RegionSettings = {
      country: parsed.data.country.toUpperCase(),
      currency: parsed.data.currency.toUpperCase(),
      units: parsed.data.units as UnitSystem,
      language: parsed.data.language.toLowerCase(),
    };

    const session = await getSession();

    try {
      const jar = await cookies();
      const shared = {
        // Our own scripts read these, which is what lets the sheet open with
        // every box already filled without asking the server first. They hold
        // a preference and nothing else.
        httpOnly: false,
        sameSite: "lax" as const,
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: REGION_COOKIE_SECONDS,
      };

      jar.set({ name: REGION_SETTING_COOKIES.country, value: settings.country, ...shared });
      jar.set({ name: REGION_SETTING_COOKIES.currency, value: settings.currency, ...shared });
      jar.set({ name: REGION_SETTING_COOKIES.units, value: settings.units, ...shared });
      jar.set({ name: REGION_SETTING_COOKIES.language, value: settings.language, ...shared });
      // The mark that says a person chose this. From here on, the proxy's
      // guess is a fallback for somebody else, never an overwrite for them.
      jar.set({ name: REGION_CHOSEN_COOKIE, value: today(new Date()), ...shared });
    } catch {
      return { ok: false, reason: "could-not-save" };
    }

    const account = await saveRegionToAccount(session?.userId ?? null, settings);

    const paused = await readPausedCountries();

    return {
      ok: true,
      settings,
      signedIn: Boolean(session),
      savedToAccount: account.ok,
      paused: isCountryPaused(paused, settings.country) ? pausedNotice(settings.country) : null,
    };
  },
);
