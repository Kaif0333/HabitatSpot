import type { Metadata } from "next";
import Link from "next/link";

import { CategoryTiles } from "@/components/sections/CategoryTiles";
import { SafetyStrip } from "@/components/sections/SafetyStrip";
import { modePath, type Mode } from "@/features/mode-registry";
import { pageMetadata } from "@/server/seo";

import { ApplyInThreeTaps } from "./ApplyInThreeTaps";
import { ForEmployers } from "./ForEmployers";
import { HeroStage } from "./HeroStage";
import { HiredHere } from "./HiredHere";
import { PostInSixtySeconds } from "./PostInSixtySeconds";
import { JobsSearchSection } from "./SearchSection";
import { HERO_COPY } from "./copy";

/**
 * `/jobs` — the Jobs home page.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * The eight sections, in the order the site plan fixes them (row 21):
 *
 *   1  The hero story           the street film, over the daylight backdrop
 *   2  Search                   role, place, type — three fields
 *   3  Apply in three taps      the phone on its own clock, showing the real screens
 *   4  Post a job in 60 seconds the stopwatch, and the five questions
 *   5  Every kind of work       eight photographs, nothing ranked above anything
 *   6  Never pay to get a job   the safety band, which never moves
 *   7  Hired here               the one badge that is earned
 *   8  For employers            the other side of the market
 *
 * No two of those are the same shape, which is the rule: a page never uses one
 * section shape twice.
 *
 * Two things about how this file is put together are worth saying plainly.
 *
 * **The page is built ahead of time.** Nothing here reads a cookie, a session
 * or the database, so the whole page can be prepared once and served instantly.
 * The single exception is the search bar, which opens with whatever the address
 * carried — that read sits inside its own boundary in section 2 and arrives
 * underneath a shape of exactly its own height.
 *
 * **The safety band is ordinary markup.** Section 6 has no scripting in it at
 * all: it is in the page the server sends, it never fades in and it never
 * moves. A warning that arrives late is a warning that was missed.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export type JobsHomeProps = {
  /** Which mode this page is. The page file has already checked it. */
  mode: Mode;
  /** The address the visitor arrived on, still unopened. */
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

/**
 * The title, description, canonical link and share picture for `/jobs`.
 *
 * A page never types its own title; it asks for one. This is the Jobs home's
 * question, kept next to the page it describes so the two cannot drift apart.
 * The page file calls it from `generateMetadata`.
 */
export function jobsHomeMetadata(): Metadata {
  return pageMetadata({
    title: "Jobs near you — apply in chat, never pay a fee",
    description:
      "Shifts, trades, delivery, telecalling and software roles, posted by the people doing the hiring. Apply in chat, keep your number private, and never pay a fee.",
    path: "/jobs",
    share: "jobs",
  });
}

export function JobsHome({ mode, searchParams }: JobsHomeProps) {
  return (
    <div className="flex flex-col gap-hs-section">
      {/* 1 · the hero. The words are plain server markup handed into the
             stage, so they are on the screen with no scripting at all. */}
      <HeroStage>
        <p className="text-xs leading-[1.3] font-medium tracking-[0.08em] text-hs-accent-ink uppercase">
          {HERO_COPY.overline}
        </p>
        <h1
          id="jobs-hero"
          className="hs-display mt-4 max-w-[14ch] text-[40px] leading-[1.02] font-semibold tracking-[-0.02em] text-hs-ink lg:text-[72px] md:text-[56px]"
        >
          {HERO_COPY.heading}
        </h1>
        <p className="mt-5 max-w-hs-prose text-lg leading-[1.5] text-pretty text-hs-ink-2 md:text-xl">
          {HERO_COPY.lead}
        </p>
        <p className="mt-6 text-base leading-[1.6] text-hs-ink-2">
          {HERO_COPY.employerLink}{" "}
          <Link
            href={modePath.post(mode)}
            className="rounded-hs-bar font-medium text-hs-accent-ink underline underline-offset-4 focus-visible:hs-focus-ring"
          >
            Post a job
          </Link>
          .
        </p>
      </HeroStage>

      {/* 2 · the search */}
      <JobsSearchSection mode={mode} searchParams={searchParams} />

      {/* 3 · apply in three taps */}
      <ApplyInThreeTaps />

      {/* 4 · post a job in sixty seconds */}
      <PostInSixtySeconds />

      {/* 5 · every kind of work — eight photographs, and remote as a plain
             link underneath, because it has no photograph and an empty box is
             not a category. */}
      <CategoryTiles mode={mode} />

      {/* 6 · never pay to get a job. No scripting, no movement, no fade. */}
      <SafetyStrip mode={mode} />

      {/* 7 · hired here */}
      <HiredHere />

      {/* 8 · for employers */}
      <ForEmployers mode={mode} />
    </div>
  );
}

export default JobsHome;
