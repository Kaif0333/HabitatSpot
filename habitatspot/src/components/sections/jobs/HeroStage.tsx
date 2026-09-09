"use client";

import dynamic from "next/dynamic";
import { useCallback, useState, type ReactNode } from "react";
import { useMode } from "@/components/mode/ModeProvider";
import { HeroIcons } from "./HeroIcons";
import { HeroMedia } from "./HeroMedia";

/**
 * The Jobs hero: daylight through frosted glass, with the headline on top.
 *
 * The one rule that shapes this whole file: **the backdrop is a still picture
 * until the hero film is on the screen, and the two are never loading at the
 * same time.**
 *
 * How that is kept, in plain English:
 *
 *  1. The bands of light are painted first as a plain still — three soft
 *     diagonal washes made by the stylesheet, in the page the server sends. No
 *     script, no 3D, nothing to download. On a slow connection this is the
 *     hero, and it is a composed picture rather than a grey box.
 *  2. Only when the film says "I am on the screen" is the moving version of
 *     the same backdrop asked for. That is the moment its code is fetched at
 *     all — before then the browser has never heard of it, so it cannot be
 *     competing with the video for the connection.
 *  3. The moving version paints the same three bands in the same places, so
 *     the swap is invisible. If the graphics card refuses it, or the code
 *     never arrives, the still underneath simply stays. There is no state in
 *     which this hero has no backdrop.
 *  4. Reduced motion never asks for it at all. The still is the design for
 *     that visitor, not a fallback.
 *
 * Everything readable — the small line, the headline, the paragraph and the
 * link — is passed in from the server as `children`, so it is in the page a
 * search engine reads and it is on the screen with scripting switched off.
 */

/**
 * The moving backdrop, fetched only when it is first drawn. `ssr: false`
 * because it is a canvas: there is nothing for a server to render, and asking
 * would only make the first paint wait.
 */
const GlassStreaksBackdrop = dynamic(
  () => import("@/components/visuals/jobs/GlassStreaksBackdrop"),
  { ssr: false },
);

/**
 * The still version of the same three bands: mode accent, daylight, second
 * accent, evenly spaced on the same diagonal, over the mode's ground. These are
 * the values the moving version paints on its first frame, which is why the
 * swap cannot be seen.
 */
const BANDS = [
  "linear-gradient(326deg, transparent 6%, color-mix(in srgb, var(--hs-accent) 34%, transparent) 20%, transparent 34%)",
  "linear-gradient(326deg, transparent 36%, color-mix(in srgb, var(--hs-surface) 60%, transparent) 50%, transparent 64%)",
  "linear-gradient(326deg, transparent 66%, color-mix(in srgb, var(--hs-accent-2) 34%, transparent) 80%, transparent 94%)",
  "var(--hs-ground)",
].join(",");

/** The sheet of frost over the light: denser at the edges, open in the middle. */
const FROST_LIGHT =
  "linear-gradient(90deg, color-mix(in srgb, var(--hs-ground) 62%, transparent) 0%, color-mix(in srgb, var(--hs-ground) 46%, transparent) 46%, color-mix(in srgb, var(--hs-ground) 60%, transparent) 100%)";
const FROST_DARK =
  "linear-gradient(90deg, color-mix(in srgb, var(--hs-ground) 50%, transparent) 0%, color-mix(in srgb, var(--hs-ground) 34%, transparent) 46%, color-mix(in srgb, var(--hs-ground) 48%, transparent) 100%)";

export type HeroStageProps = {
  /** The headline block, rendered on the server and handed down. */
  children: ReactNode;
};

export function HeroStage({ children }: HeroStageProps) {
  const { reducedMotion } = useMode();
  const [lit, setLit] = useState(false);

  // The film calls this once it is really on the screen. It is the only way
  // the moving backdrop can ever be asked for.
  const onMediaReady = useCallback(() => {
    setLit(true);
  }, []);

  return (
    <section
      aria-labelledby="jobs-hero"
      className="relative isolate overflow-hidden rounded-hs-card border border-hs-line"
    >
      {/* 1 · the still bands, always present */}
      <div aria-hidden="true" className="absolute inset-0" style={{ background: BANDS }} />

      {/* 2 · the moving bands, once the film is up. Its own copy of the frost
             and the top highlight comes with it. */}
      {lit && !reducedMotion ? (
        <div aria-hidden="true" className="absolute inset-0">
          <GlassStreaksBackdrop demo={false} className="h-full w-full" />
        </div>
      ) : null}

      {/* 3 · the frost, so the headline never meets a raw band. The moving
             backdrop brings its own, so this is only drawn while it is not
             there — one sheet of frost at a time, never two. */}
      {lit && !reducedMotion ? null : (
        <>
          <div aria-hidden="true" className="absolute inset-0 dark:hidden" style={{ background: FROST_LIGHT }} />
          <div aria-hidden="true" className="absolute inset-0 hidden dark:block" style={{ background: FROST_DARK }} />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-px"
            style={{ background: "color-mix(in srgb, var(--hs-surface) 70%, transparent)" }}
          />
        </>
      )}

      {/* 4 · the nine objects, in the margins of the copy column */}
      <HeroIcons />

      {/* 5 · the words and the film */}
      <div className="relative z-[1] grid items-center gap-10 p-6 py-12 sm:p-10 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-12 md:py-16 lg:p-16">
        <div className="flex flex-col">{children}</div>
        <HeroMedia onReady={onMediaReady} />
      </div>
    </section>
  );
}

export default HeroStage;
