/**
 * The consent rules, as one pure function.
 *
 * Plain English, because a founder may read this:
 *
 *  · Nothing in this file touches the network, the database, a cookie or a
 *    page. Hand it four facts and it hands back what the visitor should see
 *    and what we are allowed to count. That is what makes the rules testable
 *    rather than a matter of hope.
 *  · **An anonymous visitor sees no banner and nothing is stored for them.**
 *    That is the first rule below and it is the reason there is no signed-out
 *    branch worth arguing about: we keep nothing about a signed-out visitor
 *    beyond what the site needs to work, so there is nothing to ask about.
 *    The quiet question appears once, after they sign in (spec §4.6).
 *  · The region decides the shape of the question, never the answer:
 *      — Europe, the EEA, the UK and Switzerland: **opt-in**. Product
 *        analytics stays off until they say yes.
 *      — the United States: **opt-out**, and the browser's "do not sell or
 *        share" signal counts as a no on its own.
 *      — everywhere else: a short notice, and the switch lives in settings.
 *  · There is no session-replay row anywhere in this feature. We buy no such
 *    service, so offering a choice about it would be a legal page telling a
 *    small lie (build plan §6.5).
 *  · There are no advertising or marketing cookies, at launch or otherwise.
 */

import type { RegionClass } from "@/lib/region";

/**
 * The date the wording was last changed.
 *
 * Change this when the words on the consent screen change in a way that
 * matters, and everyone is quietly asked again. Never change it for a typo.
 */
export const CONSENT_VERSION = "2026-09-08";

/** The one cookie this feature writes, and only ever for a signed-in person. */
export const CONSENT_COOKIE = "hs_consent";

/**
 * How long the cookie lasts, in days. Six months: long enough not to nag,
 * short enough that a choice made once is not treated as permanent.
 */
export const CONSENT_COOKIE_DAYS = 180;

/** The same lifetime in seconds, which is what a cookie header wants. */
export const CONSENT_COOKIE_SECONDS = CONSENT_COOKIE_DAYS * 24 * 60 * 60;

/**
 * The choices a person can make.
 *
 * One switch today, on purpose. Sign-in, the mode, the theme and the region
 * are the person's own settings or are needed for the site to work at all, so
 * they are not a choice; measurement is counted without knowing who anybody
 * is. Product analytics is the only thing that genuinely needs permission.
 */
export type ConsentChoices = {
  /** Funnels, feature use and error grouping tied to an account. */
  readonly analytics: boolean;
};

/** Nothing is ever pre-ticked. This is what "no answer yet" looks like. */
export const NOTHING_CHOSEN: ConsentChoices = { analytics: false };

/** Everything on, which is what the Accept button means. */
export const EVERYTHING_CHOSEN: ConsentChoices = { analytics: true };

/** What we stored the last time this person answered. */
export type ConsentRecord = {
  /** Which wording was on the screen. */
  readonly version: string;
  readonly choices: ConsentChoices;
  /** When they answered, as an ISO 8601 timestamp. */
  readonly decidedAt: string;
};

/** What the visitor should be shown. */
export type ConsentSurface =
  /** Nothing. Either they have answered, or there is nothing to ask. */
  | "none"
  /** The opt-in question: nothing is counted until they answer. */
  | "ask"
  /** The short notice: counting has started and stopping it is one tap. */
  | "notice";

/** Why we are asking again, when we are. */
export type ConsentReason = "first-answer" | "wording-changed";

/** Everything a page needs to know, worked out in one place. */
export type ConsentDecision = {
  readonly surface: ConsentSurface;
  /** What applies right now, before they answer. */
  readonly choices: ConsentChoices;
  readonly reason: ConsentReason | null;
  /** True when the browser asked us not to sell or share, and we agreed. */
  readonly browserSignalHonoured: boolean;
  /**
   * True for visitors in the United States, where honouring the browser
   * signal alone is not enough: there must also be a link they can find.
   */
  readonly privacyChoicesLink: boolean;
  /** False for a signed-out visitor, for whom we store nothing at all. */
  readonly mayStoreChoice: boolean;
};

/** What the decision needs to know. Four facts, all of them cheap to get. */
export type ConsentInput = {
  readonly regionClass: RegionClass;
  /** Anonymous visitors are never asked and never stored. */
  readonly signedIn: boolean;
  /** The browser's "do not sell or share" signal (`Sec-GPC: 1`). */
  readonly globalPrivacyControl: boolean;
  /** What we stored last time, if anything. */
  readonly record: ConsentRecord | null;
};

/** The opt-in regions: Europe, the EEA, the UK and Switzerland. */
function isOptIn(regionClass: RegionClass): boolean {
  return regionClass === "eu" || regionClass === "uk";
}

/**
 * The whole rule, in one function.
 *
 * Read it top to bottom: each block is one sentence from the privacy spec.
 */
export function decideConsent(input: ConsentInput): ConsentDecision {
  const { regionClass, signedIn, globalPrivacyControl, record } = input;
  const privacyChoicesLink = regionClass === "us";

  // 1 · Nobody is signed in. Nothing is stored for them, so there is nothing
  //     to ask about and no banner to show. This is the rule the whole
  //     feature is built around.
  if (!signedIn) {
    return {
      surface: "none",
      choices: NOTHING_CHOSEN,
      reason: null,
      browserSignalHonoured: globalPrivacyControl,
      privacyChoicesLink,
      mayStoreChoice: false,
    };
  }

  // 2 · They have already answered, to this wording. Their answer stands, and
  //     the only way to change it is the settings panel — we never ask twice.
  if (record && record.version === CONSENT_VERSION) {
    return {
      surface: "none",
      choices: record.choices,
      reason: null,
      browserSignalHonoured: false,
      privacyChoicesLink,
      mayStoreChoice: true,
    };
  }

  const reason: ConsentReason = record ? "wording-changed" : "first-answer";

  // 3 · The browser said "do not sell or share". That is a no on its own, in
  //     every region, and we say so on screen rather than quietly obeying.
  if (globalPrivacyControl) {
    return {
      surface: "notice",
      choices: NOTHING_CHOSEN,
      reason,
      browserSignalHonoured: true,
      privacyChoicesLink,
      mayStoreChoice: true,
    };
  }

  // 4 · Europe, the EEA, the UK, Switzerland: opt-in. Nothing is counted
  //     until they say yes — including when the wording has changed and an
  //     older yes is on file, because a yes to different words is not a yes
  //     to these ones.
  if (isOptIn(regionClass)) {
    return {
      surface: "ask",
      choices: NOTHING_CHOSEN,
      reason,
      browserSignalHonoured: false,
      privacyChoicesLink,
      mayStoreChoice: true,
    };
  }

  // 5 · The United States and everywhere else: a short notice. Counting is on
  //     and turning it off is one tap. A previous answer carries over until
  //     they read the new wording, so nobody is opted back in silently.
  return {
    surface: "notice",
    choices: record ? record.choices : EVERYTHING_CHOSEN,
    reason,
    browserSignalHonoured: false,
    privacyChoicesLink,
    mayStoreChoice: true,
  };
}

/**
 * Things that only ever run once product analytics has been agreed to.
 *
 * The list is deliberately short and deliberately first-party. There is no
 * outside script anywhere in it, so there is nothing that could load "just
 * this once" before the answer arrives.
 */
export const CONSENT_GATED_FEATURES = [
  {
    id: "product-analytics",
    /** Our own events table, written by our own server. */
    label: "Product analytics",
    needs: "analytics",
    thirdParty: false,
  },
] as const satisfies readonly {
  id: string;
  label: string;
  needs: keyof ConsentChoices;
  thirdParty: boolean;
}[];

export type ConsentGatedFeatureId = (typeof CONSENT_GATED_FEATURES)[number]["id"];

/**
 * Which of those may run, given a set of choices.
 *
 * With nothing chosen this returns an empty list, which is the whole point:
 * "nothing loads before consent" is a value this function returns, not a
 * promise somebody made in a document.
 */
export function featuresAllowedBy(
  choices: ConsentChoices,
): readonly ConsentGatedFeatureId[] {
  return CONSENT_GATED_FEATURES.filter((feature) => choices[feature.needs]).map(
    (feature) => feature.id,
  );
}

/**
 * The cookie value, as text.
 *
 * A plain `name=value` list rather than JSON, so it survives a browser that
 * mangles quotes and so a person reading their own cookies can see exactly
 * what it says: `v=2026-09-08&analytics=1&at=…`.
 */
export function formatConsentCookie(record: ConsentRecord): string {
  const parts = new URLSearchParams({
    v: record.version,
    analytics: record.choices.analytics ? "1" : "0",
    at: record.decidedAt,
  });
  return parts.toString();
}

/**
 * The cookie value, read back.
 *
 * Anything unexpected returns `null` — "they have not answered" — rather than
 * throwing. A cookie is text a browser handed us and is never trusted.
 */
export function parseConsentCookie(raw: string | undefined | null): ConsentRecord | null {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > 200) return null;

  let parts: URLSearchParams;
  try {
    parts = new URLSearchParams(raw);
  } catch {
    return null;
  }

  const version = parts.get("v");
  const analytics = parts.get("analytics");
  const decidedAt = parts.get("at");

  if (!version || version.length > 40) return null;
  if (analytics !== "0" && analytics !== "1") return null;
  if (!decidedAt || Number.isNaN(Date.parse(decidedAt))) return null;

  return {
    version,
    choices: { analytics: analytics === "1" },
    decidedAt,
  };
}

/** The header a browser sends when it asks us not to sell or share. */
export const GPC_HEADER = "sec-gpc";

/** Reads that header without trusting its shape. */
export function readGlobalPrivacyControl(value: string | null | undefined): boolean {
  return value === "1";
}
