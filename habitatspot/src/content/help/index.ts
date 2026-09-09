import type { Route } from "next";

import { href } from "@/lib/href";

import { ACCOUNT_HELP } from "./account";
import { BUY_HELP } from "./buy";
import { JOBS_HELP } from "./jobs";
import { PAYMENTS_HELP } from "./payments";
import { STAY_HELP } from "./stay";
import type { HelpAnswer, HelpSection, HelpSectionId } from "./types";

/**
 * The help centre — the one door into this folder.
 *
 * Plain English: the answers are written as data in the five files beside this
 * one, and two pages draw all of them — the help centre itself and one page per
 * answer. Nothing in this folder touches the network, the database or a cookie,
 * which is what lets the unit tests read exactly what a visitor reads.
 *
 * The order below is the order on the page: the three modes as they appear on
 * the toggle, then the two things that belong to no single mode.
 */
export const HELP_SECTIONS: readonly HelpSection[] = [
  STAY_HELP,
  BUY_HELP,
  JOBS_HELP,
  ACCOUNT_HELP,
  PAYMENTS_HELP,
];

/** Every answer in the help centre, in page order. */
export const HELP_ANSWERS: readonly HelpAnswer[] = HELP_SECTIONS.flatMap(
  (section) => section.answers,
);

/** Every answer's address, for building the pages ahead of time. */
export const HELP_SLUGS: readonly string[] = HELP_ANSWERS.map((answer) => answer.slug);

/**
 * The short "start here" list at the top of the help centre.
 *
 * It is the answers marked `popular` in the content files, and it is short on
 * purpose: a list of everything is not a starting point.
 */
export const POPULAR_HELP_ANSWERS: readonly HelpAnswer[] = HELP_ANSWERS.filter(
  (answer) => answer.popular === true,
);

const BY_SLUG = new Map<string, HelpAnswer>(HELP_ANSWERS.map((answer) => [answer.slug, answer]));

const SECTION_BY_SLUG = new Map<string, HelpSection>(
  HELP_SECTIONS.flatMap((section) => section.answers.map((answer) => [answer.slug, section] as const)),
);

/** One answer, or nothing at all when that address is not one of ours. */
export function helpAnswer(slug: string): HelpAnswer | undefined {
  return BY_SLUG.get(slug);
}

/** The part of the help centre an answer belongs to. */
export function helpSectionFor(slug: string): HelpSection | undefined {
  return SECTION_BY_SLUG.get(slug);
}

/** One part of the help centre, by name. */
export function helpSection(id: HelpSectionId): HelpSection | undefined {
  return HELP_SECTIONS.find((section) => section.id === id);
}

/** The address of one answer. Written here so no page builds it by hand. */
export function helpAnswerPath(slug: string): Route {
  return href(`/help/${slug}`);
}

/** The heading a part of the help centre is jumped to by, e.g. `/help#jobs`. */
export function helpSectionAnchor(id: HelpSectionId): string {
  return `section-${id}`;
}

export { helpHaystack, helpQueryTerms, matchesHelpTerms } from "./search";

export type {
  HelpAnswer,
  HelpClockId,
  HelpLink,
  HelpSection,
  HelpSectionId,
  HelpSource,
} from "./types";
