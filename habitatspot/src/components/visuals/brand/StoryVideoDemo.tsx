"use client";

import { useCallback, useRef, useState } from "react";
import { StoryVideo, type StoryVideoHandle } from "@/components/media/StoryVideo";

/**
 * Gallery demo: the Stay hero story through StoryVideo, with a read-out of the
 * playhead underneath so the founder can see the one thing that makes this
 * different from a loop — it runs once, reports where it is, and stops.
 *
 * The paths are written out by hand on purpose: these media folders are
 * prepared later, and the demo must not fail to build because a manifest.json
 * does not exist yet. Until they do exist the video cannot load, the poster
 * stays, and "story ended" appears straight away — which is exactly the
 * behaviour a page depending on the story needs.
 */
export function StoryVideoDemo() {
  const replayRef = useRef<StoryVideoHandle>(null);
  const [percent, setPercent] = useState(0);
  const [ended, setEnded] = useState(false);

  const handleProgress = useCallback((t: number, duration: number) => {
    const next = duration > 0 ? Math.min(100, Math.round((t / duration) * 100)) : 0;
    setPercent((p) => (p === next ? p : next));
  }, []);

  const handleEnded = useCallback(() => {
    setPercent(100);
    setEnded(true);
  }, []);

  return (
    <div className="w-full max-w-[860px]">
      <StoryVideo
        base="/media/stay/hero-story"
        mobileBase="/media/stay/hero-story-9x16"
        midStill="/assets/stay/hero/stay-hero-mid-16x9.webp"
        ratio="16/9"
        sizes="(min-width: 640px) 860px, 100vw"
        alt="An empty room at dawn fills with furniture and warms into golden-hour light."
        className="rounded-[14px]"
        replayRef={replayRef}
        onProgress={handleProgress}
        onEnded={handleEnded}
      />

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-hs-line pt-4">
        <span className="h-1 min-w-[8rem] flex-1 overflow-hidden rounded-full bg-hs-ground-2" aria-hidden="true">
          <span
            className="block h-full origin-left rounded-full bg-hs-accent transition-transform duration-[var(--hs-dur-fast)] ease-[var(--hs-ease-out)] motion-reduce:transition-none"
            style={{ transform: `scaleX(${percent / 100})` }}
          />
        </span>
        <p className="font-mono text-[11px] text-hs-ink hs-tabular" aria-live="polite">
          {percent}% ·{" "}
          <span className={ended ? "text-hs-accent-ink" : "text-hs-muted"}>
            {ended ? "story ended" : "playing once"}
          </span>
        </p>
        <button
          type="button"
          onClick={() => {
            setEnded(false);
            setPercent(0);
            replayRef.current?.replay();
          }}
          className="h-9 rounded-full bg-hs-accent px-4 text-[12px] font-semibold text-hs-on-accent outline-none transition-[transform,box-shadow,filter] duration-[var(--hs-dur-fast)] ease-[var(--hs-ease-out)] hover:-translate-y-px hover:shadow-[0_6px_16px_-8px_rgba(27,26,23,0.35)] hover:brightness-[1.05] motion-reduce:hover:translate-y-0 active:translate-y-0 focus-visible:ring-2 focus-visible:ring-hs-accent-2 focus-visible:ring-offset-1"
        >
          Replay
        </button>
      </div>

      <p className="mt-3 font-mono text-[11px] text-hs-muted hs-tabular">
        /media/stay/hero-story (16:9) + /media/stay/hero-story-9x16 (9:16) · reduced motion shows
        /assets/stay/hero/stay-hero-mid-16x9.webp
      </p>
    </div>
  );
}

export default StoryVideoDemo;
