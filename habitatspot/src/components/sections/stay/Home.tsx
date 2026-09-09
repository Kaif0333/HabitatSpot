import { Suspense } from "react";

import {
  CategoryTiles,
  HowItWorks,
  SafetyStrip,
  TrustBento,
  ZeroBrokeragePromise,
} from "@/components/sections";
import type { Mode } from "@/features/mode-registry";

import { StayDuration } from "./Duration";
import { StayGuidesTeaser } from "./GuidesTeaser";
import { StayHero } from "./Hero";
import { StayNearby } from "./Nearby";
import { StayOwnerChat } from "./OwnerChat";
import { StaySearchPanel, StaySearchPanelSkeleton } from "./SearchPanel";

/**
 * The Stay home page — `/stay`.
 *
 * Plain English: this file is the running order. Every section is written
 * somewhere else; all this decides is which of them appear, in what order, and
 * how much air is left between them. The order is the one in the Blueprint's
 * page map, and it is the argument the page makes, read top to bottom:
 *
 *   1  The film        an empty room at dawn becomes a room somebody lives in
 *   2  Search          four boxes, no wizard — the page becomes usable
 *   3  Near you        distance measured to a place you actually go to
 *   4  How long        one night, one month or one year: the same listing
 *   5  The owner       you talk to them, and nobody stands in between
 *   6  How it works    search, message, go and see it
 *   7  Trust           what is owner-declared, and what we never do
 *   -  Never pay       the safety strip, which never moves and never fades in
 *   8  Categories      one bed, or the whole house
 *   9  Guides          parents visiting? short stays near campus
 *   -  The promise     no brokerage, no money between users, talk to the owner
 *
 * Two rules are worth pointing out because they are easy to break later.
 *
 * **The two promises do not move.** The safety strip and the zero-brokerage
 * strip are deliberately NOT inside the reveal wrapper the other sections use.
 * A warning that fades in is a warning somebody can scroll past before it
 * arrives, and a promise that animates is a promise that reads as decoration.
 * Both are in the page the server sent, in their final position, always.
 *
 * **Only one part of this page depends on who is asking.** The search panel
 * needs the visitor's currency and units, and the Save-and-Message block needs
 * to know whether anybody is signed in. Each of those sits behind its own
 * boundary with a placeholder of exactly its own height, so the rest of the
 * page is built once, in advance, and served to everybody without waiting.
 */

export type StayHomeProps = {
  /** Always "stay" here; taken as a prop so all three homes have one shape. */
  mode: Mode;
  /** The web address's query, exactly as the page received it. */
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export function StayHome({ mode, searchParams }: StayHomeProps) {
  return (
    <div className="flex flex-col gap-hs-section">
      {/* 1 and 2 — the film and the search, which share one piece of
          choreography: the headline sets itself a third of the way through the
          film, and the search panel rises as the light turns golden. */}
      <StayHero
        searchPanel={
          <Suspense fallback={<StaySearchPanelSkeleton mode={mode} />}>
            <StaySearchPanel mode={mode} searchParams={searchParams} />
          </Suspense>
        }
      />

      {/* 3 */}
      <StayNearby />

      {/* 4 */}
      <StayDuration />

      {/* 5 */}
      <StayOwnerChat />

      {/* 6 */}
      <HowItWorks mode={mode} />

      {/* 7 — the trust panels, and the safety strip that goes with them. */}
      <TrustBento mode={mode} />
      <SafetyStrip mode={mode} />

      {/* 8 */}
      <CategoryTiles mode={mode} />

      {/* 9 */}
      <StayGuidesTeaser />

      {/* The last word on the page. */}
      <ZeroBrokeragePromise mode={mode} />
    </div>
  );
}

export default StayHome;
