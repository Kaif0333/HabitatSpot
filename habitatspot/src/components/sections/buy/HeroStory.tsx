"use client";

import { useCallback, useRef } from "react";
import Link from "next/link";
import { StoryVideo } from "@/components/media/StoryVideo";
import { useVariant } from "@/components/media/useVariant";
import { useMode } from "@/components/mode/ModeProvider";
import { buttonVariants } from "@/components/ui/button";
import { modePath, type Mode } from "@/features/mode-registry";
import { cn } from "@/lib/utils";
import { HERO } from "./copy";

/**
 * The Buy hero: one slow aerial push, and a plot boundary that draws itself
 * onto the field as the camera settles.
 *
 * Plain English, because this is the piece of the site that has to make the
 * argument in five seconds:
 *
 *  - The film plays **once** and then holds its last frame. It never loops, so
 *    the page is calm the moment you stop watching it.
 *  - Over the last third of the shot a boundary is drawn on the field, corner
 *    by corner, exactly in step with the film. It is not a second animation
 *    running alongside: every frame reads the film's own playhead, so the line
 *    closes at the instant the camera stops.
 *  - The words "indicative boundary, not a survey" appear **while** the line is
 *    being drawn, not once it has closed. That is deliberate. The caveat and
 *    the claim are one gesture, because the honest half of the sentence should
 *    never arrive late.
 *  - The page sent by the server already has the headline, the two buttons and
 *    the caveat in it as ordinary text. With scripting switched off you get the
 *    first frame of the film as a picture and every word on the page.
 *  - Asked for reduced motion, the film is replaced by the still from the
 *    middle of the shot and the boundary is simply already drawn on it.
 *
 * **How it sits on the screen.** From a laptop up the hero is two columns:
 * the headline, the sentence and the two buttons at the start, the film at
 * the end taking a little over half the width — about 780 by 440 on a
 * desktop — and the search under both, so the film, the headline and the top
 * of the search share one screen. The boundary is drawn relative to the
 * film's own box, so it lands on the field at any size as long as the box
 * keeps the film's shape. Under the laptop width the words come first and the
 * film under them. On a phone the two buttons are the same width as each
 * other — side by side if the pair fits, one under the other if it does not —
 * rather than a long button over a short one.
 */

/** A corner of the plot, as a share of the film's own frame. */
type Corner = readonly [number, number];
type Ring = readonly [Corner, Corner, Corner, Corner];

/**
 * Where the field sits in the frame, read off the two approved stills of this
 * shot: `buy-hero-mid-*` (halfway) and `buy-hero-last-*` (the end). The camera
 * is still descending through the second half, so the boundary is carried
 * between the two readings rather than pinned to the last one — which is what
 * keeps the line on the grass while it is being drawn.
 */
const RINGS: Record<"desktop" | "mobile", { readonly mid: Ring; readonly last: Ring }> = {
  desktop: {
    mid: [
      [0.365, 0.477],
      [0.568, 0.468],
      [0.727, 0.593],
      [0.461, 0.731],
    ],
    last: [
      [0.35, 0.37],
      [0.588, 0.307],
      [0.779, 0.535],
      [0.471, 0.733],
    ],
  },
  mobile: {
    mid: [
      [0.256, 0.39],
      [0.743, 0.388],
      [0.88, 0.645],
      [0.151, 0.646],
    ],
    last: [
      [0.24, 0.298],
      [0.777, 0.296],
      [0.894, 0.709],
      [0.154, 0.709],
    ],
  },
};

/** The drawing surface, in the same proportion as the cut it sits on. */
const VIEW = {
  desktop: { w: 1600, h: 900 },
  mobile: { w: 900, h: 1600 },
} as const;

/** The film's own timeline, as fractions of its length. */
/** The camera's descent is read from halfway on. */
const CARRY_FROM = 0.5;
/** The boundary is drawn over the last third of the shot. */
const DRAW_FROM = 2 / 3;
/** How much of the drawing has to have happened before the caveat is fully up. */
const CAVEAT_OVER = 0.35;

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);

/** Read the camera's position between the halfway ring and the closing ring. */
function ringAt(from: Ring, to: Ring, t: number): Corner[] {
  return from.map((corner, i) => [
    corner[0] + (to[i][0] - corner[0]) * t,
    corner[1] + (to[i][1] - corner[1]) * t,
  ]);
}

/**
 * The part of the closed boundary that has been drawn so far, as points in the
 * drawing surface's own units. Walking the ring by real length — rather than by
 * "one corner per quarter" — is what makes the line travel at one steady speed
 * whatever shape the plot is.
 */
function drawnPoints(ring: Corner[], view: { w: number; h: number }, drawn: number): string {
  const pts = ring.map((c) => [c[0] * view.w, c[1] * view.h] as const);
  const closed = [...pts, pts[0]];

  const lengths: number[] = [];
  let total = 0;
  for (let i = 0; i < closed.length - 1; i += 1) {
    const length = Math.hypot(closed[i + 1][0] - closed[i][0], closed[i + 1][1] - closed[i][1]);
    lengths.push(length);
    total += length;
  }

  let left = total * clamp01(drawn);
  const out: string[] = [`${closed[0][0].toFixed(1)},${closed[0][1].toFixed(1)}`];
  for (let i = 0; i < lengths.length; i += 1) {
    if (left <= 0) break;
    const [ax, ay] = closed[i];
    const [bx, by] = closed[i + 1];
    if (left >= lengths[i]) {
      out.push(`${bx.toFixed(1)},${by.toFixed(1)}`);
      left -= lengths[i];
      continue;
    }
    const f = left / lengths[i];
    out.push(`${(ax + (bx - ax) * f).toFixed(1)},${(ay + (by - ay) * f).toFixed(1)}`);
    left = 0;
  }
  return out.join(" ");
}

/** How far round the ring each corner sits, so a stake lands as the line reaches it. */
function cornerCuts(ring: Corner[], view: { w: number; h: number }): number[] {
  const pts = ring.map((c) => [c[0] * view.w, c[1] * view.h] as const);
  const closed = [...pts, pts[0]];
  const lengths: number[] = [];
  let total = 0;
  for (let i = 0; i < closed.length - 1; i += 1) {
    const length = Math.hypot(closed[i + 1][0] - closed[i][0], closed[i + 1][1] - closed[i][1]);
    lengths.push(length);
    total += length;
  }
  const cuts: number[] = [];
  let run = 0;
  for (let i = 0; i < lengths.length; i += 1) {
    cuts.push(total === 0 ? 0 : run / total);
    run += lengths[i];
  }
  return cuts;
}

export function BuyHeroStory({ mode }: { mode: Mode }) {
  const { reducedMotion } = useMode();
  const variant = useVariant(640);
  // Before the browser has measured itself the wide cut is assumed; nothing is
  // drawn until the film reports its first frame anyway.
  const cut = variant === "mobile" ? "mobile" : "desktop";
  const view = VIEW[cut];

  const lineRef = useRef<SVGPolylineElement>(null);
  const fillRef = useRef<SVGPolygonElement>(null);
  const stakeRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const caveatRef = useRef<HTMLParagraphElement>(null);

  /**
   * One write per frame, straight onto the elements. No React state is set
   * while the film runs: a hero that re-rendered sixty times a second would
   * cost more than the film itself.
   */
  const onProgress = useCallback(
    (time: number, duration: number) => {
      const played = duration > 0 ? clamp01(time / duration) : 0;
      // Asked for reduced motion, the hero is the still from the MIDDLE of the
      // shot, so the boundary is drawn on the frame that is actually showing:
      // the halfway ring, complete, from the first paint.
      const carried = reducedMotion ? 0 : clamp01((played - CARRY_FROM) / (1 - CARRY_FROM));
      const drawn = reducedMotion ? 1 : clamp01((played - DRAW_FROM) / (1 - DRAW_FROM));

      const line = lineRef.current;
      const fill = fillRef.current;
      const caveat = caveatRef.current;

      // For the first two thirds of the shot there is nothing on the field, so
      // nothing is worked out and nothing is written. The camera is doing the
      // talking; the code stays out of its way, and out of the frame budget.
      if (drawn <= 0) {
        if (line) {
          line.setAttribute("points", "");
          line.style.opacity = "0";
        }
        if (fill) fill.style.opacity = "0";
        for (const stake of stakeRefs.current) {
          if (stake) stake.style.opacity = "0";
        }
        if (caveat) caveat.style.opacity = "0";
        return;
      }

      const rings = RINGS[cut];
      const ring = ringAt(rings.mid, rings.last, carried);

      if (line) {
        line.setAttribute("points", drawnPoints(ring, view, drawn));
        line.style.opacity = "1";
        // Dashed while it is being walked, solid the moment it closes — the
        // same language the plot tool uses further down the page.
        line.style.strokeDasharray = drawn >= 1 ? "none" : "14 11";
      }

      if (fill) {
        fill.setAttribute(
          "points",
          ring.map((c) => `${(c[0] * view.w).toFixed(1)},${(c[1] * view.h).toFixed(1)}`).join(" "),
        );
        fill.style.opacity = drawn >= 1 ? "1" : "0";
      }

      const cuts = cornerCuts(ring, view);
      for (let i = 0; i < ring.length; i += 1) {
        const stake = stakeRefs.current[i];
        if (!stake) continue;
        const planted = drawn >= cuts[i];
        stake.style.left = `${(ring[i][0] * 100).toFixed(2)}%`;
        stake.style.top = `${(ring[i][1] * 100).toFixed(2)}%`;
        stake.style.opacity = planted ? "1" : "0";
        stake.style.transform = `translate(-50%, -100%) scale(${planted ? 1 : 0.6})`;
      }

      // The caveat comes up WITH the line, not after it: it starts the instant
      // the first corner is laid and is fully up by the time a third of the
      // boundary has been walked.
      if (caveat) caveat.style.opacity = String(clamp01(drawn / CAVEAT_OVER));
    },
    [cut, view, reducedMotion],
  );

  return (
    <section
      aria-labelledby="buy-hero-heading"
      className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-x-10"
    >
      <div className="flex flex-col gap-5 md:gap-6">
        {/* Sized to the column it stands in: the whole width on a phone and a
            tablet, a little over a third of the page beside the film, where it
            is set smaller so it still breaks as the two lines it is written
            as. */}
        <h1
          id="buy-hero-heading"
          className="hs-display max-w-[14ch] text-[40px] leading-[1.02] font-semibold tracking-[-0.02em] text-hs-ink md:text-[56px] lg:text-[clamp(40px,4vw,56px)]"
        >
          {HERO.heading}
        </h1>
        <p className="max-w-hs-prose text-lg leading-[1.5] text-pretty text-hs-ink-2 md:text-xl">
          {HERO.lead}
        </p>
        {/* Below the small-tablet width each button grows from nothing to an
            equal share of the row, and to the whole row when the pair has to
            wrap; from there up each is as wide as its own words. */}
        <div className="flex flex-wrap gap-3">
          <Link
            href={modePath.search(mode)}
            className={cn(buttonVariants({ size: "lg" }), "grow basis-0 sm:grow-0 sm:basis-auto")}
          >
            {HERO.primary}
          </Link>
          <Link
            href={modePath.post(mode)}
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "grow basis-0 sm:grow-0 sm:basis-auto",
            )}
          >
            {HERO.secondary}
          </Link>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-hs-card bg-hs-ground-2 shadow-hs-rest">
        <StoryVideo
          base="/media/buy/hero-story"
          mobileBase="/media/buy/hero-story-9x16"
          midStill="/assets/buy/hero/buy-hero-mid-16x9.webp"
          midStillMobile="/assets/buy/hero/buy-hero-mid-9x16.webp"
          ratio="16/9"
          alt={HERO.videoAlt}
          sizes="(min-width: 1024px) 58vw, 100vw"
          onProgress={onProgress}
        />

        {/* The boundary. It is drawn on top of the film and takes no clicks. */}
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${view.w} ${view.h}`}
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <polygon
            ref={fillRef}
            points=""
            fill="var(--hs-accent)"
            fillOpacity={0.16}
            style={{ opacity: 0, transition: "opacity var(--hs-dur-base) var(--hs-ease-out)" }}
          />
          <polyline
            ref={lineRef}
            data-hs-boundary-line
            points=""
            fill="none"
            stroke="var(--hs-accent-2)"
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ opacity: 0 }}
          />
        </svg>

        {/* One survey stake per corner, planted as the line reaches it. */}
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            aria-hidden="true"
            ref={(element) => {
              stakeRefs.current[i] = element;
            }}
            className="pointer-events-none absolute block origin-bottom opacity-0 transition-[opacity,transform] duration-[var(--hs-dur-fast)] ease-[var(--hs-ease-out)] motion-reduce:transition-none"
          >
            <svg viewBox="0 0 14 30" width={16} height={34} className="block">
              <rect x="6.25" y="1" width="1.5" height="29" rx="0.75" fill="var(--hs-cream)" />
              <path d="M7.75 2.5 H13.5 L11.2 6 L13.5 9.5 H7.75 Z" fill="var(--hs-accent-2)" />
            </svg>
          </span>
        ))}

        {/* The honest half of the sentence, on the film, arriving with the
            line rather than after it. It starts at nothing and is brought up
            by the same playhead that draws the boundary — so it can never be
            late. A reader with no scripting at all never runs that code, so
            the same words are printed for them below instead. */}
        <p
          ref={caveatRef}
          data-hs-boundary-caveat
          style={{ opacity: 0 }}
          className="absolute bottom-3 start-3 rounded-hs-pill bg-hs-surface/90 px-3 py-1.5 text-[13px] leading-[1.45] tracking-[0.01em] text-hs-ink-2 shadow-hs-rest transition-opacity duration-[var(--hs-dur-fast)] ease-[var(--hs-ease-out)] motion-reduce:transition-none md:bottom-5 md:start-5"
        >
          {HERO.boundaryCaveat}
        </p>
        <noscript>
          <p className="absolute bottom-3 start-3 rounded-hs-pill bg-hs-surface/90 px-3 py-1.5 text-[13px] leading-[1.45] tracking-[0.01em] text-hs-ink-2 shadow-hs-rest md:bottom-5 md:start-5">
            {HERO.boundaryCaveat}
          </p>
        </noscript>
      </div>
    </section>
  );
}
