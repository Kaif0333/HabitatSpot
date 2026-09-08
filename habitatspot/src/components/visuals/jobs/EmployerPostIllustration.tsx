"use client";

import { useId, useState } from "react";
import Image from "next/image";
import { motion, type Variants } from "motion/react";
import { useMode } from "@/components/mode/ModeProvider";
import { ClayDefs, useClayIds, type ClayIds } from "@/components/visuals/svg/ClayDefs";

/**
 * Employer-side "post a job" illustration.
 * Three clay job cards (rounded tiles, one accent band, two raised blank bars; no
 * text inside the SVG) rise into a neat stepped stack when the section comes into
 * view; a plump violet plus-sign then rises out of the top card, the universal
 * briefcase sits beside the stack with its clasp recoloured to the mode accent,
 * and a small "Live" pill (real text) confirms the post. No glass panel.
 * Reduced motion shows the finished stack with the plus already raised.
 *
 * Two slots, both real: 16x9 puts the briefcase beside the stack, 4x5 stacks the
 * column.
 */

// Radii: at the drawn scale these land on --hs-radius-card (24px) and
// --hs-radius-bar (6px), which is the family the stopwatch and the badges use.
const R_CARD = 28;
const R_BAR = 8;
// The shared clay values are quoted for a 512-unit viewBox; this scene is drawn
// in 440 x 360 with 16-unit bars, so the light is scaled down to match.
const CLAY_SCALE = 0.12;

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 48 },
  shown: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 220, damping: 26, delay: 0.12 * i },
  }),
};

// The plus rises out of the top card once the cards have settled.
const plusVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  shown: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 220, damping: 24, delay: 0.5 } },
};

const caseVariants: Variants = {
  hidden: { opacity: 0, y: 28, scale: 0.92 },
  shown: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 220, damping: 22, delay: 0.62 } },
};

const pillVariants: Variants = {
  hidden: { opacity: 0, y: 6 },
  shown: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 400, damping: 30, delay: 0.8 } },
};

const spring = { type: "spring", stiffness: 400, damping: 30 } as const;

function Card({ x, y, fill, i, accent, clay }: { x: number; y: number; fill: string; i: number; accent?: boolean; clay: ClayIds }) {
  const raise = clay.url("shadow");
  return (
    <motion.g custom={i} variants={cardVariants} style={{ transformBox: "fill-box" }}>
      <rect x={x} y={y} width="300" height="150" rx={R_CARD} fill={fill} stroke="var(--hs-line)" strokeWidth="2" />
      {/* The shared sheen lights the front card from the top left, the same way
          it lights the stopwatch dial. */}
      {accent && (
        <rect x={x} y={y} width="300" height="150" rx={R_CARD} fill={clay.url("sheen")} style={{ opacity: "var(--hs-sheen)" }} />
      )}
      {accent && <rect x={x + 24} y={y + 26} width="66" height="14" rx={R_BAR} fill="var(--hs-accent)" filter={raise} />}
      {/* --hs-line reads on all three card fills, including the ground-2 one at the back. */}
      <rect x={x + 24} y={y + 62} width="196" height="16" rx={R_BAR} fill="var(--hs-line)" filter={raise} />
      <rect x={x + 24} y={y + 96} width="136" height="16" rx={R_BAR} fill="var(--hs-line)" filter={raise} />
    </motion.g>
  );
}

export type EmployerPostIllustrationProps = {
  demo?: boolean;
  className?: string;
  /** 16x9 = briefcase beside the stack; 4x5 = the stacked column. */
  layout?: "16x9" | "4x5";
};

export function EmployerPostIllustration({ demo = true, className = "", layout = "16x9" }: EmployerPostIllustrationProps) {
  const { reducedMotion } = useMode();
  const [run, setRun] = useState(0);
  const uid = useId().replace(/:/g, "");
  const clay = useClayIds();
  const raise = clay.url("shadow");
  const wide = layout === "16x9";

  const stack = (
    <div className="relative w-full">
      <motion.svg
        viewBox="0 0 440 360"
        className="block h-auto w-full"
        aria-hidden="true"
        style={{ filter: "drop-shadow(0 2px 2px rgba(27,26,23,0.06)) drop-shadow(0 18px 24px rgba(27,26,23,0.12))" }}
      >
        {/* Clay shading, from the one shared source, so the bars here, the
            stopwatch and the hired badge are lit identically. */}
        <ClayDefs ids={clay} scale={CLAY_SCALE} />

        <Card x={40} y={190} fill="var(--hs-ground-2)" i={0} clay={clay} />
        <Card x={70} y={130} fill="var(--hs-ground)" i={1} clay={clay} />
        <Card x={100} y={70} fill="var(--hs-surface)" i={2} accent clay={clay} />

        {/* The plus rises out of the top card. */}
        <motion.g variants={plusVariants} style={{ transformBox: "fill-box" }}>
          <rect x="334" y="33" width="68" height="22" rx="11" fill="var(--hs-accent-2)" filter={raise} />
          <rect x="357" y="10" width="22" height="68" rx="11" fill="var(--hs-accent-2)" filter={raise} />
        </motion.g>
      </motion.svg>

      {/* Live pill: real text, on the top card's leading edge */}
      <motion.div
        variants={pillVariants}
        className="absolute left-[19%] top-[13%] inline-flex items-center gap-1.5 rounded-full border border-hs-line bg-hs-surface px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-hs-ink-2 shadow-[0_1px_2px_rgba(27,26,23,0.06)]"
      >
        <motion.span
          className="size-1.5 rounded-full bg-hs-accent"
          animate={reducedMotion ? undefined : { opacity: [1, 0.35, 1] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
        />
        Live
      </motion.div>
    </div>
  );

  const briefcase = (
    <motion.div variants={caseVariants} className={wide ? "w-24 sm:w-28" : "w-20"}>
      {/* Colour key: the clasp is the only saturated part of the file, so a
          matrix keyed on its chroma floods just that shape with the accent. */}
      <svg className="absolute size-0" aria-hidden="true" focusable="false">
        <defs>
          <filter id={`${uid}-clasp`} colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  4 -4 0 1 -1.6" result="key" />
            <feFlood style={{ floodColor: "var(--hs-accent)" }} result="tint" />
            <feComposite in="tint" in2="key" operator="in" result="mark" />
            <feComposite in="mark" in2="SourceGraphic" operator="over" />
          </filter>
        </defs>
      </svg>
      <Image
        src="/assets/icons/shared-icon-briefcase-512.webp"
        alt=""
        width={512}
        height={512}
        sizes="(min-width: 640px) 112px, 80px"
        draggable={false}
        className="h-auto w-full select-none"
        style={{
          filter: `url(#${uid}-clasp) drop-shadow(0 2px 2px rgba(27,26,23,0.10)) drop-shadow(0 10px 14px rgba(27,26,23,0.18))`,
        }}
      />
    </motion.div>
  );

  return (
    <div className={`flex flex-col items-center gap-5 [--hs-sheen:0.85] dark:[--hs-sheen:0.3] ${className}`}>
      <motion.div
        key={run}
        className={
          wide
            ? "grid w-[min(88vw,560px)] grid-cols-[1fr_auto] items-end gap-4"
            : "flex w-[min(78vw,380px)] flex-col items-center gap-4"
        }
        initial={reducedMotion ? false : "hidden"}
        animate={reducedMotion ? "shown" : undefined}
        whileInView={reducedMotion ? undefined : "shown"}
        viewport={{ once: true, amount: 0.4 }}
      >
        {stack}
        {briefcase}
      </motion.div>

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
