"use client";

import { useMode } from "@/components/mode/ModeProvider";

export type SkeletonCardProps = {
  className?: string;
  /** Turn the shimmer off (also happens automatically under reduced motion). */
  still?: boolean;
};

/**
 * Listing-card skeleton: 4:5 photo block, three text bars, one chip.
 * Blocks are --hs-ground-2 on a --hs-surface card, so they never go grey-on-grey.
 * Concentric radii: card 24, photo 16, bars 6. Shimmer = moving highlight, 1.6s loop.
 */
export function SkeletonCard({ className, still }: SkeletonCardProps) {
  const { reducedMotion } = useMode();
  const animate = !still && !reducedMotion;
  const block = `hs-skel-block ${animate ? "hs-skel-shimmer" : ""}`;

  return (
    <div
      role="status"
      aria-label="Loading listing"
      aria-busy="true"
      className={`w-[240px] rounded-[24px] border border-hs-line bg-hs-surface p-2 ${className ?? ""}`}
      style={{ boxShadow: "0 1px 2px rgba(27,26,23,0.04), 0 10px 30px -18px rgba(27,26,23,0.18)" }}
    >
      <style href="hs-skeleton" precedence="default">{`
        .hs-skel-block { background: var(--hs-ground-2); position: relative; overflow: hidden; }
        .hs-skel-shimmer::after {
          content: ""; position: absolute; inset: 0;
          background: linear-gradient(100deg, transparent 20%, var(--hs-surface) 50%, transparent 80%);
          opacity: 0.55;
          transform: translateX(-100%);
          animation: hs-skel-sweep 1.6s linear infinite;
        }
        @keyframes hs-skel-sweep { to { transform: translateX(100%); } }
        @media (prefers-reduced-motion: reduce) { .hs-skel-shimmer::after { animation: none; opacity: 0; } }
      `}</style>
      <div className={`${block} aspect-[4/5] w-full rounded-[16px]`} />
      <div className="space-y-2.5 px-2 pb-2 pt-3">
        <div className={`${block} h-3.5 w-[78%] rounded-[6px]`} />
        <div className={`${block} h-3 w-[56%] rounded-[6px]`} />
        <div className={`${block} h-3 w-[40%] rounded-[6px]`} />
        <div className="pt-1">
          <div className={`${block} h-6 w-[38%] rounded-full`} />
        </div>
      </div>
      <span className="sr-only">Loading</span>
    </div>
  );
}

/** Gallery demo: one shimmering card beside one static card (what reduced-motion users see). */
export function SkeletonCardDemo() {
  return (
    <div className="flex flex-wrap items-start justify-center gap-6">
      <SkeletonCard />
      <SkeletonCard still className="hidden sm:block" />
    </div>
  );
}

export default SkeletonCardDemo;
