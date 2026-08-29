"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useMode } from "@/components/mode/ModeProvider";
import { Segmented } from "@/components/visuals/shared/Segmented";

export type AreaUnit = "sqft" | "sqm";

export type Plot = {
  id: string;
  /** Short plot name, e.g. "Plot 14". */
  name: string;
  /** Area in square feet (the stored unit). */
  sqft: number;
};

const UNITS = [
  { value: "sqft", label: "sq ft" },
  { value: "sqm", label: "sq m" },
] as const satisfies readonly { value: AreaUnit; label: string }[];

const DEFAULT_PLOTS: Plot[] = [
  { id: "a", name: "Plot 7", sqft: 1200 },
  { id: "b", name: "Plot 12", sqft: 2400 },
  { id: "c", name: "Plot 3", sqft: 4800 },
];

const SQFT_TO_SQM = 0.09290304;
const TILT = 58; // degrees; a plot seen from above the far edge, not straight down
const THICK = 14; // slab edge height in px
const MIN_SIDE = 84;
const MAX_SIDE = 184;
const SPRING = { type: "spring", stiffness: 400, damping: 30 } as const;

function formatArea(sqft: number, unit: AreaUnit) {
  const n = unit === "sqft" ? sqft : sqft * SQFT_TO_SQM;
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Math.round(n));
}

/** Slab side length scales with the square root of area, so 4x the land reads as 2x the side. */
function sideFor(sqft: number, plots: Plot[]) {
  const roots = plots.map((p) => Math.sqrt(p.sqft));
  const lo = Math.min(...roots);
  const hi = Math.max(...roots);
  const t = hi === lo ? 1 : (Math.sqrt(sqft) - lo) / (hi - lo);
  return Math.round(MIN_SIDE + t * (MAX_SIDE - MIN_SIDE));
}

function Tree({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  // Stands upright on the tilted face (counter-rotation from the bottom edge).
  return (
    <div
      aria-hidden
      className="absolute"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        width: 14 * scale,
        height: 22 * scale,
        marginLeft: -7 * scale,
        transformOrigin: "50% 100%",
        transform: `rotateX(${-TILT}deg)`,
      }}
    >
      <div className="absolute left-1/2 bottom-0 w-[2px] -translate-x-1/2 rounded-full" style={{ height: 9 * scale, background: "var(--hs-ink-2)" }} />
      <div
        className="absolute left-0 right-0 top-0 rounded-full"
        style={{
          height: 14 * scale,
          background: "var(--hs-accent-2)",
          boxShadow: "inset -2px -2px 0 rgba(27,26,23,0.12), 0 4px 6px -3px rgba(27,26,23,0.35)",
        }}
      />
    </div>
  );
}

function Stake({ x, y }: { x: number; y: number }) {
  return (
    <div
      aria-hidden
      className="absolute"
      style={{ left: `${x}%`, top: `${y}%`, width: 18, height: 30, marginLeft: -9, transformOrigin: "50% 100%", transform: `rotateX(${-TILT}deg)` }}
    >
      <svg viewBox="0 0 18 30" width="18" height="30">
        <rect x="8" y="2" width="2" height="28" rx="1" fill="var(--hs-ink)" />
        <path d="M10 3 H17 L14 7 L17 11 H10 Z" fill="var(--hs-accent)" />
      </svg>
    </div>
  );
}

function Slab({ plot, side, unit, reducedMotion, largest }: { plot: Plot; side: number; unit: AreaUnit; reducedMotion: boolean; largest: boolean }) {
  const lift = reducedMotion ? { duration: 0 } : SPRING;
  const areaLabel = `${plot.name}, ${formatArea(plot.sqft, unit)} ${unit === "sqft" ? "square feet" : "square metres"}`;
  const medium = !largest && side > MIN_SIDE + 8;

  return (
    <motion.div
      className="group flex flex-col items-center outline-none"
      tabIndex={0}
      role="listitem"
      aria-label={areaLabel}
      whileHover={{ y: -6 }}
      whileFocus={{ y: -6 }}
      transition={lift}
    >
      {/* Scene: shared camera for all three slabs. */}
      <div className="relative flex items-end justify-center" style={{ height: MAX_SIDE * 0.62 + THICK + 24, perspective: 1100, perspectiveOrigin: "50% 0%" }}>
        {/* Contact shadow on the ground, a little offset toward lower right. */}
        <div
          aria-hidden
          className="absolute left-1/2 bottom-2 rounded-[50%]"
          style={{ width: side * 1.05, height: side * 0.36, marginLeft: -side * 0.5, background: "rgba(27,26,23,0.22)", filter: "blur(12px)", transform: "translate(6px, 6px)" }}
        />
        <div className="relative mb-3" style={{ width: side, height: side, transformStyle: "preserve-3d", transform: `rotateX(${TILT}deg)`, transformOrigin: "50% 100%" }}>
          {/* Top face */}
          <div
            className="absolute inset-0 rounded-[14px] focus-visible:ring-2 group-focus-visible:ring-2 group-focus-visible:ring-hs-accent-2"
            style={{
              transformStyle: "preserve-3d",
              background: "linear-gradient(165deg, var(--hs-accent-soft) 0%, color-mix(in oklab, var(--hs-accent-soft) 55%, var(--hs-ground-2)) 60%, var(--hs-ground-2) 100%)",
              boxShadow: "inset 0 1px 0 rgba(255,255,255,0.55), inset 0 0 0 1px rgba(27,26,23,0.05)",
            }}
          >
            {/* Faint survey grid so the face reads as land, not a tile. */}
            <div
              aria-hidden
              className="absolute inset-[10%] rounded-[6px] opacity-60"
              style={{ border: "1px dashed color-mix(in oklab, var(--hs-ink) 22%, transparent)" }}
            />
            {largest && (
              <>
                <Tree x={26} y={52} scale={1.15} />
                <Tree x={72} y={30} />
                <Stake x={64} y={70} />
              </>
            )}
            {medium && <Tree x={66} y={42} />}
          </div>
          {/* Front edge face, slightly darker. */}
          <div
            aria-hidden
            className="absolute left-0 right-0 rounded-b-[6px]"
            style={{
              top: "100%",
              height: THICK,
              transformOrigin: "50% 0%",
              transform: "rotateX(-90deg)",
              background: "color-mix(in oklab, var(--hs-ground-2) 76%, var(--hs-charcoal))",
            }}
          />
        </div>
      </div>

      {/* Real text labels; the number crossfades when the unit changes. */}
      <div className="mt-1 flex flex-col items-center">
        <span className="text-[13px] text-hs-muted transition-colors duration-[var(--hs-dur-fast)] group-hover:text-hs-ink-2 group-focus-visible:text-hs-ink-2">{plot.name}</span>
        <span className="hs-display hs-tabular relative flex h-8 items-baseline gap-1 text-[22px] font-semibold leading-8 text-hs-ink-2 transition-colors duration-[var(--hs-dur-fast)] group-hover:text-hs-ink group-focus-visible:text-hs-ink">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={unit}
              initial={reducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-baseline gap-1"
            >
              {formatArea(plot.sqft, unit)}
              <span className="text-[12px] font-medium text-hs-muted">{unit === "sqft" ? "sq ft" : "sq m"}</span>
            </motion.span>
          </AnimatePresence>
        </span>
      </div>
    </motion.div>
  );
}

export type ComparePlotSlabsProps = {
  plots?: Plot[];
  className?: string;
};

/**
 * Three floating plot slabs, sized by real area, drawn in CSS 3D from one shared camera.
 * Hover or focus lifts a slab 6px and strengthens its label; the unit toggle re-renders
 * the numbers with a short crossfade. No tilt-follow, no glow.
 */
export function ComparePlotSlabs({ plots = DEFAULT_PLOTS, className }: ComparePlotSlabsProps) {
  const { reducedMotion } = useMode();
  const [unit, setUnit] = useState<AreaUnit>("sqft");
  const sorted = [...plots].sort((a, b) => a.sqft - b.sqft).slice(0, 3);
  const largest = sorted[sorted.length - 1];

  return (
    <div className={`flex flex-col items-center gap-2 ${className ?? ""}`}>
      <div role="list" aria-label="Plots compared by area" className="flex items-end justify-center gap-6 sm:gap-10">
        {sorted.map((p) => (
          <Slab key={p.id} plot={p} side={sideFor(p.sqft, sorted)} unit={unit} reducedMotion={reducedMotion} largest={p.id === largest.id} />
        ))}
      </div>
      <Segmented options={UNITS} value={unit} onChange={setUnit} label="Area unit" className="mt-4" />
    </div>
  );
}

/** Gallery demo with the section headline. */
export function ComparePlotSlabsDemo() {
  return (
    <div className="flex flex-col items-center gap-6 px-4 py-4">
      <p className="hs-display text-center text-2xl font-semibold text-hs-ink">Compare plots side by side.</p>
      <ComparePlotSlabs />
    </div>
  );
}

export default ComparePlotSlabsDemo;
