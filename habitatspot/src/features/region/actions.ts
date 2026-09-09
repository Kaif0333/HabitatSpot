"use server";

/**
 * The form action behind the region sheet.
 *
 * Plain English: this is what the Save button calls. It is written as an
 * ordinary form action, which means it works with scripting switched off as
 * well as with it on — the browser posts the form, the server saves, and the
 * same screen comes back with the answer on it. Nobody is left staring at a
 * button that does nothing because a script did not load.
 *
 * All it does itself is unpack the form and put the answer into words. The
 * saving, the rate limit and the checking all live in `save.ts`.
 */

import { isRateLimited } from "@/server/rules/limits";

import { REGION_ACCOUNT_PENDING, REGION_PROBLEMS, REGION_SAVED } from "./copy";
import type { RegionFormState } from "./formState";
import { saveRegionSettings } from "./save";
import { readRegionSettings, resolveRegionSettings, type RegionSettings } from "./settings";

/** One value out of the form, as plain text. */
function field(form: FormData, name: keyof RegionSettings): string {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}

/**
 * Save what is on the form.
 *
 * Whatever happens, the four values that were on screen come back on screen:
 * a refusal never empties the boxes, so pressing Save again is the whole
 * recovery.
 */
export async function submitRegionSettings(
  previous: RegionFormState,
  form: FormData,
): Promise<RegionFormState> {
  const sent = readRegionSettings((name) => field(form, name));
  // What was typed, filled in from what was already on screen, so a screen
  // never comes back emptier than it went out.
  const onScreen = resolveRegionSettings({ saved: { ...previous.settings, ...sent } });

  const outcome = await saveRegionSettings({
    country: field(form, "country"),
    currency: field(form, "currency"),
    units: field(form, "units"),
    language: field(form, "language"),
  });

  if (isRateLimited(outcome)) {
    return {
      status: "problem",
      message: REGION_PROBLEMS["too-many"],
      settings: onScreen,
      paused: previous.paused,
      accountNote: null,
    };
  }

  if (!outcome.ok) {
    return {
      status: "problem",
      message: REGION_PROBLEMS[outcome.reason],
      settings: onScreen,
      paused: previous.paused,
      accountNote: null,
    };
  }

  return {
    status: "saved",
    message: REGION_SAVED,
    settings: outcome.settings,
    paused: outcome.paused,
    // Somebody signed out is told plainly on the form where this is kept, so
    // the extra line is only for somebody who might reasonably expect their
    // account to have it and does not yet.
    accountNote: outcome.signedIn && !outcome.savedToAccount ? REGION_ACCOUNT_PENDING : null,
  };
}
