"use client";

import dynamic from "next/dynamic";

import { SectionHead } from "@/components/sections/SectionHead";
import { LazyOnApproach } from "./LazyOnApproach";
import { OUTLINE } from "./copy";

/**
 * Section 3 — "the owner draws the plot on the map".
 *
 * The map is the real thing: real satellite imagery, fetched through our own
 * address (`/api/tiles/satellite`) so that no picture company is told which
 * patch of ground a reader is looking at, and a boundary drawn on it in code,
 * corner by corner, with the area worked out from the corners.
 *
 * Two ways it stays cheap and honest:
 *
 *  - The map's code is not even fetched until the reader is about a screen
 *    away from it, and the tiles themselves only start once the card is close.
 *    A visitor who reads the top of the page and leaves never pays for it.
 *  - If the imagery cannot load — no network, a blocked request, a provider
 *    having a bad day — the boundary is drawn on a tinted still instead and
 *    says so. The section stays readable; it never becomes a grey hole.
 *
 * The sentence underneath is the one the product specification requires
 * wherever a Buy boundary appears. It is ordinary text in the page the server
 * sends, it never fades in, and it never moves.
 */

const PlotOutliner = dynamic(
  () => import("@/components/visuals/maps/PlotOutliner").then((m) => m.PlotOutliner),
  { ssr: false },
);

/** The tinted still that holds the map's space until the map is fetched. */
function MapStill() {
  return (
    <div className="hs-outline-still relative aspect-[16/9] w-full max-w-[920px] overflow-hidden rounded-hs-card sm:aspect-square">
      <style href="hs-buy-outline-still" precedence="default">{`
        .hs-outline-still{
          background:
            linear-gradient(180deg,
              color-mix(in oklab, var(--hs-ground-2) 70%, var(--hs-ground)) 0%,
              var(--hs-ground-2) 55%,
              color-mix(in oklab, var(--hs-ground-2) 82%, var(--hs-accent-soft)) 100%);
          box-shadow: inset 0 0 0 1px var(--hs-line);
        }
      `}</style>
      <span
        aria-hidden="true"
        className="absolute inset-x-0 h-px"
        style={{ top: "56%", background: "var(--hs-line)" }}
      />
    </div>
  );
}

export function BuyOutlineSection({ headingId }: { headingId: string }) {
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-8 md:gap-10">
      <SectionHead
        overline={OUTLINE.overline}
        heading={OUTLINE.heading}
        lead={OUTLINE.lead}
        headingId={headingId}
      />

      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:gap-12">
        <LazyOnApproach className="w-full max-w-[920px]" fallback={<MapStill />}>
          <PlotOutliner />
        </LazyOnApproach>

        <p className="max-w-[34ch] text-[13px] leading-[1.45] text-hs-muted lg:pt-2">
          {OUTLINE.statutory}
        </p>
      </div>
    </section>
  );
}
