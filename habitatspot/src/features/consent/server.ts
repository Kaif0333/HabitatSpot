/**
 * The consent state for the request in flight.
 *
 * Plain English: this is the only place that goes and fetches the four facts
 * the rules in `policy.ts` need — the region, whether anybody is signed in,
 * whether the browser asked us not to sell or share, and what was answered
 * last time. The rules themselves stay pure, so they can be tested without a
 * browser or a database.
 *
 * Nothing here writes anything. Writing is `actions.ts`, and it refuses to
 * write anything at all for a visitor who is not signed in.
 */

import { cookies, headers } from "next/headers";

import { REGION_COOKIES, REGION_HEADERS, isRegionClass, type RegionClass } from "@/lib/region";
import { getSession } from "@/server/auth/session";
import { getMyLatestConsent } from "@/server/dal/consents";

import {
  CONSENT_COOKIE,
  CONSENT_VERSION,
  GPC_HEADER,
  decideConsent,
  parseConsentCookie,
  readGlobalPrivacyControl,
  type ConsentChoices,
  type ConsentDecision,
  type ConsentRecord,
} from "./policy";

/**
 * Which privacy rules apply to this visitor.
 *
 * The header comes first because on a visitor's very first request the cookie
 * the proxy has just set is not readable yet — it reaches the browser with
 * this response, not with the request that produced it. Anything unexpected
 * falls back to "other", which is the gentlest of the three behaviours.
 */
function regionClassFrom(
  headerList: Headers,
  read: (name: string) => string | undefined,
): RegionClass {
  const fromHeader = headerList.get(REGION_HEADERS.regionClass);
  if (isRegionClass(fromHeader)) return fromHeader;

  const fromCookie = read(REGION_COOKIES.regionClass);
  if (isRegionClass(fromCookie)) return fromCookie;

  return "other";
}

/**
 * Reads the choices a signed-in person made on another device.
 *
 * Only ever called when there is no cookie on this device, so an ordinary page
 * view costs nothing extra. It means signing in on a new phone does not ask a
 * question that was already answered.
 */
async function recordFromDatabase(): Promise<ConsentRecord | null> {
  try {
    const row = await getMyLatestConsent();
    if (!row) return null;

    const choices = row.choices;
    if (typeof choices !== "object" || choices === null || Array.isArray(choices)) {
      return null;
    }

    return {
      version: row.version,
      choices: { analytics: (choices as { analytics?: unknown }).analytics === true },
      decidedAt: row.created_at,
    };
  } catch {
    // A consent question is never the reason a page fails to render. If the
    // record cannot be read we simply ask again, which errs towards asking
    // rather than towards assuming a yes.
    return null;
  }
}

/**
 * Everything a page needs to know about this visitor's privacy choices.
 *
 * Reads cookies and headers, so whatever renders it must sit inside a
 * `<Suspense>` boundary — with the newer caching model on, reading request
 * data outside one is a build error.
 */
export async function readConsentState(): Promise<ConsentDecision> {
  const [cookieStore, headerList, session] = await Promise.all([
    cookies(),
    headers(),
    getSession(),
  ]);

  const read = (name: string) => cookieStore.get(name)?.value;
  const regionClass = regionClassFrom(headerList, read);
  const globalPrivacyControl = readGlobalPrivacyControl(headerList.get(GPC_HEADER));
  const signedIn = session !== null;

  // Nothing is read for, or about, a signed-out visitor.
  let record: ConsentRecord | null = null;
  if (signedIn) {
    record = parseConsentCookie(read(CONSENT_COOKIE));
    if (!record || record.version !== CONSENT_VERSION) {
      record = (await recordFromDatabase()) ?? record;
    }
  }

  return decideConsent({ regionClass, signedIn, globalPrivacyControl, record });
}

/**
 * May we count product analytics for the person asking, right now?
 *
 * One line, used by the data layer before it writes a single event.
 */
export async function analyticsAllowed(): Promise<boolean> {
  const decision = await readConsentState();
  return decision.choices.analytics;
}

/** The choices that apply right now, for the settings panel to show. */
export async function currentChoices(): Promise<ConsentChoices> {
  const decision = await readConsentState();
  return decision.choices;
}
