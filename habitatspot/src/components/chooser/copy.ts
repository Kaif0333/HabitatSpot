import { MODE_REGISTRY, type Mode } from "@/features/mode-registry";

/**
 * Every word on the front door.
 *
 * Plain English, because a founder will read this file: this is the only page
 * where all three modes appear at once, so it is the only page that has to say
 * what HabitatSpot *is* before it says what any one mode is. The words are kept
 * here, away from the layout, so a change of mind is a change to one file.
 *
 * Anything that is already a fact about a mode — its name, its short name, its
 * categories, what one item is called — is NOT copied here. It is read from
 * `src/features/mode-registry.ts` at the moment the page is drawn, so there is
 * only ever one copy of it.
 */

/** The greeting: Spot, one heading, one honest paragraph. */
export const GREETING = {
  /** The small line above the heading. */
  overline: "One account, three modes",
  /** The page's only h1. Straight from the Blueprint's copy direction for '/'. */
  heading: "One account. Three things people actually search for.",
  lead:
    "Somewhere to live, land or a home to buy, and work — each one posted by the person who owns it or is hiring for it. You talk to them yourself, here, and there is no broker in between.",
} as const;

/** The heading over the three doors, and the instruction under it. */
export const DOORS = {
  heading: "Pick a door.",
  lead: "You can change mode at any time, on any page. Nothing you have looked at is lost when you do.",
} as const;

/**
 * What each mode is, in six words.
 *
 * Six is the Blueprint's own count for these cards, and it is counted here on
 * purpose: a card that runs to a paragraph stops being a door and starts being
 * a page. Every claim is one the product spec already makes.
 */
export const SIX_WORDS: Record<Mode, string> = {
  stay: "Rooms and homes to rent, direct.",
  buy: "Land, plots and homes to buy.",
  jobs: "Work near you, no placement fee.",
};

/** The first three categories of a mode, as one quiet line under the six words. */
export function firstCategories(mode: Mode, count = 3): string {
  return MODE_REGISTRY[mode].categories
    .slice(0, count)
    .map((category) => category.label)
    .join(" · ");
}

/**
 * The pill a returning visitor sees.
 *
 * The front door never redirects anybody, crawler or person (build plan, Part
 * 3.4): '/' renders the chooser for everyone, and this is added after the page
 * has painted. So a search engine only ever sees the three doors, and a person
 * who has been here before gets one line offering the way they went last time.
 */
export function returningCopy(mode: Mode) {
  const entry = MODE_REGISTRY[mode];
  return {
    said: `Last time you were in ${entry.label}.`,
    carryOn: `Carry on in ${entry.short}`,
    forget: "Chose wrong? Forget it.",
  };
}
