"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useScroll, useTransform, type MotionValue } from "motion/react";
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

/* One camera for all three slabs: the ground plane tilted to 75deg, so the eye sits 15deg
   above it, and one perspective on the row so every slab reads from the same vanishing
   point. Nothing is turned, so the slab's width is unforeshortened and only its depth
   compresses. The shared perspective shrinks the far edge, so the projected shape is a
   little smaller than these figures; they are the box the slab is guaranteed to fit in. */
const TILT = 75;
const COS_TILT = Math.cos((TILT * Math.PI) / 180); // 0.259: the depth left after the tilt
const SIN_TILT = Math.sin((TILT * Math.PI) / 180); // 0.966: how much of the edge thickness shows
/** Projected width and depth of a square of side 1 seen through that camera. */
const PROJ_W = 1;
const PROJ_H = COS_TILT;
/** Eye distance for the whole row; long enough that the lean stays gentle. */
const PERSPECTIVE = 1600;

const THICK = 9; // slab thickness in px
const LARGEST_SIDE = 190; // the biggest plot's top face, in px; the others scale by sqrt(area)
const ROAD_GAP = 7;
const ROAD_W = 13;
const PROP_H = 30; // tallest thing standing on a slab (stake/tree), in px
/** Screen height the road adds below the largest slab. */
const ROAD_DEPTH = (ROAD_GAP + ROAD_W) * COS_TILT;
/** The width the drawing was designed at. Narrower than this, every slab shrinks in step. */
const DESIGN_W = 720;
/** The 3D stage: tall enough for the biggest slab, its edge, its road and a standing prop. */
function stageHeight(largestSide: number) {
  return Math.ceil(largestSide * PROJ_H + THICK * SIN_TILT + ROAD_DEPTH + PROP_H);
}
/** Name plus number under each slab, fixed so all three sit on one baseline. */
const LABEL_H = 68;
/** Where the three slabs stand, as a share of the section width, smallest to largest. */
const SLOTS = [22, 50, 78];

const LIFT = { type: "spring", stiffness: 400, damping: 30 } as const;
/** Softer spring for the footprint, so a swapped listing grows rather than snaps. */
const RESIZE = { type: "spring", stiffness: 220, damping: 30 } as const;

function formatArea(sqft: number, unit: AreaUnit) {
  const n = unit === "sqft" ? sqft : sqft * SQFT_TO_SQM;
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Math.round(n));
}

/* Colours: the Buy land palette, not the page accent, so a plot slab is the same earth in
   every mode; cream and charcoal mixes do the shading. Both land tokens deepen in the dark
   theme on their own. */
const TOP = "var(--hs-buy-olive)";
const TOP_LIGHT = `color-mix(in oklab, ${TOP} 84%, var(--hs-cream))`;
const TOP_DEEP = `color-mix(in oklab, ${TOP} 88%, var(--hs-charcoal))`;
const FRONT = "var(--hs-buy-terracotta)";
const LEFT = "color-mix(in oklab, var(--hs-buy-terracotta) 82%, var(--hs-cream))";
const RIGHT = "color-mix(in oklab, var(--hs-buy-terracotta) 88%, var(--hs-charcoal))";
const RIM = "color-mix(in oklab, var(--hs-cream) 42%, transparent)";
const ROAD = "color-mix(in oklab, var(--hs-cream) 58%, var(--hs-charcoal))";
const SHADOW = "color-mix(in oklab, var(--hs-charcoal) 28%, transparent)";
const TRUNK = "color-mix(in oklab, var(--hs-buy-terracotta) 58%, var(--hs-charcoal))";
const POST = "color-mix(in oklab, var(--hs-charcoal) 76%, var(--hs-cream))";

/* The tree and the stake are PLACEHOLDERS for the clay buy-icon-tree and buy-icon-stake
   renders, which have not been generated yet. Pass treeSrc / stakeSrc when they land: the
   render drops into the same box at the same size, so nothing re-lays-out. Until then the
   Buy accent sits on one element only, the stake flag, and the tree takes the land colours. */
const TREE_W = 18;
const TREE_H = 26;
const STAKE_W = 14;
const STAKE_H = 30;

/**
 * A prop standing upright on the top face: the wrapper undoes the camera so the object faces
 * the viewer with its feet planted, and the inner layer carries the light scroll parallax.
 */
function ClayProp({
  x,
  y,
  w,
  h,
  lift,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  lift?: MotionValue<number>;
  children: React.ReactNode;
}) {
  return (
    <div
      aria-hidden
      className="absolute"
      style={{
        left: `calc(${x}% - ${w / 2}px)`,
        top: `calc(${y}% - ${h}px)`,
        width: w,
        height: h,
        transformOrigin: "50% 100%",
        transform: `rotateX(${-TILT}deg)`,
      }}
    >
      <motion.div style={lift ? { y: lift } : undefined}>{children}</motion.div>
    </div>
  );
}

function Tree({ x, y, scale = 1, src, lift }: { x: number; y: number; scale?: number; src?: string; lift?: MotionValue<number> }) {
  const w = Math.round(TREE_W * scale);
  const h = Math.round(TREE_H * scale);
  return (
    <>
      {/* Small pool of shade on the ground, flat on the face. */}
      <div
        aria-hidden
        className="absolute rounded-[50%]"
        style={{
          left: `calc(${x}% - ${w * 0.5}px)`,
          top: `calc(${y}% - ${3 * scale}px)`,
          width: w,
          height: 6 * scale,
          background: SHADOW,
          filter: "blur(1.5px)",
        }}
      />
      <ClayProp x={x} y={y} w={w} h={h} lift={lift}>
        {src ? (
          <Image src={src} alt="" width={w} height={h} draggable={false} className="select-none" />
        ) : (
          <svg aria-hidden viewBox="0 0 18 26" width={w} height={h}>
            <rect x="8.25" y="14" width="1.5" height="12" rx="0.75" fill={TRUNK} />
            <circle cx="9" cy="9" r="8" fill="var(--hs-sage)" />
            {/* Rim light from the lower-left, like every Buy clay object. */}
            <circle cx="6.4" cy="11.6" r="3.1" fill={`color-mix(in oklab, var(--hs-sage) 66%, var(--hs-cream))`} />
          </svg>
        )}
      </ClayProp>
    </>
  );
}

function Stake({ x, y, src, lift }: { x: number; y: number; src?: string; lift?: MotionValue<number> }) {
  return (
    <ClayProp x={x} y={y} w={STAKE_W} h={STAKE_H} lift={lift}>
      {src ? (
        <Image src={src} alt="" width={STAKE_W} height={STAKE_H} draggable={false} className="select-none" />
      ) : (
        <svg aria-hidden viewBox="0 0 14 30" width={STAKE_W} height={STAKE_H}>
          <rect x="6.25" y="1" width="1.5" height="29" rx="0.75" fill={POST} />
          {/* The one element that carries the Buy accent. */}
          <path d="M7.75 2.5 H13.5 L11.2 6 L13.5 9.5 H7.75 Z" fill="var(--hs-accent)" />
        </svg>
      )}
    </ClayProp>
  );
}

/* Where the props stand on each plot, by rank (0 = smallest). Values are % of the top face.
   None on the small plot, one on the medium, two on the large. */
const TREES: { x: number; y: number; scale?: number }[][] = [
  [],
  [{ x: 52, y: 58 }],
  [
    { x: 30, y: 46, scale: 1.1 },
    { x: 66, y: 72 },
  ],
];

function Slab({
  plot,
  side,
  rank,
  largest,
  largestSide,
  unit,
  reducedMotion,
  treeSrc,
  stakeSrc,
  treeLift,
  stakeLift,
}: {
  plot: Plot;
  side: number;
  rank: number;
  largest: boolean;
  /** The biggest top face on this stage, in px: the radius and the stage height follow it. */
  largestSide: number;
  unit: AreaUnit;
  reducedMotion: boolean;
  treeSrc?: string;
  stakeSrc?: string;
  treeLift?: MotionValue<number>;
  stakeLift?: MotionValue<number>;
}) {
  const areaLabel = `${plot.name}, ${formatArea(plot.sqft, unit)} ${unit === "sqft" ? "square feet" : "square metres"}`;

  // Footprint of the projected slab, so every slab shares one ground line.
  const roadExtra = largest ? ROAD_DEPTH : 0;
  const boxW = Math.ceil(side * PROJ_W) + (largest ? 20 : 0);
  const boxH = Math.ceil(side * PROJ_H + THICK * SIN_TILT + roadExtra);
  // A clay slab, not a hard-cornered tile: about 11 px of radius at the 190 px face.
  const radius = Math.max(5, Math.round((side / largestSide) * 11));
  const stageH = stageHeight(largestSide);

  const stage = (
    <motion.div
      className="relative"
      style={{ transformStyle: "preserve-3d" }}
      initial={false}
      animate={{ width: boxW, height: boxH }}
      transition={reducedMotion ? { duration: 0 } : RESIZE}
    >
      {/* The slab itself, centred in the box; its front edge sits on the ground line. */}
      <motion.div
        className="absolute mx-auto"
        style={{
          left: 0,
          right: 0,
          transformStyle: "preserve-3d",
          transformOrigin: "50% 100%",
          transform: `rotateX(${TILT}deg)`,
        }}
        initial={false}
        animate={{ width: side, height: side, bottom: roadExtra + THICK * SIN_TILT }}
        transition={reducedMotion ? { duration: 0 } : RESIZE}
      >
        {/* Ground shadow: a blurred copy of the footprint lying on the ground plane,
            thrown up and to the right by the lower-left rim. */}
        <div
          aria-hidden
          className="absolute -inset-1.5"
          style={{ borderRadius: radius + 3, background: SHADOW, filter: "blur(9px)", transform: `translateZ(${-THICK}px) translate(5px, -3px)` }}
        />

        {largest && (
          <motion.div
            aria-hidden
            className="absolute rounded-[2px]"
            style={{ left: -10, height: ROAD_W, background: ROAD, transform: `translateZ(${-THICK}px)` }}
            initial={false}
            animate={{ top: side + ROAD_GAP, width: side + 20 }}
            transition={reducedMotion ? { duration: 0 } : RESIZE}
          >
            <div
              className="absolute inset-x-1.5 top-1/2 h-px -translate-y-1/2 opacity-70"
              style={{ backgroundImage: "repeating-linear-gradient(90deg, var(--hs-cream) 0 7px, transparent 7px 14px)" }}
            />
          </motion.div>
        )}

        {/* Front edge (facing the camera): the terracotta the card names. The side edges show
            only on the slabs either side of the vanishing point, one each. */}
        <div aria-hidden className="absolute left-0 top-full w-full" style={{ height: THICK, transformOrigin: "50% 0%", transform: "rotateX(-90deg)", background: FRONT }} />
        {/* Left edge: the one the lower-left rim catches. */}
        <div aria-hidden className="absolute left-0 top-0 h-full" style={{ width: THICK, transformOrigin: "0% 50%", transform: "rotateY(90deg)", background: LEFT }} />
        {/* Right edge: turned away from the rim, so a shade deeper. */}
        <div aria-hidden className="absolute right-0 top-0 h-full" style={{ width: THICK, transformOrigin: "100% 50%", transform: "rotateY(-90deg)", background: RIGHT }} />

        {/* Top face: olive land, lit from the lower-left. */}
        <div
          className="absolute inset-0 group-focus-visible:ring-2 group-focus-visible:ring-hs-accent-2"
          style={{
            borderRadius: radius,
            transformStyle: "preserve-3d",
            background: `linear-gradient(45deg, ${TOP_LIGHT} 0%, ${TOP} 52%, ${TOP_DEEP} 100%)`,
            boxShadow: `inset 1px -1px 0 ${RIM}, inset 0 0 0 1px color-mix(in oklab, var(--hs-charcoal) 8%, transparent)`,
          }}
        >
          <div aria-hidden className="absolute inset-[9%]" style={{ borderRadius: Math.max(3, radius - 3), border: "1px dashed color-mix(in oklab, var(--hs-ink) 26%, transparent)" }} />
          {TREES[rank].map((t, i) => (
            <Tree key={i} {...t} src={treeSrc} lift={treeLift} />
          ))}
          {largest && <Stake x={70} y={22} src={stakeSrc} lift={stakeLift} />}
        </div>
      </motion.div>
    </motion.div>
  );

  return (
    <motion.div
      className="group absolute bottom-0 flex flex-col items-center outline-none"
      style={{ left: `${SLOTS[rank]}%`, x: "-50%", transformStyle: "preserve-3d" }}
      tabIndex={0}
      role="listitem"
      aria-label={areaLabel}
      whileHover={{ y: -6 }}
      whileFocus={{ y: -6 }}
      transition={reducedMotion ? { duration: 0 } : LIFT}
    >
      <div className="relative flex items-end justify-center" style={{ height: stageH, transformStyle: "preserve-3d" }}>
        {reducedMotion ? (
          // Reduced motion: a swapped listing crossfades instead of resizing.
          <AnimatePresence initial={false}>
            <motion.div
              key={plot.id}
              className="absolute bottom-0 left-1/2"
              style={{ marginLeft: -boxW / 2, transformStyle: "preserve-3d" }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {stage}
            </motion.div>
          </AnimatePresence>
        ) : (
          stage
        )}
      </div>

      {/* Real text labels; the number crossfades when the unit changes. */}
      <div className="flex flex-col items-center pt-4" style={{ height: LABEL_H }}>
        <span className="text-[13px] leading-5 text-hs-muted transition-colors duration-[var(--hs-dur-fast)] group-hover:text-hs-ink-2 group-focus-visible:text-hs-ink-2">{plot.name}</span>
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
  /** Controlled: swap a listing and the footprint interpolates to the new area. */
  plots?: Plot[];
  /** The clay tree render, once buy-icon-tree exists; the drawn tree is a placeholder. */
  treeSrc?: string;
  /** The clay stake render, once buy-icon-stake exists; the drawn stake is a placeholder. */
  stakeSrc?: string;
  className?: string;
};

/**
 * Three plot slabs drawn in CSS 3D from one camera 15 degrees above eye level, standing at
 * 22%, 50% and 78% of the section width, smallest to largest. Each top face is sized by the
 * square root of the real area, so four times the land is exactly twice the side. Swapping a
 * listing interpolates the footprint; hover or focus lifts a slab 6px and strengthens its
 * label; the unit toggle crossfades the numbers.
 */
export function ComparePlotSlabs({ plots = DEFAULT_PLOTS, treeSrc, stakeSrc, className }: ComparePlotSlabsProps) {
  const { reducedMotion } = useMode();
  const [unit, setUnit] = useState<AreaUnit>("sqft");
  const root = useRef<HTMLDivElement>(null);
  const sorted = [...plots].sort((a, b) => a.sqft - b.sqft).slice(0, 3);
  const maxRoot = Math.sqrt(sorted[sorted.length - 1].sqft);

  // The drawing was designed 720px wide. On a phone the row is narrower than that, so
  // rather than spill off the edge (which hid the largest plot entirely), every slab
  // shrinks in step with the row: the same three plots, the same proportions, drawn
  // smaller. The labels are real text and keep their size.
  const list = useRef<HTMLDivElement>(null);
  const [rowWidth, setRowWidth] = useState(DESIGN_W);
  useEffect(() => {
    const el = list.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const measure = () => setRowWidth(el.clientWidth || DESIGN_W);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const largestSide = Math.round(LARGEST_SIDE * Math.min(1, rowWidth / DESIGN_W));

  // Light scroll parallax on the standing props: a few pixels, so they feel planted rather
  // than pasted on. Off under reduced motion.
  const { scrollYProgress } = useScroll({ target: root, offset: ["start end", "end start"] });
  const treeLift = useTransform(scrollYProgress, [0, 1], [3, -3]);
  const stakeLift = useTransform(scrollYProgress, [0, 1], [2, -2]);

  return (
    <div ref={root} className={`flex w-full flex-col items-center gap-2 ${className ?? ""}`}>
      <div className="w-full">
        <div
          ref={list}
          role="list"
          aria-label="Plots compared by area"
          className="relative mx-auto w-full max-w-[860px]"
          style={{ height: stageHeight(largestSide) + LABEL_H, perspective: `${PERSPECTIVE}px`, perspectiveOrigin: "50% 0%" }}
        >
          {sorted.map((p, i) => (
            <Slab
              key={SLOTS[i]}
              plot={p}
              side={Math.round((Math.sqrt(p.sqft) / maxRoot) * largestSide)}
              rank={i}
              largest={i === sorted.length - 1}
              largestSide={largestSide}
              unit={unit}
              reducedMotion={reducedMotion}
              treeSrc={treeSrc}
              stakeSrc={stakeSrc}
              treeLift={reducedMotion ? undefined : treeLift}
              stakeLift={reducedMotion ? undefined : stakeLift}
            />
          ))}
        </div>
      </div>
      <Segmented options={UNITS} value={unit} onChange={setUnit} label="Area unit" className="mt-5" />
    </div>
  );
}

/** A few alternative listings, so the gallery can see a swap interpolate. */
const DEMO_SWAPS: Plot[] = [
  { id: "b", name: "Plot 12", sqft: 2400 },
  { id: "d", name: "Plot 21", sqft: 3600 },
  { id: "e", name: "Plot 5", sqft: 900 },
];

/** Gallery demo with the section headline. */
export function ComparePlotSlabsDemo() {
  const [swap, setSwap] = useState(0);
  const plots = [DEFAULT_PLOTS[0], DEMO_SWAPS[swap], DEFAULT_PLOTS[2]];

  return (
    <div className="flex w-full flex-col items-center gap-6 px-4 py-4">
      <p className="hs-display text-center text-2xl font-semibold text-hs-ink">Compare plots side by side.</p>
      <ComparePlotSlabs plots={plots} />
      <button
        type="button"
        onClick={() => setSwap((n) => (n + 1) % DEMO_SWAPS.length)}
        className="rounded-full border border-hs-line bg-hs-surface px-4 py-1.5 text-[13px] font-medium text-hs-ink-2 outline-none transition-[transform,box-shadow] duration-[var(--hs-dur-fast)] ease-hs-out hover:-translate-y-0.5 hover:shadow-[0_4px_10px_-6px_rgba(27,26,23,0.35)] focus-visible:ring-2 focus-visible:ring-hs-accent-2 focus-visible:ring-offset-2 focus-visible:ring-offset-hs-ground"
      >
        Swap the middle listing
      </button>
    </div>
  );
}

export default ComparePlotSlabsDemo;
