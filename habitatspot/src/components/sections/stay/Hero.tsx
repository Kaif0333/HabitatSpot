"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { LoopVideo } from "@/components/media/LoopVideo";
import { StoryVideo } from "@/components/media/StoryVideo";
import { useMode } from "@/components/mode/ModeProvider";
import { gsap, gsapTargets, useSceneGSAP } from "@/lib/gsap";
import { MOTION_DISTANCE } from "@/lib/motion";

import { HERO, SEARCH } from "./copy";

/**
 * The Stay hero, and the one piece of choreography on this page.
 *
 * Plain English, because this is the file a founder would point at and ask
 * "why does the page do that?":
 *
 *  - The film is the Stay hero story: an empty room at dawn builds itself, and
 *    the light turns golden. It plays ONCE and then holds its last frame. Its
 *    first frame is a picture the server sends, so the page is the right shape
 *    and the right colour before a single line of code has run.
 *  - The headline arrives when the film is about a third through (playhead
 *    0.35), one line at a time, rising out of its own line box as though it
 *    were being set in type. It is a mask reveal, never a block fade.
 *  - The search panel rises on a short spring at playhead 0.70 — deliberately
 *    the moment the light turns golden. That is the moment the page becomes
 *    usable, and the movement says so.
 *  - When the story ends, the quieter curtain loop cross-fades in over the held
 *    frame at forty per cent, so the room keeps breathing without the story
 *    ever starting again. Two films on the page, which is the limit, and only
 *    ever one of them playing.
 *
 * Four things this file is careful about:
 *
 *  1. **The words are in the page the server sent.** Nothing is hidden in the
 *     markup. The hiding is done by the animation code on the first frame it
 *     runs, so with scripting switched off — or while the page is still
 *     arriving — the headline and the search box are simply there and readable,
 *     and a search engine sees every sentence.
 *  2. **Nothing waits forever.** If the browser refuses to play the film, or
 *     the file cannot be decoded, the player still reports that the story
 *     ended, and that is when the headline and the panel appear at once.
 *  3. **The hidden panel is properly hidden, and never in the way.** While it
 *     waits it is taken out of the keyboard order rather than left invisible
 *     but reachable, which is the thing that traps somebody using a keyboard.
 *     And it does not make anybody sit through nine seconds of film: the first
 *     scroll, key press or touch brings it up at once, with the same movement.
 *  4. **Reduced motion is a designed version, not a disabled one.** The mid
 *     still of the same shot — the furnished room, which is where the story was
 *     going — becomes the hero, the headline and the panel are simply there,
 *     and the second film is never fetched at all.
 */

/** Where in the film each thing happens, as a fraction of its length. */
const AT = {
  /** The headline begins to set itself. */
  headline: 0.35,
  /** The search panel rises. */
  panel: 0.7,
} as const;

/** How much of the film has to be on screen before it starts. */
const START_WHEN_VISIBLE = 0.35;

/** How far the second film comes up: forty per cent, and no further. */
const LOOP_OPACITY = 0.4;

export type StayHeroProps = {
  /**
   * The search panel, built on the server so the boxes open filled in and the
   * currency is right on the very first paint. It is handed in rather than
   * imported, so this file — which runs in the browser — never has to know how
   * a visitor's region is read.
   */
  searchPanel: ReactNode;
};

export function StayHero({ searchPanel }: StayHeroProps) {
  const { reducedMotion } = useMode();
  const root = useRef<HTMLDivElement>(null);
  const [storyEnded, setStoryEnded] = useState(false);
  /** One frame after the second film is on the page, it is faded up. */
  const [loopUp, setLoopUp] = useState(false);

  /**
   * The two moments, as functions the film can call. They are made inside the
   * animation scene — so GSAP tears them down with everything else — and left
   * here for the player's progress callback to reach.
   */
  const cues = useRef<{ headline: () => void; panel: () => void } | null>(null);

  useSceneGSAP(
    ({ tokens, still }) => {
      const host = root.current;
      if (!host || still) return;

      const lines = gsapTargets(Array.from(host.querySelectorAll<HTMLElement>("[data-hero-line]")));
      const panel = gsapTargets(host.querySelector<HTMLElement>("[data-hero-panel]"));

      // The starting position is set here rather than written into the markup,
      // so the page reads correctly with no scripting at all. `autoAlpha` is
      // opacity plus hidden-ness: the panel keeps its space on the page, but it
      // is out of the keyboard order until it arrives.
      gsap.set(lines, { yPercent: 110 });
      gsap.set(panel, { autoAlpha: 0, y: MOTION_DISTANCE.md });

      let headlineRun = false;
      let panelRun = false;

      /** The headline sets itself, one line at a time. */
      const showHeadline = () => {
        if (headlineRun) return;
        headlineRun = true;
        // One line after the other, the slow step apart: the second starts as
        // the first is settling, which is how set type reads.
        gsap.to(lines, {
          yPercent: 0,
          duration: tokens.slow,
          ease: "power3.out",
          stagger: tokens.slow,
        });
      };

      /** The search panel rises. */
      const showPanel = () => {
        if (panelRun) return;
        panelRun = true;
        gsap.to(panel, {
          autoAlpha: 1,
          y: 0,
          duration: tokens.slow,
          // A short spring with almost no bounce: the interface feel, not the
          // mascot feel.
          ease: "back.out(1.1)",
        });
      };

      cues.current = { headline: showHeadline, panel: showPanel };

      /**
       * The film is nine seconds long, so the panel would otherwise be waiting
       * for about six of them. Anybody who does anything at all — scrolls,
       * presses a key, puts a finger on the screen — has told us they are ready
       * to use the page, and the panel arrives at once, with the same movement.
       * Nobody is ever kept waiting on a film for a search box.
       */
      const INTENT = ["keydown", "pointerdown", "scroll"] as const;
      /** Stop listening, whether that is because it happened or because we left. */
      const stopListening = () => {
        for (const name of INTENT) window.removeEventListener(name, onIntent);
      };
      // Once is enough. The listeners are taken off the moment they have done
      // their job, so nothing of ours is left sitting on the scroll path for
      // the rest of the visit.
      function onIntent() {
        stopListening();
        showHeadline();
        showPanel();
      }
      for (const name of INTENT) {
        window.addEventListener(name, onIntent, { passive: true });
      }

      return () => {
        stopListening();
        cues.current = null;
      };
    },
    { scope: root },
  );

  /** The film's playhead, at most once a frame. */
  const onProgress = useCallback((time: number, duration: number) => {
    const played = duration > 0 ? time / duration : 0;
    if (played >= AT.headline) cues.current?.headline();
    if (played >= AT.panel) cues.current?.panel();
  }, []);

  /** The end of the story — including the ends that never began. */
  const onEnded = useCallback(() => {
    cues.current?.headline();
    cues.current?.panel();
    setStoryEnded(true);
  }, []);

  // The second film starts at nothing and is faded up on the next frame, so the
  // browser has a value to move away from and the crossfade actually happens.
  useEffect(() => {
    if (!storyEnded || reducedMotion) return;
    const frame = requestAnimationFrame(() => setLoopUp(true));
    return () => cancelAnimationFrame(frame);
  }, [storyEnded, reducedMotion]);

  return (
    <div ref={root} className="flex flex-col gap-hs-section">
      <section aria-labelledby="stay-hero-heading" className="flex flex-col gap-8 lg:gap-12">
        <div className="flex flex-col gap-5">
          <p className="text-xs leading-[1.3] font-medium tracking-[0.08em] text-hs-accent-ink uppercase">
            {HERO.overline}
          </p>
          <h1
            id="stay-hero-heading"
            className="hs-display max-w-[15ch] text-[40px] leading-[1.02] font-bold tracking-[-0.02em] text-hs-ink md:text-[56px] lg:text-[72px]"
          >
            {HERO.headlineLines.map((line, index) => (
              // Each line sits in its own box with the overflow clipped, so the
              // line inside can start below its own baseline and rise into view.
              <span key={line} className="block overflow-hidden pb-[0.06em]">
                <span data-hero-line className="block">
                  {line}
                  {index < HERO.headlineLines.length - 1 ? " " : null}
                </span>
              </span>
            ))}
          </h1>
          <p className="max-w-hs-prose text-lg leading-[1.5] text-hs-ink-2 md:text-xl">{HERO.lead}</p>
        </div>

        <div className="relative overflow-hidden rounded-hs-card bg-hs-ground-2 shadow-hs-rest">
          <StoryVideo
            base="/media/stay/hero-story"
            mobileBase="/media/stay/hero-story-9x16"
            midStill="/assets/stay/hero/stay-hero-mid-16x9.webp"
            midStillMobile="/assets/stay/hero/stay-hero-mid-9x16.webp"
            ratio="16/9"
            sizes="(min-width: 1440px) 1376px, 100vw"
            alt={HERO.filmAlt}
            startWhenVisible={START_WHEN_VISIBLE}
            onProgress={onProgress}
            onEnded={onEnded}
          />

          {/* The second film. It is only put on the page once the story has
              finished, so the two are never fetched at the same moment and are
              never playing at the same moment. Under reduced motion it is never
              put on the page at all. */}
          {storyEnded && !reducedMotion ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 ease-hs-out hs-dur-slow transition-opacity"
              style={{ opacity: loopUp ? LOOP_OPACITY : 0 }}
            >
              <LoopVideo
                base="/media/stay/curtain-loop"
                mobileBase="/media/stay/curtain-loop-9x16"
                ratio="16/9"
                sizes="(min-width: 1440px) 1376px, 100vw"
                className="h-full w-full"
              />
            </div>
          ) : null}

          {/* The mode's own wash over the footage, so the film belongs to Stay
              rather than sitting on the page as a stock clip. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-hs-tint-video" />
        </div>
      </section>

      <section aria-labelledby="stay-search-heading" data-hero-panel>
        <h2 id="stay-search-heading" className="sr-only">
          {SEARCH.heading}
        </h2>
        {searchPanel}
      </section>
    </div>
  );
}

export default StayHero;
