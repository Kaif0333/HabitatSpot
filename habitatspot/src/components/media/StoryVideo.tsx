"use client";

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type Ref,
} from "react";
import { useMode } from "@/components/mode/ModeProvider";
import { useVariant } from "@/components/media/useVariant";

/** What a page can ask a running story to do. Wired through `replayRef`. */
export type StoryVideoHandle = {
  /** Play the story again from its first frame (a no-op picture under reduced motion). */
  replay: () => void;
};

export type StoryVideoProps = {
  /** Folder made by scripts/video_prep.py, e.g. "/media/stay/hero-story" */
  base: string;
  /**
   * The tall half of a paired hero, e.g. "/media/stay/hero-story-9x16"
   * (`manifest.pair.mobile`, written by `video_prep.py --pair`). When given,
   * phones take their poster and their video from that folder instead of `base`.
   */
  mobileBase?: string;
  /** CSS aspect ratio of the box, e.g. "16/9" or "9/16". */
  ratio?: string;
  /** Box ratio while the phone files are in use; defaults to "9/16" when `mobileBase` is set. */
  mobileRatio?: string;
  className?: string;
  /** Viewports at or below this width get the 640-px files. */
  mobileMaxWidth?: number;
  /** `sizes` hint for the poster image (how wide the box is on screen). */
  sizes?: string;
  /** Screen-reader description of the scene; empty means decorative. */
  alt?: string;
  style?: CSSProperties;
  /**
   * The MID still of the same shot — the furnished room, the plot in frame, the
   * desk. It is the hero for anyone who asked for reduced motion, because it is
   * where the story was going. Falls back to the poster when not given.
   */
  midStill?: string;
  /** The MID still of the 9:16 cut, used below `mobileMaxWidth`. */
  midStillMobile?: string;
  /** Fires once when the story reaches its end — including when it never ran. */
  onEnded?: () => void;
  /**
   * Playhead in seconds plus the clip's duration, at most once a frame, for
   * code that draws in step with the story (the Buy plot outline, a caption).
   */
  onProgress?: (t: number, duration: number) => void;
  /**
   * false (default): once the story has played it holds its last frame, even if
   * the visitor scrolls away and comes back. true: it starts over each time the
   * box re-enters the viewport.
   */
  restartOnReenter?: boolean;
  /** How much of the box must be on screen before the story starts. */
  startWhenVisible?: number;
  /** Imperative handle, e.g. for a page's own "Replay" button. */
  replayRef?: Ref<StoryVideoHandle>;
};

type Phase = "poster" | "playing" | "ended";

/**
 * A hero video that tells its story ONCE and then stops on the last frame.
 *
 * Where LoopVideo runs a short loop forever, this plays a beginning-to-end
 * shot — the empty room at dawn assembling itself into a furnished golden-hour
 * room, the aerial dropping from 400 m onto a plot, the dolly down a street
 * settling on a desk — and holds the ending.
 *
 * - The poster is the FIRST frame, server-rendered as a <picture> exactly like
 *   LoopVideo, so the first paint is the dawn room / the high aerial / the
 *   street, before any script runs.
 * - Nothing but metadata is fetched until the box is `startWhenVisible` on
 *   screen; then the file switches to `preload="auto"` and plays, muted and
 *   inline, with no `loop`.
 * - On `ended` the video is left exactly where it stopped: the last frame stays
 *   on screen and `onEnded` fires once.
 * - Reduced motion gets the MID still and no video element at all, and
 *   `onEnded` fires on mount so anything waiting on the story reaches its end
 *   state immediately.
 * - If autoplay is refused or the files fail, the poster simply remains and
 *   `onEnded` still fires. Nothing downstream can wait forever.
 */
export function StoryVideo({
  base,
  mobileBase,
  ratio = "16/9",
  mobileRatio,
  className,
  mobileMaxWidth = 640,
  sizes = "100vw",
  alt = "",
  style,
  midStill,
  midStillMobile,
  onEnded,
  onProgress,
  restartOnReenter = false,
  startWhenVisible = 0.35,
  replayRef,
}: StoryVideoProps) {
  const { reducedMotion } = useMode();
  const videoRef = useRef<HTMLVideoElement>(null);
  const variant = useVariant(mobileMaxWidth);

  const [phase, setPhase] = useState<Phase>("poster");
  /** The box has been on screen once, so the whole file may be fetched. */
  const [armed, setArmed] = useState(false);
  /** The video has actually painted; until then the poster underneath shows. */
  const [showFrames, setShowFrames] = useState(false);

  const showVideo = variant !== null && !reducedMotion;

  // Callbacks live in refs so a parent that re-creates them every render does
  // not restart the story.
  const onEndedRef = useRef(onEnded);
  const onProgressRef = useRef(onProgress);
  useEffect(() => {
    onEndedRef.current = onEnded;
    onProgressRef.current = onProgress;
  });

  const endedRef = useRef(false);
  const fireEnded = useCallback(() => {
    if (endedRef.current) return;
    endedRef.current = true;
    setPhase("ended");
    onEndedRef.current?.();
  }, []);

  // --- progress, one call per animation frame while the story runs ---------
  const rafRef = useRef<number | null>(null);
  const stopTicking = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);
  const startTicking = useCallback(() => {
    if (rafRef.current !== null) return;
    const step = () => {
      const v = videoRef.current;
      if (!v) {
        rafRef.current = null;
        return;
      }
      onProgressRef.current?.(v.currentTime, Number.isFinite(v.duration) ? v.duration : 0);
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  }, []);

  const attemptPlay = useCallback(
    (from?: number) => {
      const v = videoRef.current;
      if (!v) return;
      // React does not serialise `muted` into markup; set it on the element so
      // autoplay policies treat this as a silent video.
      v.muted = true;
      v.defaultMuted = true;
      if (from !== undefined && v.currentTime !== from) v.currentTime = from;
      const p = v.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          // Refused (data saver, low power, autoplay policy) or no source this
          // browser can decode. Keep the poster and let the page move on.
          setShowFrames(false);
          fireEnded();
        });
      }
    },
    [fireEnded],
  );

  // --- start when enough of the box is on screen ---------------------------
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !showVideo) return;
    v.muted = true;
    v.defaultMuted = true;

    const wanted = Math.min(Math.max(startWhenVisible, 0), 1);
    // A box taller than the window can never reach a high fraction, so the
    // threshold drops to what this box is able to show.
    const boxHeight = v.getBoundingClientRect().height;
    const winHeight = window.innerHeight || 0;
    const threshold =
      boxHeight > winHeight && winHeight > 0 ? Math.min(wanted, (winHeight / boxHeight) * 0.8) : wanted;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (!entry.isIntersecting) {
          // A story still running is paused off screen; a finished one is left
          // alone so it keeps showing its last frame.
          if (!endedRef.current) v.pause();
          return;
        }
        setArmed(true);
        if (endedRef.current) {
          if (!restartOnReenter) return; // hold the ending
          endedRef.current = false;
          attemptPlay(0);
          return;
        }
        attemptPlay(restartOnReenter && v.currentTime > 0 ? 0 : undefined);
      },
      { threshold },
    );
    io.observe(v);
    return () => {
      io.disconnect();
      stopTicking();
      v.pause();
    };
  }, [showVideo, variant, restartOnReenter, startWhenVisible, attemptPlay, stopTicking]);

  // Reduced motion: the MID still is the whole hero, and it is already the end
  // of the story, so say so at once.
  useEffect(() => {
    if (!reducedMotion) return;
    onProgressRef.current?.(1, 1);
    fireEnded();
  }, [reducedMotion, fireEnded]);

  useEffect(() => stopTicking, [stopTicking]);

  const replay = useCallback(() => {
    const v = videoRef.current;
    if (!v || reducedMotion) {
      // No video to run: the still already shows where the story ends.
      endedRef.current = false;
      onProgressRef.current?.(1, 1);
      fireEnded();
      return;
    }
    endedRef.current = false;
    setPhase("playing");
    attemptPlay(0);
  }, [attemptPlay, fireEnded, reducedMotion]);

  useImperativeHandle(replayRef, () => ({ replay }), [replay]);

  // --- file paths ----------------------------------------------------------
  // On a phone with a paired 9:16 folder, every file comes from that folder.
  const folder = variant === "mobile" && mobileBase ? mobileBase : base;
  const poster = `${base}/poster.webp`;
  const posterSrcSet = `${base}/poster-mobile.webp 640w, ${poster} 1280w`;
  const posterMobileSrcSet = mobileBase
    ? `${mobileBase}/poster-mobile.webp 640w, ${mobileBase}/poster.webp 1280w`
    : undefined;
  const boxRatio = variant === "mobile" && mobileBase ? (mobileRatio ?? "9/16") : ratio;

  // Reduced motion swaps the first frame for the MID still. Everyone else keeps
  // the first frame, which is what the video opens on.
  const stillOnly = reducedMotion && Boolean(midStill);
  const stillSrc = stillOnly ? (midStill as string) : poster;
  const stillSrcSet = stillOnly ? undefined : posterSrcSet;
  const stillMobileSrcSet = reducedMotion
    ? (midStillMobile ?? (stillOnly ? undefined : posterMobileSrcSet))
    : posterMobileSrcSet;

  return (
    <div
      className={`relative overflow-hidden bg-hs-ground-2 ${className ?? ""}`}
      style={{ aspectRatio: boxRatio, ...style }}
      data-story-video={phase}
    >
      {/* First frame (or, under reduced motion, the MID still): always present,
          responsive, decorative unless `alt` is given. */}
      <picture>
        {stillMobileSrcSet && (
          <source media={`(max-width: ${mobileMaxWidth}px)`} srcSet={stillMobileSrcSet} sizes={sizes} />
        )}
        {/* A plain <img>, not next/image: these files are already sized and compressed. */}
        <img
          src={stillSrc}
          srcSet={stillSrcSet}
          sizes={sizes}
          alt={alt}
          aria-hidden={alt === "" ? true : undefined}
          decoding="async"
          // The first frame is the largest thing on a hero page, so it is
          // fetched ahead of everything else; the film waits for it.
          fetchPriority="high"
          loading="eager"
          className="absolute inset-0 h-full w-full object-cover"
        />
      </picture>
      {showVideo && (
        <video
          key={`${folder}-${variant}`}
          ref={videoRef}
          muted
          playsInline
          loop={false}
          preload={armed ? "auto" : "metadata"}
          poster={variant === "mobile" ? `${folder}/poster-mobile.webp` : poster}
          aria-hidden="true"
          tabIndex={-1}
          onLoadedMetadata={() => {
            const v = videoRef.current;
            if (!v || !endedRef.current || restartOnReenter || !Number.isFinite(v.duration)) return;
            // A resize swapped in the other cut after the story had finished:
            // jump to its end so the box keeps showing the ending.
            v.currentTime = Math.max(0, v.duration - 0.05);
            setShowFrames(true);
          }}
          onPlaying={() => {
            setShowFrames(true);
            setPhase("playing");
            startTicking();
          }}
          onPause={stopTicking}
          onEnded={() => {
            stopTicking();
            const v = videoRef.current;
            const d = v && Number.isFinite(v.duration) ? v.duration : 0;
            onProgressRef.current?.(d, d);
            // Deliberately no pause, no rewind, no hiding: the last frame is
            // the hero from here on.
            setShowFrames(true);
            fireEnded();
          }}
          onError={() => {
            setShowFrames(false);
            fireEnded();
          }}
          className="absolute inset-0 h-full w-full object-cover transition-opacity duration-[var(--hs-dur-slow)] ease-[var(--hs-ease-out)]"
          style={{ opacity: showFrames ? 1 : 0 }}
        >
          <source src={`${folder}/${variant}.av1.mp4`} type='video/mp4; codecs="av01.0.05M.08"' />
          <source src={`${folder}/${variant}.mp4`} type="video/mp4" />
        </video>
      )}
    </div>
  );
}

export default StoryVideo;
