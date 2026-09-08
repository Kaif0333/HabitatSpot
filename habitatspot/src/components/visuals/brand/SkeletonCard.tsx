"use client";

import { useMode } from "@/components/mode/ModeProvider";
import { NoPhotoCard, type NoPhotoKind } from "@/components/visuals/svg/NoPhotoCard";
import { cn } from "@/lib/utils";

export type SkeletonCardProps = {
  className?: string;
  /** Turn the shimmer off (also happens automatically under reduced motion). */
  still?: boolean;
  /** Draw the mode's no-photo tile inside the image block, so the layout never jumps. */
  placeholder?: NoPhotoKind;
  /** Drop the loading announcement — for a second, decorative copy of the card. */
  silent?: boolean;
};

/**
 * Listing-card skeleton: 4:5 photo block, three text bars, one chip.
 * Blocks are --hs-skeleton on a --hs-surface card, so they stay legible in dark theme.
 * Concentric radii come from the tokens: card 24, photo 16, bars 6.
 * One shimmer band crosses the whole card: every block runs the same 1.6 s keyframe
 * from the same origin, so the highlight reads as a single sweep, not four.
 */
export function SkeletonCard({ className, still, placeholder, silent }: SkeletonCardProps) {
  const { reducedMotion } = useMode();
  const animate = !still && !reducedMotion;
  const block = `hs-skel-block ${animate ? "hs-skel-shimmer" : ""}`;

  return (
    <div
      role={silent ? undefined : "status"}
      aria-label={silent ? undefined : "Loading listing"}
      aria-busy={silent ? undefined : "true"}
      aria-hidden={silent ? true : undefined}
      className={cn(
        "w-[240px] rounded-[var(--hs-radius-card)] border border-hs-line bg-hs-surface p-2",
        className,
      )}
      style={{ boxShadow: "0 1px 2px rgba(27,26,23,0.04), 0 10px 30px -18px rgba(27,26,23,0.18)" }}
    >
      <style href="hs-skeleton" precedence="default">{`
        .hs-skel-block { --hs-skel-span: 240px; background: var(--hs-skeleton); position: relative; overflow: hidden; }
        .hs-skel-block::after {
          content: ""; position: absolute; inset: 0; pointer-events: none;
          background-image: linear-gradient(100deg, transparent 20%, var(--hs-skeleton-hi) 50%, transparent 80%);
          background-repeat: no-repeat;
          background-size: var(--hs-skel-span) 100%;
          background-position: calc(var(--hs-skel-span) * -1) 0;
        }
        .hs-skel-shimmer::after { animation: hs-skel-sweep 1.6s linear infinite; }
        @keyframes hs-skel-sweep {
          from { background-position: calc(var(--hs-skel-span) * -1) 0; }
          to { background-position: var(--hs-skel-span) 0; }
        }
        @media (prefers-reduced-motion: reduce) { .hs-skel-shimmer::after { animation: none; } }
      `}</style>
      <div className={`${block} aspect-[4/5] w-full rounded-[var(--hs-radius-photo)]`}>
        {placeholder && (
          <div aria-hidden="true" className="absolute inset-0">
            {/* The block clips to --hs-radius-photo, so the tile needs no radius of its own. */}
            <NoPhotoCard kind={placeholder} ratio="4/5" className="absolute inset-0 h-full" />
          </div>
        )}
      </div>
      <div className="space-y-2.5 px-2 pb-2 pt-3">
        <div className={`${block} h-3.5 w-[78%] rounded-[var(--hs-radius-bar)]`} />
        <div className={`${block} h-3 w-[56%] rounded-[var(--hs-radius-bar)]`} />
        <div className={`${block} h-3 w-[40%] rounded-[var(--hs-radius-bar)]`} />
        <div className="pt-1">
          <div className={`${block} h-6 w-[38%] rounded-[var(--hs-radius-pill)]`} />
        </div>
      </div>
      {!silent && <span className="sr-only">Loading</span>}
    </div>
  );
}

/** Gallery demo: one shimmering card beside one static card (what reduced-motion users see). */
export function SkeletonCardDemo() {
  const { mode } = useMode();
  return (
    <div className="flex flex-wrap items-start justify-center gap-6">
      <SkeletonCard placeholder={mode} />
      {/* Silent: a screen reader should hear one "Loading", not two. */}
      <SkeletonCard still silent placeholder={mode} className="hidden sm:block" />
    </div>
  );
}

export default SkeletonCardDemo;
