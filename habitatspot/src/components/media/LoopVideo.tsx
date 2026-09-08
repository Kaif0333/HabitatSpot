"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { useMode } from "@/components/mode/ModeProvider";

export type LoopVideoProps = {
  /** Folder made by scripts/video_prep.py, e.g. "/media/stay/curtain-loop" */
  base: string;
  /**
   * The tall half of a paired hero, e.g. "/media/stay/curtain-loop-9x16"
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
};

type Variant = "desktop" | "mobile";
type State = "poster" | "ready" | "playing";

/** null on the server and during hydration, then "mobile" or "desktop"; follows resizes. */
function useVariant(maxWidth: number): Variant | null {
  const query = `(max-width: ${maxWidth}px)`;
  const subscribe = useCallback(
    (cb: () => void) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    [query],
  );
  const read = useCallback(() => (window.matchMedia(query).matches ? "mobile" : "desktop") as Variant, [query]);
  return useSyncExternalStore(subscribe, read, () => null);
}

/**
 * Autoplaying, silent, looping hero video with a poster underneath.
 *
 * - The poster (webp, responsive) is server-rendered, so something is on screen
 *   before any script runs. With a `mobileBase`, a <picture> source hands phones
 *   the 9:16 poster on the first paint, before any script runs.
 * - After mount we pick desktop or mobile files, then offer AV1 first and H.264
 *   second; the browser takes the first it can decode. With a `mobileBase` the
 *   phone files come from the paired 9:16 folder, so one component serves both
 *   shapes of a hero.
 * - Plays only while at least 20% is on screen; pauses when scrolled away.
 * - If play() is refused (data saver, low power, autoplay policy) or the file
 *   fails, the video stays invisible and the poster simply remains.
 * - Under reduced motion no video source is rendered at all: the poster is the
 *   hero. Nothing downloads, nothing moves.
 */
export function LoopVideo({
  base,
  mobileBase,
  ratio = "16/9",
  mobileRatio,
  className,
  mobileMaxWidth = 640,
  sizes = "100vw",
  alt = "",
  style,
}: LoopVideoProps) {
  const { reducedMotion } = useMode();
  const videoRef = useRef<HTMLVideoElement>(null);
  const variant = useVariant(mobileMaxWidth);
  const [state, setState] = useState<State>("poster");

  const showVideo = variant !== null && !reducedMotion;

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !showVideo) return;
    // React does not serialise `muted` into markup; set it on the element so
    // autoplay policies treat this as a silent video.
    v.muted = true;
    v.defaultMuted = true;

    let cancelled = false;
    const tryPlay = () => {
      const p = v.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          if (!cancelled) setState("poster");
        });
      }
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (entry.isIntersecting) tryPlay();
        else v.pause();
      },
      { threshold: 0.2 },
    );
    io.observe(v);
    return () => {
      cancelled = true;
      io.disconnect();
      v.pause();
    };
  }, [showVideo, variant]);

  // On a phone with a paired 9:16 folder, every file comes from that folder.
  const folder = variant === "mobile" && mobileBase ? mobileBase : base;
  const poster = `${base}/poster.webp`;
  const posterMobile = `${folder}/poster-mobile.webp`;
  const boxRatio = variant === "mobile" && mobileBase ? (mobileRatio ?? "9/16") : ratio;

  return (
    <div
      className={`relative overflow-hidden bg-hs-ground-2 ${className ?? ""}`}
      style={{ aspectRatio: boxRatio, ...style }}
      data-loop-video={state}
    >
      {/* Poster: always present, responsive, decorative unless `alt` is given. */}
      <picture>
        {mobileBase && (
          <source
            media={`(max-width: ${mobileMaxWidth}px)`}
            srcSet={`${mobileBase}/poster-mobile.webp 640w, ${mobileBase}/poster.webp 1280w`}
            sizes={sizes}
          />
        )}
        {/* A plain <img>, not next/image: poster.webp is already sized and compressed by scripts/video_prep.py. */}
        <img
          src={poster}
          srcSet={`${base}/poster-mobile.webp 640w, ${poster} 1280w`}
          sizes={sizes}
          alt={alt}
          aria-hidden={alt === "" ? true : undefined}
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
        />
      </picture>
      {showVideo && (
        <video
          key={`${folder}-${variant}`}
          ref={videoRef}
          autoPlay
          muted
          playsInline
          loop
          preload="metadata"
          poster={variant === "mobile" ? posterMobile : poster}
          aria-hidden="true"
          tabIndex={-1}
          onPlaying={() => setState("playing")}
          onLoadedData={() => setState((s) => (s === "poster" ? "ready" : s))}
          onError={() => setState("poster")}
          className="absolute inset-0 h-full w-full object-cover transition-opacity duration-[var(--hs-dur-slow)] ease-[var(--hs-ease-out)]"
          style={{ opacity: state === "playing" ? 1 : 0 }}
        >
          <source src={`${folder}/${variant}.av1.mp4`} type='video/mp4; codecs="av01.0.05M.08"' />
          <source src={`${folder}/${variant}.mp4`} type="video/mp4" />
        </video>
      )}
    </div>
  );
}

export default LoopVideo;
