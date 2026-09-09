/**
 * What this one visitor's region is, worked out on the server.
 *
 * Plain English: three different screens need exactly the same three answers —
 * what belongs in the four boxes, whether those values are still only a guess,
 * and whether the country they land in happens to be switched off at the
 * moment. The deep-link page at `/region` needs them; anywhere the "not open
 * here yet" notice is shown needs them; a later account settings screen will
 * need them too. Working them out in three places is how three screens end up
 * disagreeing with each other, so they are worked out once, here.
 *
 * Two things worth knowing before you use it:
 *
 *  · **It reads cookies and headers, so it is dynamic.** Whatever renders it
 *    must sit inside a `<Suspense>` boundary with a shape of its own height,
 *    or the page can no longer be prepared ahead of time at all.
 *  · **It never throws.** A database that is unreachable, a row that is not
 *    there and a cookie somebody edited by hand all end at the same place: the
 *    honest defaults, and "everywhere is open".
 */

import { cookies, headers } from "next/headers";

import { REGION_HEADERS } from "@/lib/region";

import { isCountryPaused, pausedNotice } from "./availability";
import { readPausedCountries } from "./availability.server";
import { REGION_CHOSEN_COOKIE, REGION_SETTING_COOKIES } from "./cookies";
import { readRegionSettings, resolveRegionSettings, type RegionSettings } from "./settings";

/** Everything a screen needs to know about where this visitor is. */
export type VisitorRegion = {
  /** What belongs in the four boxes. */
  readonly settings: RegionSettings;
  /** True while these are still our guess rather than somebody's choice. */
  readonly guessed: boolean;
  /** The notice, when this visitor's country is switched off. Otherwise null. */
  readonly paused: { readonly title: string; readonly body: string } | null;
};

/**
 * Work out this visitor's region.
 *
 * The order is the one written at the top of `settings.ts`: what they chose,
 * then what was last saved on this device, then what the hosting platform
 * guessed, then India, rupees and square feet.
 */
export async function readVisitorRegion(): Promise<VisitorRegion> {
  const [jar, headerList] = await Promise.all([cookies(), headers()]);

  const settings = resolveRegionSettings({
    saved: readRegionSettings((name) => jar.get(REGION_SETTING_COOKIES[name])?.value),
    detectedCountry: headerList.get(REGION_HEADERS.country),
  });

  const paused = await readPausedCountries();

  return {
    settings,
    guessed: jar.get(REGION_CHOSEN_COOKIE) === undefined,
    paused: isCountryPaused(paused, settings.country) ? pausedNotice(settings.country) : null,
  };
}

/**
 * Just the notice, for anywhere that only wants to say "we are not open here
 * yet" and does not care about the other two answers.
 *
 * This is the one line a shell or a mode home page needs in order to tell a
 * visitor the truth instead of showing them an empty marketplace.
 */
export async function pausedNoticeForVisitor(): Promise<VisitorRegion["paused"]> {
  return (await readVisitorRegion()).paused;
}
