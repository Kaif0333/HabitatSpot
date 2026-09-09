/**
 * What the region form shows, between one press of Save and the next.
 *
 * Plain English: it is kept in its own small file because the file next door
 * is a "server actions" file, and those are only allowed to hand out actions —
 * no plain helpers. So the shape of the screen lives here, where both the
 * server page and the browser sheet can read it.
 */

import type { RegionSettings } from "./settings";

/** What the screen shows after a save, or before one has been tried. */
export type RegionFormState = {
  /** `idle` before anything is pressed. */
  readonly status: "idle" | "saved" | "problem";
  /** The one sentence under the buttons. Empty while idle. */
  readonly message: string;
  /** What belongs in the four boxes right now. */
  readonly settings: RegionSettings;
  /** Set when the country that was chosen is switched off at the moment. */
  readonly paused: { readonly title: string; readonly body: string } | null;
  /** The extra line somebody signed in sees about the account copy. */
  readonly accountNote: string | null;
};

/** The state a screen starts in, before anybody has pressed anything. */
export function idleRegionState(
  settings: RegionSettings,
  paused: RegionFormState["paused"] = null,
): RegionFormState {
  return { status: "idle", message: "", settings, paused, accountNote: null };
}
