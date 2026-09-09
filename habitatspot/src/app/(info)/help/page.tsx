import type { Metadata } from "next";

import {
  HELP_ANSWERS,
  HELP_SECTIONS,
  POPULAR_HELP_ANSWERS,
  helpAnswerPath,
  helpHaystack,
  helpSectionAnchor,
} from "@/content/help";
import type { HelpAnswer } from "@/content/help";
import { pageMetadata } from "@/server/seo";

import { AskUs } from "./_ask-us";
import { HelpBrowser, type HelpBrowserEntry } from "./HelpBrowser";

/**
 * The help centre.
 *
 * Plain English, because a founder may read this:
 *
 *  · Every answer is written into the page on the server. Nothing is fetched
 *    afterwards, so the whole help centre is readable on a bad connection, with
 *    scripting switched off, and by a search engine.
 *  · The search box then filters what is already there, in the browser, with no
 *    round trip. That is what makes it feel instant.
 *  · There is no folded-away panel and no frequently-asked-questions markup.
 *    The questions and the answers are ordinary text — the same page for a
 *    person reading with their eyes, a person listening to it, and a machine.
 *    Search engines stopped showing rich results for that markup, and adding it
 *    would only be a second, invisible copy of the page to keep in step.
 *  · The reading measure is capped, the way the legal pages are. A help answer
 *    that runs the full width of a laptop is a help answer nobody finishes.
 */
export const metadata: Metadata = pageMetadata({
  title: "Help centre",
  description:
    "Straight answers about renting, buying, jobs, your account and money on HabitatSpot — brokerage, deposits, owner-declared listings, hidden contact details and refunds.",
  path: "/help",
});

/** One answer, trimmed to what the list and the search box need. */
function toEntry(answer: HelpAnswer): HelpBrowserEntry {
  return {
    slug: answer.slug,
    question: answer.question,
    summary: answer.summary,
    path: helpAnswerPath(answer.slug),
    haystack: helpHaystack(answer),
  };
}

export default function Page() {
  const sections = HELP_SECTIONS.map((section) => ({
    id: section.id,
    anchor: helpSectionAnchor(section.id),
    title: section.title,
    blurb: section.blurb,
    entries: section.answers.map(toEntry),
  }));

  return (
    <article className="flex flex-col gap-hs-section">
      <header className="flex max-w-hs-prose flex-col gap-5">
        <p className="text-xs leading-[1.3] font-medium tracking-[0.08em] text-hs-accent-ink uppercase">
          Questions and answers
        </p>
        <h1 className="hs-display text-[30px] leading-[1.08] font-semibold text-hs-ink md:text-[44px]">
          Help centre
        </h1>
        <p className="text-lg leading-[1.5] text-hs-ink-2 md:text-xl">
          {HELP_ANSWERS.length} answers, grouped by what you are doing here. Every one of them is a
          question somebody actually asks — about a deposit, a fee, a badge, a hidden phone number or
          a refund. Nothing has been added to fill the page out.
        </p>
      </header>

      <HelpBrowser sections={sections} popular={POPULAR_HELP_ANSWERS.map(toEntry)} />

      <AskUs />
    </article>
  );
}
