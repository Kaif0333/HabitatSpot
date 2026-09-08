/**
 * The storage register — every single thing HabitatSpot keeps on a visitor's
 * device, by name, what it is for, and how long it lasts.
 *
 * Plain English: this file is the cookie page. `/legal/cookies` and the
 * privacy panel in `/me/settings` are both drawn from this list, so the
 * published page cannot drift away from what the code actually does. If a
 * ticket adds a cookie or a browser-storage key and does not add it here, the
 * page is wrong — so add it here first.
 *
 * Two things you will not find in this list, and that is the point:
 *
 *  · **Session replay.** We buy no screen-recording service, so there is no
 *    key, no row and no switch for it. Offering a choice about something that
 *    does not exist is noise on a legal page (build plan §6.5).
 *  · **Advertising and marketing.** There is no advertising pixel on
 *    HabitatSpot and no code path that could load one.
 */

/** The four groups a stored thing can belong to, plus the two absences. */
export type ConsentCategoryId =
  | "necessary"
  | "preferences"
  | "measurement"
  | "analytics"
  | "marketing";

/** One group, as the panel and the cookie page describe it. */
export type ConsentCategory = {
  readonly id: ConsentCategoryId;
  readonly title: string;
  /** One honest sentence a non-technical reader can act on. */
  readonly description: string;
  /** Does this group need permission before it may happen? */
  readonly consentNeeded: boolean;
  /** Is there a switch for it, or is it simply how the site works? */
  readonly switchable: boolean;
  /** False where the group exists on the page only to say we have none. */
  readonly present: boolean;
};

/**
 * The categories, in the order they are shown.
 *
 * "Measurement" is counted without a name attached — the visitor id is worked
 * out from the request and thrown away the same day — which is why it needs
 * no permission and stores nothing on the device.
 */
export const CONSENT_CATEGORIES = [
  {
    id: "necessary",
    title: "Strictly necessary",
    description:
      "Keeps you signed in, remembers your country, currency and measurements, holds your answer to this question, and blocks scrapers. Without these the site does not work, so there is no switch.",
    consentNeeded: false,
    switchable: false,
    present: true,
  },
  {
    id: "preferences",
    title: "Your own settings",
    description:
      "The mode you last used and whether you prefer the light or dark look. These are your choices, kept on your own device and sent nowhere.",
    consentNeeded: false,
    switchable: false,
    present: true,
  },
  {
    id: "measurement",
    title: "Page counts",
    description:
      "How many people opened a page. Counted on our own server with a visitor number that is worked out fresh and thrown away the same day, so it is never tied to you and nothing is kept on your device.",
    consentNeeded: false,
    switchable: false,
    present: true,
  },
  {
    id: "analytics",
    title: "Product analytics",
    description:
      "Which parts of the site people actually use, tied to your account, so we can fix what is confusing. Written by our own server, never by a script in your browser, and never shared with anybody. This is the one thing that waits for your permission.",
    consentNeeded: true,
    switchable: true,
    present: true,
  },
  {
    id: "marketing",
    title: "Advertising",
    description:
      "We have none. There is no advertising pixel on HabitatSpot and no code that could load one.",
    consentNeeded: false,
    switchable: false,
    present: false,
  },
] as const satisfies readonly ConsentCategory[];

/** Where a thing is kept. */
export type StorageKind =
  /** A cookie, sent back to our own server with every request. */
  | "cookie"
  /** Browser storage on the device, never sent anywhere. */
  | "device"
  /** Held in the page while it is open and gone when the tab closes. */
  | "in-page"
  /** Kept on our server against an account, not on the device at all. */
  | "server";

/** One line on the cookie page. */
export type StorageKey = {
  /** Exactly the name a person would see in their browser. */
  readonly name: string;
  readonly kind: StorageKind;
  readonly category: ConsentCategoryId;
  /** Plain English: what it is for. */
  readonly purpose: string;
  /** Plain English: how long it lasts. */
  readonly lifetime: string;
  /** Plain English: how to change or remove it. */
  readonly howToChange: string;
};

/**
 * Every key, in the order the cookie page lists them.
 *
 * The last three rows have no key at all. They are here because a cookie page
 * that lists only cookies quietly implies that everything else is unmeasured,
 * which would not be true.
 */
export const STORAGE_KEYS = [
  {
    name: "sb-<project>-auth-token",
    kind: "cookie",
    category: "necessary",
    purpose:
      "Keeps you signed in. It holds a signed pass, not your password, and our server checks the signature on every request.",
    lifetime:
      "Renewed while you are using the site; removed the moment you sign out.",
    howToChange: "Sign out, or sign out every device from your settings.",
  },
  {
    name: "hs_consent",
    kind: "cookie",
    category: "necessary",
    purpose:
      "Your answer to this question, and which wording you answered, so we never ask twice.",
    lifetime: "180 days.",
    howToChange: "Change your answer in your privacy settings at any time.",
  },
  {
    name: "hs_country",
    kind: "cookie",
    category: "necessary",
    purpose:
      "Which country you are treated as being in. A country you pick by hand always wins over our guess.",
    lifetime: "365 days.",
    howToChange: "Pick a different country on the region page.",
  },
  {
    name: "hs_currency",
    kind: "cookie",
    category: "necessary",
    purpose: "Which currency prices are shown in.",
    lifetime: "365 days.",
    howToChange: "Pick a different currency on the region page.",
  },
  {
    name: "hs_units",
    kind: "cookie",
    category: "necessary",
    purpose: "Square feet and acres, or square metres and hectares.",
    lifetime: "365 days.",
    howToChange: "Pick different measurements on the region page.",
  },
  {
    name: "hs_region_class",
    kind: "cookie",
    category: "necessary",
    purpose:
      "Which privacy rules apply to you, so you are asked the right question about analytics.",
    lifetime: "365 days.",
    howToChange: "Pick a different country on the region page.",
  },
  {
    name: "hs_gate",
    kind: "cookie",
    category: "necessary",
    purpose:
      "Set only when a visitor walks into one of our anti-scraping traps. It blocks that visitor for a day. An ordinary visitor never gets one.",
    lifetime: "24 hours.",
    howToChange: "It expires on its own. Clearing your cookies also removes it.",
  },
  {
    name: "hs:mode",
    kind: "device",
    category: "preferences",
    purpose:
      "The mode you last used — Stay, Buy or Jobs — so the site opens where you left off.",
    lifetime: "Until you clear your browser's storage for this site.",
    howToChange: "Switch mode, or clear this site's storage in your browser.",
  },
  {
    name: "hs:theme",
    kind: "device",
    category: "preferences",
    purpose: "Whether you chose the light or the dark look.",
    lifetime: "Until you clear your browser's storage for this site.",
    howToChange: "Switch the theme, or clear this site's storage.",
  },
  {
    name: "Bot-check token",
    kind: "in-page",
    category: "necessary",
    purpose:
      "Proves a real person is signing up, posting, sending a first message, reporting or resetting a password.",
    lifetime:
      "Not stored. It exists only while that one form is open and is gone when the page closes.",
    howToChange: "Nothing to change: it is never written to your device.",
  },
  {
    name: "Page count (no key)",
    kind: "server",
    category: "measurement",
    purpose:
      "How many people opened a page. The visitor number is worked out from the request on our own server and thrown away the same day.",
    lifetime: "Nothing is stored on your device. The daily number is kept 13 months.",
    howToChange:
      "Nothing to change: it is counted without a name and cannot be traced back to you.",
  },
  {
    name: "Product analytics (no key)",
    kind: "server",
    category: "analytics",
    purpose:
      "Which features you used, recorded against your account by our own server so we can see what is confusing. Never the words you typed, never a message, never a phone number.",
    lifetime: "13 months, then deleted.",
    howToChange:
      "Turn it off in your privacy settings. Nothing further is recorded from that moment.",
  },
] as const satisfies readonly StorageKey[];

/** The keys in one category, for the panel's per-category list. */
export function storageKeysIn(
  category: ConsentCategoryId,
): readonly StorageKey[] {
  return STORAGE_KEYS.filter((key) => key.category === category);
}

/** The category record for an id. */
export function consentCategory(id: ConsentCategoryId): ConsentCategory {
  const found = CONSENT_CATEGORIES.find((category) => category.id === id);
  if (!found) throw new Error(`Unknown consent category: ${id}`);
  return found;
}
