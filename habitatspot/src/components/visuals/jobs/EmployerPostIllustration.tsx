"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, type Variants } from "motion/react";
import { useMode } from "@/components/mode/ModeProvider";

/**
 * Employer-side "post a job" illustration.
 * Three clay job cards (rounded tiles, one accent band, two raised blank bars; no text
 * inside the SVG) rise into a neat stepped stack with a Motion stagger; the universal
 * briefcase icon lands on top, and a small "Live" pill (real text) confirms the post.
 * No glass panel. Reduced motion shows the finished stack.
 */

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 48 },
  shown: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 220, damping: 26, delay: 0.12 * i },
  }),
};

const spring = { type: "spring", stiffness: 400, damping: 30 } as const;

function Card({ x, y, fill, i, accent }: { x: number; y: number; fill: string; i: number; accent?: boolean }) {
  return (
    <motion.g custom={i} variants={cardVariants} style={{ transformBox: "fill-box" }}>
      <rect x={x} y={y} width="300" height="150" rx="28" fill={fill} stroke="var(--hs-line)" strokeWidth="2" />
      {accent && <rect x={x + 24} y={y + 26} width="66" height="14" rx="7" fill="var(--hs-accent)" />}
      <rect x={x + 24} y={y + 62} width="196" height="16" rx="8" fill="var(--hs-line)" />
      <rect x={x + 24} y={y + 96} width="136" height="16" rx="8" fill="var(--hs-line)" />
    </motion.g>
  );
}

export function EmployerPostIllustration({ demo = true, className = "" }: { demo?: boolean; className?: string }) {
  const { reducedMotion } = useMode();
  const [run, setRun] = useState(0);
  const initial = reducedMotion ? false : "hidden";

  return (
    <div className={`flex flex-col items-center gap-5 ${className}`}>
      <div key={run} className="relative w-[min(78vw,380px)]">
        <motion.svg
          viewBox="0 0 440 360"
          className="block h-auto w-full"
          aria-hidden="true"
          initial={initial}
          animate="shown"
          style={{ filter: "drop-shadow(0 2px 2px rgba(27,26,23,0.06)) drop-shadow(0 18px 24px rgba(27,26,23,0.14))" }}
        >
          <Card x={40} y={190} fill="var(--hs-ground-2)" i={0} />
          <Card x={70} y={130} fill="var(--hs-ground)" i={1} />
          <Card x={100} y={70} fill="var(--hs-surface)" i={2} accent />
        </motion.svg>

        {/* briefcase rests on the top card's right shoulder */}
        <motion.div
          className="absolute left-[68%] top-[2%] w-[27%]"
          initial={reducedMotion ? false : { opacity: 0, y: 28, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 220, damping: 22, delay: reducedMotion ? 0 : 0.5 }}
        >
          <Image
            src="/assets/icons/shared-icon-briefcase-256.webp"
            alt=""
            width={112}
            height={112}
            draggable={false}
            className="size-full select-none"
            style={{ filter: "drop-shadow(0 2px 2px rgba(27,26,23,0.10)) drop-shadow(0 10px 14px rgba(27,26,23,0.18))" }}
          />
        </motion.div>

        {/* Live pill: real text, on the top card's leading edge */}
        <motion.div
          className="absolute left-[19%] top-[13%] inline-flex items-center gap-1.5 rounded-full border border-hs-line bg-hs-surface px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-hs-ink-2 shadow-[0_1px_2px_rgba(27,26,23,0.06)]"
          initial={reducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...spring, delay: reducedMotion ? 0 : 0.8 }}
        >
          <motion.span
            className="size-1.5 rounded-full bg-hs-accent"
            animate={reducedMotion ? undefined : { opacity: [1, 0.35, 1] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          />
          Live
        </motion.div>
      </div>

      {demo && (
        <motion.button
          type="button"
          onClick={() => setRun((n) => n + 1)}
          whileHover={reducedMotion ? undefined : { y: -1 }}
          whileTap={reducedMotion ? undefined : { scale: 0.96 }}
          transition={spring}
          className="rounded-full border border-hs-line bg-hs-surface px-4 py-1.5 text-sm font-medium text-hs-ink-2 outline-none hover:text-hs-ink focus-visible:ring-2 focus-visible:ring-hs-accent-2"
        >
          Replay
        </motion.button>
      )}
    </div>
  );
}

export default EmployerPostIllustration;
