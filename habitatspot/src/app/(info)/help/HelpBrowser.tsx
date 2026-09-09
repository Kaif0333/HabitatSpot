"use client";

import type { Route } from "next";
import Link from "next/link";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { helpQueryTerms, matchesHelpTerms } from "@/content/help";

import { AskUs } from "./_ask-us";

/**
 * The help centre's list, and the box that filters it.
 *
 * Plain English, because a founder may read this:
 *
 *  · Every answer is already in the page when it arrives from the server. This
 *    part does not fetch anything, ever. It hides the rows that do not match
 *    what has been typed, which is why it feels instant and why the whole page
 *    is still readable if the scripting never loads at all.
 *  · A search with no match does not say "try another word". It turns into the
 *    way to ask us, in the same spot, with the words typed shown back.
 *  · The questions and the answers are ordinary text on the page. There is no
 *    hidden panel to open and nothing folded away, so a person reading with
 *    their eyes, a person listening to a screen reader and a search engine all
 *    get the same page.
 */

/** One row in the list. Built on the server so the page ships less. */
export type HelpBrowserEntry = {
  slug: string;
  question: string;
  summary: string;
  path: Route;
  /** The text this row is searched against. Never printed. */
  haystack: string;
};

/** One part of the help centre. */
export type HelpBrowserSection = {
  id: string;
  anchor: string;
  title: string;
  blurb: string;
  entries: readonly HelpBrowserEntry[];
};

export type HelpBrowserProps = {
  sections: readonly HelpBrowserSection[];
  /** The short "start here" list, shown only when nothing has been typed. */
  popular: readonly HelpBrowserEntry[];
};

export function HelpBrowser({ sections, popular }: HelpBrowserProps) {
  const [query, setQuery] = useState("");

  const terms = useMemo(() => helpQueryTerms(query), [query]);
  const searching = terms.length > 0;

  const shown = useMemo(() => {
    if (!searching) return sections;
    return sections
      .map((section) => ({
        ...section,
        entries: section.entries.filter((entry) => matchesHelpTerms(entry.haystack, terms)),
      }))
      .filter((section) => section.entries.length > 0);
  }, [sections, searching, terms]);

  const matches = shown.reduce((total, section) => total + section.entries.length, 0);

  return (
    <div className="flex flex-col gap-hs-section">
      {/* ── The search box ──────────────────────────────────────────────── */}
      <div role="search" className="flex max-w-hs-prose flex-col gap-3">
        <Field>
          <FieldLabel>Search the help centre</FieldLabel>
          <Input
            type="search"
            name="q"
            autoComplete="off"
            enterKeyHint="search"
            value={query}
            placeholder="deposit, brokerage, registration fee…"
            onChange={(event) => setQuery(event.target.value)}
          />
          <FieldDescription>
            Filters the answers below as you type. Two words means both words.
          </FieldDescription>
        </Field>

        <p role="status" className="min-h-6 text-sm text-hs-ink-2">
          {searching
            ? matches === 1
              ? "1 answer matches."
              : `${matches} answers match.`
            : ""}
        </p>

        {searching ? (
          <div>
            <Button variant="ghost" size="touch" type="button" onClick={() => setQuery("")}>
              Show all answers
            </Button>
          </div>
        ) : null}
      </div>

      {/* ── Where to jump to, when nothing has been typed ───────────────── */}
      {!searching ? (
        <nav aria-label="Parts of the help centre" className="flex flex-wrap gap-2">
          {sections.map((section) => (
            <a
              key={section.id}
              href={`#${section.anchor}`}
              className="inline-flex min-h-hs-tap items-center rounded-hs-pill border border-hs-line px-4 text-[14px] text-hs-ink-2 transition-[color,border-color] hs-dur-fast ease-hs-out hover:border-hs-accent hover:text-hs-accent-ink focus-visible:hs-focus-ring motion-reduce:transition-none"
            >
              {section.title}
            </a>
          ))}
        </nav>
      ) : null}

      {/* ── Start here ──────────────────────────────────────────────────── */}
      {!searching && popular.length > 0 ? (
        <section aria-labelledby="help-start-here" className="flex flex-col gap-5">
          <h2
            id="help-start-here"
            className="hs-display text-[24px] leading-[1.1] font-semibold text-hs-ink md:text-[30px]"
          >
            Start here
          </h2>
          <p className="max-w-hs-prose text-base leading-[1.6] text-hs-ink-2">
            The questions that come up before anybody has an account.
          </p>
          <ol className="flex max-w-hs-prose flex-col">
            {popular.map((entry, index) => (
              <li key={entry.slug} className="border-t border-hs-line last:border-b">
                <Link
                  href={entry.path}
                  className="group flex items-baseline gap-4 py-4 transition-colors hs-dur-fast ease-hs-out focus-visible:hs-focus-ring motion-reduce:transition-none"
                >
                  <span className="font-mono text-[13px] text-hs-muted tabular-nums">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="text-base leading-[1.5] font-medium text-hs-ink group-hover:text-hs-accent-ink md:text-lg">
                    {entry.question}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {/* ── The answers themselves ──────────────────────────────────────── */}
      {shown.map((section) => (
        <section
          key={section.id}
          id={section.anchor}
          aria-labelledby={`${section.anchor}-heading`}
          className="flex scroll-mt-24 flex-col gap-5"
        >
          <div className="flex max-w-hs-prose flex-col gap-3">
            <h2
              id={`${section.anchor}-heading`}
              className="hs-display text-[24px] leading-[1.1] font-semibold text-hs-ink md:text-[30px]"
            >
              {section.title}
            </h2>
            <p className="text-base leading-[1.6] text-hs-ink-2">{section.blurb}</p>
          </div>

          <ul className="flex max-w-hs-prose flex-col">
            {section.entries.map((entry) => (
              <li key={entry.slug} className="border-t border-hs-line last:border-b">
                <Link
                  href={entry.path}
                  className="group flex flex-col gap-1.5 py-5 transition-colors hs-dur-fast ease-hs-out focus-visible:hs-focus-ring motion-reduce:transition-none"
                >
                  <h3 className="hs-display text-[19px] leading-[1.25] font-semibold text-hs-ink group-hover:text-hs-accent-ink md:text-[21px]">
                    {entry.question}
                  </h3>
                  <p className="text-base leading-[1.6] text-hs-ink-2">{entry.summary}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {/* ── Nothing matched: the way to reach a person, straight away ───── */}
      {searching && matches === 0 ? <AskUs query={query} /> : null}
    </div>
  );
}
