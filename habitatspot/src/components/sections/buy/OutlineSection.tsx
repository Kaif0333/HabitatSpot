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
 * **The shape of the map.** On a phone it is a wide strip, sixteen by nine.
 * From a small tablet up it is four by three, no wider than 920 pixels — tall
 * enough for the plot, its four stakes and the area chip, and never a square
 * that takes more than a screen on a laptop. The map draws itself square by
 * default; the small style block below is what gives it this page's shape.
 * The tinted still that holds its place has exactly the same shape, so
 * nothing on the page moves when the real map lands.
 *
 * The sentence beside it is the one the product specification requires
 * wherever a Buy boundary appears. From a laptop up the row is the map, seven
 * parts in twelve, and a side rail of five, with the sentence at the top of
 * the rail, level with the top of the map — so the map's column is not left
 * with an empty third of the page beside it for its whole height. Under the
 * laptop width the sentence sits directly under the map, in the map's own
 * column, so it is read as part of the map and not as a footnote. Either way
 * it is ordinary text in the page the server sends, it never fades in, and it
 * never moves.
 */

/**
 * The tinted still that holds the map's space until the map is fetched — and,
 * under it, the same-height row the map will fill with its "not a survey"
 * line and its Redraw control, so the page is already the right length.
 */
function MapStill() {
  return (
    <div className="w-full max-w-[920px]">
      <div className="hs-outline-still relative aspect-[16/9] w-full overflow-hidden rounded-hs-card sm:aspect-[4/3]">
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
      <div aria-hidden="true" className="mt-3 flex min-h-hs-tap items-center justify-between gap-4">
        <span className="block h-3 w-44 rounded-hs-bar bg-hs-skeleton" />
        <span className="block h-9 w-24 rounded-hs-pill bg-hs-skeleton" />
      </div>
    </div>
  );
}

const PlotOutliner = dynamic(
  () => import("@/components/visuals/maps/PlotOutliner").then((m) => m.PlotOutliner),
  // The still stays up while the map's code is on its way, as well as before
  // it is asked for, so the space is never empty for a moment in between.
  { ssr: false, loading: () => <MapStill /> },
);

/**
 * The map's shape on this page. The map itself is drawn square from the
 * small-tablet width up; here it is four by three. This is written as plain
 * CSS rather than a utility class because it has to outrank the map's own
 * class, and a plain rule always outranks a utility. The breakpoint is the
 * same 40rem the utilities use, so the two never disagree about where a phone
 * ends.
 */
const MAP_SHAPE = `
  .hs-buy-outline .hs-map{aspect-ratio:16/9}
  @media (min-width:40rem){.hs-buy-outline .hs-map{aspect-ratio:4/3}}
`;

export function BuyOutlineSection({ headingId }: { headingId: string }) {
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-8 md:gap-10">
      <SectionHead
        overline={OUTLINE.overline}
        heading={OUTLINE.heading}
        lead={OUTLINE.lead}
        headingId={headingId}
      />

      <div className="hs-buy-outline grid w-full gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start lg:gap-x-10">
        <style href="hs-buy-outline-shape" precedence="default">
          {MAP_SHAPE}
        </style>

        <LazyOnApproach className="w-full" fallback={<MapStill />}>
          <PlotOutliner />
        </LazyOnApproach>

        <p className="max-w-[34ch] text-[14px] leading-[1.5] text-pretty text-hs-muted">
          {OUTLINE.statutory}
        </p>
      </div>
    </section>
  );
}
