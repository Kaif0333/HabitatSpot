import { Suspense } from "react";

import { CategoryTiles, SafetyStrip, ZeroBrokeragePromise } from "@/components/sections";
import type { Mode } from "@/features/mode-registry";

import { BuyCompareSlabs } from "./CompareSlabs";
import { BuyDocumentsFan } from "./DocumentsFan";
import { BuyHeroStory } from "./HeroStory";
import { BuyOutlineSection } from "./OutlineSection";
import { BuyOwnerVsAgent } from "./OwnerVsAgent";
import { BuyPricePerUnit } from "./PricePerUnit";
import { BuySearchHead, BuySearchPanel, BuySearchPanelSkeleton } from "./SearchPanel";

/**
 * `/buy` — the Buy & Sell Property home page.
 *
 * Eight sections, in the order the site plan gives them, and no two of them
 * built the same way. Reading down the page:
 *
 *   1  the hero story — one aerial push, with the plot boundary drawing itself
 *      onto the field over the last third of the shot
 *   2  the search — where, how much land, your top figure, what it is on paper
 *   3  outline your plot — a real satellite map with a boundary drawn on it
 *   4  price per unit — the deed card, which turns over to show the arithmetic
 *   5  direct owner against agent — two panels, deliberately unequal
 *   6  compare plots — three slabs of land at their true relative sizes
 *   7  the documents the owner declares — a folder, and its tabs as real text
 *   8  categories — the six ways into the search
 *
 * Two shared strips ride alongside those eight, exactly as they do on the other
 * two mode homes. "Never pay before visiting" comes straight after the papers,
 * because that is the sentence a reader needs at the moment they have just been
 * told we check nothing; and the zero-brokerage promise closes the page. Both
 * are plain text in the page the server sends and neither ever animates in — a
 * warning that arrives late is a warning that was missed.
 *
 * **The film and the search are one composition.** They are the first two
 * sections of the running order, but on the screen they are one thought: from
 * a laptop up the hero is two columns with the search across the width under
 * both, so the film, the headline and the top of the search share the first
 * screen. The gap between them is the hero's own, not the gap between two
 * sections, which is why the pair is wrapped together below.
 *
 * **How the page is served.** Everything above is the same for every visitor,
 * so it is built once, ahead of time, and arrives complete. The one exception
 * is the four search boxes, which have to carry the reader's own currency and
 * units and open filled in when somebody comes back from a search — so they
 * sit behind their own boundary and stream into a space of exactly their size.
 * Nothing on the page moves when they land.
 *
 * The page file at `src/app/(mode)/[mode]/page.tsx` is not this ticket's: it
 * decides which mode module to render and owns the page's title and share
 * card. This module is the body of `/buy` and nothing else.
 */

export type BuyHomeProps = {
  /** Always "buy" here; taken as a prop so all three homes have one shape. */
  mode: Mode;
  /**
   * The web address's query, exactly as the page received it. It is awaited
   * inside the search boundary rather than here, so reading it never makes the
   * rest of the page wait for the request.
   */
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export function BuyHome({ mode, searchParams }: BuyHomeProps) {
  return (
    <div className="flex flex-col gap-hs-section">
      {/* 1 and 2: the film and the search, one composition. */}
      <div className="flex flex-col gap-8 lg:gap-10">
        <BuyHeroStory mode={mode} />

        <section aria-labelledby="buy-search-heading" className="flex flex-col gap-5 md:gap-6">
          <BuySearchHead headingId="buy-search-heading" />
          <Suspense fallback={<BuySearchPanelSkeleton mode={mode} />}>
            <BuySearchPanel mode={mode} searchParams={searchParams} />
          </Suspense>
        </section>
      </div>

      {/* 3 */}
      <BuyOutlineSection headingId="buy-outline-heading" />

      {/* 4 */}
      <BuyPricePerUnit headingId="buy-price-heading" />

      {/* 5 */}
      <BuyOwnerVsAgent headingId="buy-owner-heading" />

      {/* 6 */}
      <BuyCompareSlabs headingId="buy-compare-heading" />

      {/* 7 */}
      <BuyDocumentsFan mode={mode} headingId="buy-documents-heading" />

      {/* The money warning, where it belongs: right after "we check nothing". */}
      <SafetyStrip mode={mode} />

      {/* 8 */}
      <CategoryTiles mode={mode} />

      {/* The three promises the business rests on, last word on the page. */}
      <ZeroBrokeragePromise mode={mode} />
    </div>
  );
}

export default BuyHome;
