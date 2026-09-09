/**
 * Keeping a region choice on the account, not just on the device.
 *
 * Plain English: signed out, the four settings live in a cookie on the phone
 * or laptop in front of you. Signed in, they should live on the account too,
 * so a new phone starts where the last one left off. That second half needs an
 * account to write to, and accounts arrive with sign-in itself at the 80 %
 * checkpoint (stage S3).
 *
 * So this is a stub, and it is a stub that tells the truth: it never claims to
 * have saved anything. The screen shows "saved on this device" to somebody
 * signed in, rather than "saved to your account", until the real write exists.
 * A stub that quietly returns success is how a person loses a setting and
 * never finds out.
 *
 * What replaces it: one function in the data layer, next to the other
 * session-first reads and writes, and one call to it from here.
 */

import type { RegionSettings } from "./settings";

/** What the account half can answer. Never an exception — always a value. */
export type AccountRegionWrite =
  /** Written to the account. Not reachable yet. */
  | { readonly ok: true }
  /** Nobody is signed in, so there is no account to write to. */
  | { readonly ok: false; readonly reason: "signed-out" }
  /** Signed in, but the account side of this is not built yet. */
  | { readonly ok: false; readonly reason: "not-built-yet" }
  /** Signed in and it was tried, and the write failed. */
  | { readonly ok: false; readonly reason: "could-not-save" };

/**
 * Save these four settings on the account.
 *
 * Today it always answers "not built yet" for somebody signed in, and
 * "signed out" for everybody else. The device cookie is written either way by
 * the caller, so nothing a person chooses is ever lost — it simply does not
 * follow them to a second device yet.
 */
export async function saveRegionToAccount(
  accountId: string | null,
  settings: RegionSettings,
): Promise<AccountRegionWrite> {
  if (!accountId) return { ok: false, reason: "signed-out" };

  // The real write will refuse a half-filled object rather than store one, so
  // that check lives here from the start instead of arriving with it.
  if (!settings.country || !settings.currency || !settings.units || !settings.language) {
    return { ok: false, reason: "could-not-save" };
  }

  // The real line, once the data layer has it:
  //   return setAccountRegion(accountId, settings)
  //     ? { ok: true }
  //     : { ok: false, reason: "could-not-save" };
  return { ok: false, reason: "not-built-yet" };
}
