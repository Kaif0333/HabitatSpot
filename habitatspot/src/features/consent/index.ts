/**
 * Consent — the one door into this feature.
 *
 * What lives here, in plain English:
 *
 *  · `policy.ts`    the rules, as pure functions with no page, cookie or
 *                   database anywhere near them. This is where "Europe is
 *                   opt-in, the United States is opt-out, anonymous visitors
 *                   are never asked" actually lives.
 *  · `storage.ts`   every single thing we keep on a device, by name, purpose
 *                   and lifetime. The cookie page is drawn from it.
 *  · `server.ts`    fetches the four facts the rules need, for this request.
 *  · `actions.ts`   the only code that writes an answer, and it refuses to
 *                   write anything at all for a signed-out visitor.
 *  · the components the layout, the footer, the cookie page and the settings
 *    page mount.
 *
 * One rule for using it: a **browser** component ("use client") must import
 * `ConsentPanel` from `@/features/consent/ConsentPanel` directly, not through
 * this file. This file also exports the server-side reads, and pulling those
 * into a browser bundle is an error.
 */

export { ConsentBar } from "./ConsentBar";
export { ConsentPanel } from "./ConsentPanel";
export { StorageKeyTable } from "./StorageKeyTable";
export {
  PrivacyChoicesLink,
  PRIVACY_CHOICES_HREF,
  PRIVACY_CHOICES_LABEL,
} from "./PrivacyChoicesLink";

export { saveConsentChoices, type SaveConsentResult } from "./actions";
export { analyticsAllowed, currentChoices, readConsentState } from "./server";

export {
  CONSENT_ACTIONS,
  CONSENT_ACTION_STYLE,
  consentWording,
  type ConsentActionId,
  type ConsentWording,
} from "./copy";

export {
  CONSENT_COOKIE,
  CONSENT_COOKIE_DAYS,
  CONSENT_GATED_FEATURES,
  CONSENT_VERSION,
  EVERYTHING_CHOSEN,
  NOTHING_CHOSEN,
  decideConsent,
  featuresAllowedBy,
  formatConsentCookie,
  parseConsentCookie,
  readGlobalPrivacyControl,
  type ConsentChoices,
  type ConsentDecision,
  type ConsentGatedFeatureId,
  type ConsentRecord,
  type ConsentSurface,
} from "./policy";

export {
  CONSENT_CATEGORIES,
  STORAGE_KEYS,
  consentCategory,
  storageKeysIn,
  type ConsentCategory,
  type ConsentCategoryId,
  type StorageKey,
  type StorageKind,
} from "./storage";
