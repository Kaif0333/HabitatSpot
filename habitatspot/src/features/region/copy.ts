/**
 * Every word the region sheet says, in one file.
 *
 * Plain English: the sheet and the full page at `/region` are the same four
 * questions, so the words are written once here and used in both. Keeping them
 * apart from the layout also means the founder can read and change the wording
 * without opening anything that looks like code.
 *
 * The wording follows the site plan's copy direction for this screen: what the
 * setting is for, what it changes, and — for the currency — that it is a guess
 * and never a rule.
 */

/** The heading and the sentence under it, on both the sheet and the page. */
export const REGION_TITLE = "Where are you looking?";

export const REGION_LEAD =
  "The country sets the currency prices are shown in, the units land is measured in, and which " +
  "legal text and job rules apply. We guess it from where you are connecting from — change any " +
  "of it here and your choice is what we use from then on.";

/**
 * The same thing in one line, for the sheet.
 *
 * A sheet over a page somebody is already reading has to earn every line it
 * takes, so it says the one thing that matters — this is a guess and you can
 * change it — and leaves the rest to the full page.
 */
export const REGION_LEAD_SHORT =
  "Guessed from where you are connecting from. Change any of it and your choice is what we use from then on.";

/** The four questions, in order, each with its own help line. */
export const REGION_FIELDS = {
  country: {
    label: "Country",
    help: "This drives the currency, the legal text you are shown, and the hiring rules on job adverts.",
  },
  currency: {
    label: "Show prices in",
    help: "Guessed from the country, never forced. Rents and prices are shown in this currency; what you actually pay an owner is settled between the two of you.",
  },
  units: {
    label: "Measure land in",
    help: "Square feet and acres, or square metres and hectares. Every plot and floor area on the site is shown this way.",
  },
  language: {
    label: "Language",
    help: "HabitatSpot is written in English today. The setting is here so that when a second language arrives, nothing about this screen has to change.",
  },
} as const;

/** The buttons. */
export const REGION_SAVE = "Save these settings";
export const REGION_SAVING = "Saving your settings";
export const REGION_CLOSE = "Close";

/** What the header control is called out loud. */
export const REGION_CONTROL_LABEL = "Country, currency and units";

/** The one line the sheet shows once a save has gone through. */
export const REGION_SAVED = "Saved. Prices and areas across the site now follow these settings.";

/**
 * What somebody is told when a save did not work.
 *
 * Each one says what happened and what to do, and none of them blames the
 * person. The settings themselves are never lost: whatever was on screen stays
 * on screen, so pressing Save again is the whole recovery.
 */
export const REGION_PROBLEMS = {
  "not-understood":
    "One of those four settings did not come through. Choose them again and press Save.",
  "too-many":
    "That is a lot of changes in a minute. Wait a moment and press Save again — nothing has been lost.",
  "could-not-save":
    "We could not save that just now. Your choices are still on screen, so press Save again in a moment.",
} as const;

/** The line under the form, so nobody has to wonder where this is kept. */
export const REGION_STORAGE_NOTE =
  "Signed out, these four settings are kept in a cookie on this device and nowhere else. Signed " +
  "in, they are kept on your account as well, so a new phone starts where you left off.";

/** Said only to somebody who is signed in, once the account half is real. */
export const REGION_ACCOUNT_PENDING =
  "Saved on this device. Saving to your account as well arrives with accounts themselves, at the 80 % checkpoint.";
