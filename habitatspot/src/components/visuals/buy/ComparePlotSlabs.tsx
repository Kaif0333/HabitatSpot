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

/* One camera for every slab: tilted down 56deg, turned 34deg so two edges show. */
const TILT = 56;
const TURN = -34;
const COS_TILT = Math.cos((TILT * Math.PI) / 180);
const SIN_TILT = Math.sin((TILT * Math.PI) / 180);
const COS_TURN = Math.cos((Math.abs(TURN) * Math.PI) / 180);
const SIN_TURN = Math.sin((Math.abs(TURN) * Math.PI) / 180);
/** Projected width/height of a square of side 1, seen through the camera above (no perspective). */
const PROJ_W = COS_TURN + SIN_TURN;
const PROJ_H = (COS_TURN + SIN_TURN) * COS_TILT;

const THICK = 9; // slab thickness in px
const LARGEST_SIDE = 190; // the biggest plot's top face, in px; the others scale by sqrt(area)
const ROAD_GAP = 7;
const ROAD_W = 13;
const PROP_H = 30; // tallest thing standing on a slab (stake/tree), in px
const SPRING = { type: "spring", stiffness: 400, damping: 30 } as const;

function formatArea(sqft: number, unit: AreaUnit) {
  const n = unit === "sqft" ? sqft : sqft * SQFT_TO_SQM;
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Math.round(n));
}

/* Colours: every face is derived from two tokens so it follows mode and theme. */
const TOP = "color-mix(in oklab, var(--hs-accent-soft) 62%, var(--hs-ground-2))";
const TOP_LIGHT = `color-mix(in oklab, ${TOP} 88%, var(--hs-cream))`;
const TOP_DEEP = `color-mix(in oklab, ${TOP} 93%, var(--hs-charcoal))`;
const FRONT = `color-mix(in oklab, ${TOP} 70%, var(--hs-charcoal))`;
const LEFT = `color-mix(in oklab, ${TOP} 80%, var(--hs-cream))`;
const ROAD = "color-mix(in oklab, var(--hs-ground-2) 78%, var(--hs-charcoal))";
const SHADOW = "color-mix(in oklab, var(--hs-charcoal) 28%, transparent)";

/** Undoes the camera so a prop stands upright on the top face, feet planted at its base. */
const UPRIGHT = { transformOrigin: "50% 100%", transform: `rotateZ(${-TURN}deg) rotateX(${-TILT}deg)` } as const;

function Tree({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  const w = 18 * scale;
  const h = 26 * scale;
  return (
    <>
      {/* Small pool of shade on the ground, flat on the face. */}
      <div
        aria-hidden
        className="absolute rounded-[50%]"
        style={{ left: `calc(${x}% - ${w * 0.5}px)`, top: `calc(${y}% - ${3 * scale}px)`, width: w, height: 6 * scale, background: SHADOW, filter: "blur(1.5px)" }}
      />
      <svg
        aria-hidden
        viewBox="0 0 18 26"
        width={w}
        height={h}
        className="absolute"
        style={{ left: `calc(${x}% - ${w * 0.5}px)`, top: `calc(${y}% - ${h}px)`, ...UPRIGHT }}
      >
        <rect x="8.25" y="14" width="1.5" height="12" rx="0.75" fill="var(--hs-ink-2)" />
        <circle cx="9" cy="9" r="8" fill="var(--hs-accent-2)" />
        <circle cx="6.5" cy="6.5" r="3.2" fill="color-mix(in oklab, var(--hs-accent-2) 72%, var(--hs-cream))" />
      </svg>
    </>
  );
}

function Stake({ x, y }: { x: number; y: number }) {
  return (
    <svg aria-hidden viewBox="0 0 14 30" width="14" height="30" className="absolute" style={{ left: `calc(${x}% - 7px)`, top: `calc(${y}% - 30px)`, ...UPRIGHT }}>
      <rect x="6.25" y="1" width="1.5" height="29" rx="0.75" fill="var(--hs-ink)" />
      <path d="M7.75 2.5 H13.5 L11.2 6 L13.5 9.5 H7.75 Z" fill="var(--hs-accent)" />
    </svg>
  );
}

/* Where the props stand on each plot, by rank (0 = smallest). Values are % of the top face. */
const TREES: { x: number; y: number; scale?: number }[][] = [
  [{ x: 62, y: 64 }],
  [
    { x: 30, y: 44 },
    { x: 70, y: 70 },
  ],
  [
    { x: 24, y: 36, scale: 1.1 },
    { x: 46, y: 74 },
    { x: 78, y: 58, scale: 0.9 },
  ],
];

function Slab({ plot, side, rank, largest, unit, reducedMotion }: { plot: Plot; side: number; rank: number; largest: boolean; unit: AreaUnit; reducedMotion: boolean }) {
  const lift = reducedMotion ? { duration: 0 } : SPRING;
  const areaLabel = `${plot.name}, ${formatArea(plot.sqft, unit)} ${unit === "sqft" ? "square feet" : "square metres"}`;

  // Footprint of the projected slab, so flex layout can centre it and share one baseline.
  const roadExtra = largest ? (ROAD_GAP + ROAD_W) * SIN_TURN : 0;
  const boxW = Math.ceil(side * PROJ_W + roadExtra);
  const boxH = Math.ceil(side * PROJ_H + THICK * SIN_TILT + roadExtra * COS_TILT);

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
      <div className="relative flex items-end justify-center" style={{ height: LARGEST_SIDE * PROJ_H + THICK * SIN_TILT + PROP_H }}>
        <div className="relative" style={{ width: boxW, height: boxH }}>
          {/* The slab itself. Its bottom-left corner is the pivot, so it is also the lowest point on screen. */}
          <div
            className="absolute"
            style={{
              left: roadExtra,
              bottom: roadExtra * COS_TILT,
              width: side,
              height: side,
              transformStyle: "preserve-3d",
              transformOrigin: "0% 100%",
              transform: `rotateX(${TILT}deg) rotateZ(${TURN}deg)`,
            }}
          >
            {/* Ground shadow: a blurred copy of the footprint lying on the ground plane. */}
            <div aria-hidden className="absolute -inset-1.5 rounded-[6px]" style={{ background: SHADOW, filter: "blur(9px)", transform: `translateZ(${-THICK}px) translate(4px, 4px)` }} />

            {largest && (
              <div
                aria-hidden
                className="absolute rounded-[2px]"
                style={{ left: -10, top: side + ROAD_GAP, width: side + 20, height: ROAD_W, background: ROAD, transform: `translateZ(${-THICK}px)` }}
              >
                <div
                  className="absolute inset-x-1.5 top-1/2 h-px -translate-y-1/2 opacity-70"
                  style={{ backgroundImage: "repeating-linear-gradient(90deg, var(--hs-cream) 0 7px, transparent 7px 14px)" }}
                />
              </div>
            )}

            {/* Front edge (facing the camera, darker). */}
            <div aria-hidden className="absolute left-0 top-full w-full" style={{ height: THICK, transformOrigin: "50% 0%", transform: "rotateX(-90deg)", background: FRONT }} />
            {/* Left edge (catching the light, lighter). */}
            <div aria-hidden className="absolute left-0 top-0 h-full" style={{ width: THICK, transformOrigin: "0% 50%", transform: "rotateY(90deg)", background: LEFT }} />

            {/* Top face. */}
            <div
              className="absolute inset-0 rounded-[3px] group-focus-visible:ring-2 group-focus-visible:ring-hs-accent-2"
              style={{
                transformStyle: "preserve-3d",
                background: `linear-gradient(135deg, ${TOP_LIGHT} 0%, ${TOP} 48%, ${TOP_DEEP} 100%)`,
                boxShadow: "inset 0 0 0 1px color-mix(in oklab, var(--hs-charcoal) 6%, transparent)",
              }}
            >
              <div aria-hidden className="absolute inset-[9%] rounded-[2px]" style={{ border: "1px dashed color-mix(in oklab, var(--hs-ink) 26%, transparent)" }} />
              {TREES[rank].map((t, i) => (
                <Tree key={i} {...t} />
              ))}
              {largest && <Stake x={70} y={22} />}
            </div>
          </div>
        </div>
      </div>

      {/* Real text labels; the number crossfades when the unit changes. */}
      <div className="mt-4 flex flex-col items-center">
        <span className="text-[13px] text-hs-muted transition-colors duration-[var(--hs-dur-fast)] group-hover:text-hs-ink-2 group-focus-visible:text-hs-ink-2">{plot.name}</span>
        <span className="hs-display hs-tabular relative flex h-8 items-baseline text-[22px] font-semibold leading-8 text-hs-ink-2 transition-colors duration-[var(--hs-dur-fast)] group-hover:text-hs-ink group-focus-visible:text-hs-ink">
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
 * Three plot slabs drawn in CSS 3D from one shared camera. Each top face is sized by the
 * square root of the real area, so four times the land is exactly twice the side. Hover or
 * focus lifts a slab 6px and strengthens its label; the unit toggle crossfades the numbers.
 */
export function ComparePlotSlabs({ plots = DEFAULT_PLOTS, className }: ComparePlotSlabsProps) {
  const { reducedMotion } = useMode();
  const [unit, setUnit] = useState<AreaUnit>("sqft");
  const sorted = [...plots].sort((a, b) => a.sqft - b.sqft).slice(0, 3);
  const maxRoot = Math.sqrt(sorted[sorted.length - 1].sqft);

  return (
    <div className={`flex flex-col items-center gap-2 ${className ?? ""}`}>
      <div role="list" aria-label="Plots compared by area" className="flex items-end justify-center gap-8 sm:gap-12">
        {sorted.map((p, i) => (
          <Slab key={p.id} plot={p} side={Math.round((Math.sqrt(p.sqft) / maxRoot) * LARGEST_SIDE)} rank={i} largest={i === sorted.length - 1} unit={unit} reducedMotion={reducedMotion} />
        ))}
      </div>
      <Segmented options={UNITS} value={unit} onChange={setUnit} label="Area unit" className="mt-5" />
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
