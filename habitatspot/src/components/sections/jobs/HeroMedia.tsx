"use client";

import { useCallback, useRef } from "react";
import { StoryVideo } from "@/components/media/StoryVideo";
import { useVariant } from "@/components/media/useVariant";
import { useMode } from "@/components/mode/ModeProvider";
import { gsap, gsapTargetsIn, useSceneGSAP } from "@/lib/gsap";
import { HERO_COPY } from "./copy";

/**
 * The hero film — and what a phone gets instead of it.
 *
 * Plain English:
 *
 *  - On a screen 640 pixels wide or more the Jobs hero story plays: the camera
 *    runs down the miniature street once, and then holds its last frame for as
 *    long as the page is open. It never loops. The first frame is painted by
 *    the server, so the street is on the screen before any video has loaded.
 *  - **On a phone there is no film at all.** The story was shot wide, and the
 *    tall cut of it was never made. Rather than crop a moving shot into a
 *    letterbox — or, worse, make a phone download a wide video to show a
 *    sliver of it — a phone gets the tall first frame with a slow push in, in
 *    code: the same move the camera makes, done to a still. It takes the same
 *    time as the film does on a desktop, so the two cuts feel like one shot.
 *  - Anyone who has asked for reduced motion gets the MID still of the same
 *    shot instead: the point the story was travelling toward, held still. The
 *    hero is not missing, it is simply calm.
 *  - When the FILM is running, this tells the page (`onReady`). The hero
 *    backdrop waits for that before it starts the moving version of itself, so
 *    the film and the backdrop are never loading at the same time — and a
 *    phone, which has no film, keeps the painted bands and never asks for 3D
 *    at all.
 */

/** Where the prepared story files live (made by `scripts/video_prep.py`). */
const STORY = "/media/jobs/hero-story";

/**
 * The wide first frame is the film's OWN poster, at the two sizes the film was
 * prepared in, described exactly as the player describes it. That is on
 * purpose: the picture the server paints and the picture the player would ask
 * for are then the same file, so a wide screen downloads the opening frame
 * once rather than twice, and the swap from still to film cannot flicker.
 */
const FIRST_WIDE = `${STORY}/poster.webp`;
const FIRST_WIDE_SET = `${STORY}/poster-mobile.webp 640w, ${FIRST_WIDE} 1280w`;
/** How wide the box really is, so the browser picks the smaller file when it can. */
const BOX_SIZES = "(min-width: 1024px) 46vw, 92vw";

/** The tall first frame. There is no tall film, so on a phone this IS the hero. */
const FIRST_TALL = "/assets/jobs/hero/jobs-hero-first-9x16.webp";
/** The mid stills — where the story was going. The hero under reduced motion. */
const MID_WIDE = "/assets/jobs/hero/jobs-hero-mid-16x9.webp";
const MID_TALL = "/assets/jobs/hero/jobs-hero-mid-9x16.webp";

/**
 * The width at which the wide cut takes over. It is the `sm` breakpoint, so the
 * box shape below and the file this component picks always change together.
 */
const WIDE_FROM = 640;

/**
 * How long the phone's push takes, in seconds.
 *
 * This is not an interface speed and it does not belong in the motion tokens:
 * it is the length of the film itself, read from
 * `public/media/jobs/hero-story/manifest.json`, so the still on a phone and the
 * shot on a desktop finish at the same moment.
 */
const PUSH_SECONDS = 10.04;

export type HeroMediaProps = {
  /** Called once the hero picture is really on the screen. */
  onReady?: () => void;
  className?: string;
};

export function HeroMedia({ onReady, className = "" }: HeroMediaProps) {
  const { reducedMotion } = useMode();
  // null on the server and for the first paint, so the markup the server sent
  // and the markup the browser first draws are the same.
  const variant = useVariant(WIDE_FROM - 1);
  const wide = variant === "desktop";

  const box = useRef<HTMLDivElement>(null);
  const told = useRef(false);

  /**
   * Say "the film is up" exactly once.
   *
   * Only the film ever says it. That has two consequences, both deliberate:
   * under reduced motion it is never said, and on a phone — where there is no
   * film — it is never said either. So the moving backdrop is only ever asked
   * for beside a running film on a wide screen, and a phone keeps the painted
   * bands, which is one less thing competing for a small connection.
   */
  const ready = useCallback(() => {
    if (told.current || reducedMotion) return;
    told.current = true;
    onReady?.();
  }, [onReady, reducedMotion]);

  // The phone's push: a slow move in on the still, started when the hero is on
  // the screen and run once. Nothing at all under reduced motion.
  useSceneGSAP(
    ({ still }) => {
      const host = box.current;
      if (!host || wide) return;
      const [image] = gsapTargetsIn<HTMLElement>(host, "[data-hs-push]");
      if (!image) return;
      if (still) {
        gsap.set(image, { scale: 1 });
        return;
      }
      gsap.fromTo(
        image,
        { scale: 1 },
        {
          scale: 1.08,
          duration: PUSH_SECONDS,
          ease: "power1.inOut",
          scrollTrigger: { trigger: host, start: "top 90%", once: true },
        },
      );
    },
    { scope: box, dependencies: [wide] },
  );

  return (
    // On a phone the box is a 4:5 picture at the full width of the card's
    // inside, so it sits square under the words with no dead column beside
    // it. (An earlier version held the tall still to half the screen's
    // height, which shrank it to a narrow strip pushed against one edge.)
    // The tall first frame is cut to the box, not squashed, and the cut is
    // taken from its middle, which is where the street is. From the `sm`
    // breakpoint it is the wide 16:9 film box, at whatever height its column
    // gives it.
    <div
      ref={box}
      className={`relative aspect-[4/5] w-full overflow-hidden rounded-hs-photo bg-hs-ground-2 sm:aspect-video ${className}`}
    >
      {/*
        The still underneath everything: the tall first frame on a phone, the
        wide one above the breakpoint, chosen by the browser with no script at
        all. This is what a visitor sees before — and instead of — the film.
      */}
      <picture>
        <source
          media={`(min-width: ${WIDE_FROM}px)`}
          srcSet={reducedMotion ? MID_WIDE : FIRST_WIDE_SET}
          sizes={reducedMotion ? undefined : BOX_SIZES}
        />
        {/* A plain <img>: these files are already sized and compressed. */}
        <img
          data-hs-push
          src={reducedMotion ? MID_TALL : FIRST_TALL}
          alt={HERO_COPY.mediaAlt}
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover will-change-transform"
        />
      </picture>

      {/* Above the breakpoint the story itself is laid over that still. It
          plays once, holds its last frame, and is never mounted on a phone. */}
      {wide ? (
        <div className="absolute inset-0">
          <StoryVideo
            base={STORY}
            ratio="16/9"
            midStill={MID_WIDE}
            alt=""
            sizes={BOX_SIZES}
            className="h-full w-full"
            style={{ aspectRatio: "auto" }}
            onProgress={ready}
            onEnded={ready}
          />
        </div>
      ) : null}
    </div>
  );
}

export default HeroMedia;
