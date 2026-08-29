"use client";

import { useId, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
import { useGSAP } from "@gsap/react";
import { useMode } from "@/components/mode/ModeProvider";
import { Segmented } from "@/components/visuals/shared/Segmented";

gsap.registerPlugin(MorphSVGPlugin, useGSAP);

export type StayLength = "night" | "month" | "year";

const OPTIONS = [
  { value: "night", label: "Night" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year" },
] as const satisfies readonly { value: StayLength; label: string }[];

/* ------------------------------------------------------------------ */
/* Geometry: both silhouettes are sampled from a polar function with   */
/* the same number of points, so MorphSVG maps them one-to-one and the */
/* rim bumps fold cleanly into the tile's corners.                     */
/* ------------------------------------------------------------------ */
const C = 100; // viewBox centre (0 0 200 200)
const SAMPLES = 96;

/** Superellipse radius: n=2 circle, larger n = squarer with soft corners. */
function squircle(theta: number, R: number, n: number) {
  const c = Math.abs(Math.cos(theta));
  const s = Math.abs(Math.sin(theta));
  return R / Math.pow(Math.pow(c, n) + Math.pow(s, n), 1 / n);
}

/** Closed smooth path through polar samples (Catmull-Rom to cubic Bezier). */
function polarPath(rOf: (t: number) => number): string {
  const pts: [number, number][] = [];
  for (let i = 0; i < SAMPLES; i++) {
    const t = (i / SAMPLES) * Math.PI * 2;
    const r = rOf(t);
    pts.push([C + r * Math.cos(t), C + r * Math.sin(t)]);
  }
  const f = (v: number) => v.toFixed(2);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < SAMPLES; i++) {
    const p0 = pts[(i - 1 + SAMPLES) % SAMPLES];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % SAMPLES];
    const p3 = pts[(i + 2) % SAMPLES];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + " Z";
}

/** Plump sun: rounded-square disc plus eight short bumps on the rim. */
const SUN_D = polarPath((t) => {
  // rounder disc so the silhouette reads as a sun, not a tile
  const disc = squircle(t, 42, 2.2);
  // eight plump rays: cos(8t) peaks every 45 degrees (axes AND diagonals)
  const ray = Math.max(0, Math.cos(8 * t));
  return disc + 19 * Math.pow(ray, 1.6);
});

/** Calendar tile: bigger, squarer, same footprint. */
const TILE_D = polarPath((t) => squircle(t, 72, 5));

/* ------------------------------------------------------------------ */

const DUR = 0.75;
const EASE = "power3.inOut";

export type SunCalendarMorphProps = {
  /** Controlled value; omit for the built-in control. */
  value?: StayLength;
  onChange?: (v: StayLength) => void;
  /** Rendered size in px (square). */
  size?: number;
  className?: string;
};

/**
 * One SVG object that morphs between a clay-style sun (Night) and a calendar tile
 * (Month; Year adds a second stacked bar and a second page behind). The morphing path
 * is a clipPath; everything inside (two shaded fills, the header band, the bars) is
 * revealed or hidden through it, so the shading never needs bitmaps.
 */
export function SunCalendarMorph({ value, onChange, size = 220, className }: SunCalendarMorphProps) {
  const { reducedMotion } = useMode();
  const [inner, setInner] = useState<StayLength>("night");
  const state = value ?? inner;
  const setState = (v: StayLength) => {
    setInner(v);
    onChange?.(v);
  };

  const uid = useId().replace(/:/g, "");
  const ids = useMemo(
    () => ({ clip: `hs-scm-clip-${uid}`, sun: `hs-scm-sun-${uid}`, tile: `hs-scm-tile-${uid}`, bar: `hs-scm-bar-${uid}` }),
    [uid],
  );

  const scope = useRef<SVGSVGElement>(null);
  const first = useRef(true);

  useGSAP(
    () => {
      const svg = scope.current;
      if (!svg) return;
      const isCal = state !== "night";
      const isYear = state === "year";
      const q = gsap.utils.selector(svg);
      const instant = reducedMotion || first.current;
      first.current = false;
      const d = instant ? 0 : DUR;

      gsap.to(q("[data-morph]"), {
        morphSVG: { shape: isCal ? TILE_D : SUN_D, shapeIndex: 0 },
        duration: d,
        ease: EASE,
        overwrite: "auto",
      });
      // Shading crossfade: amber sun body <-> matte tile body.
      gsap.to(q("[data-fill-sun]"), { opacity: isCal ? 0 : 1, duration: d * 0.8, ease: "power2.inOut", overwrite: "auto" });
      gsap.to(q("[data-fill-tile]"), { opacity: isCal ? 1 : 0, duration: d * 0.8, ease: "power2.inOut", overwrite: "auto" });
      // Header band drops in from the top edge; bars rise in with a stagger.
      gsap.to(q("[data-band]"), {
        opacity: isCal ? 1 : 0,
        y: isCal ? 0 : -18,
        duration: d * 0.7,
        delay: isCal ? d * 0.35 : 0,
        ease: isCal ? "power3.out" : "power2.in",
        overwrite: "auto",
      });
      gsap.to(q("[data-bar]"), {
        opacity: isCal ? 1 : 0,
        scaleX: isCal ? 1 : 0.6,
        transformOrigin: "left center",
        duration: d * 0.6,
        delay: isCal ? d * 0.45 : 0,
        stagger: isCal ? d * 0.08 : 0,
        ease: isCal ? "power3.out" : "power2.in",
        overwrite: "auto",
      });
      // Year: the second stacked bar and the page peeking out underneath.
      gsap.to(q("[data-year]"), {
        opacity: isYear ? 1 : 0,
        y: isYear ? 0 : 6,
        duration: d * 0.6,
        delay: isYear ? d * 0.55 : 0,
        ease: isYear ? "power3.out" : "power2.in",
        overwrite: "auto",
      });
      // The sun breathes very slightly while resting; nothing loops elsewhere.
      gsap.killTweensOf(q("[data-body]"));
      if (!isCal && !reducedMotion) {
        gsap.to(q("[data-body]"), {
          scale: 1.025,
          transformOrigin: "50% 50%",
          duration: 2.6,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
        });
      } else {
        gsap.to(q("[data-body]"), { scale: 1, transformOrigin: "50% 50%", duration: d * 0.5, overwrite: "auto" });
      }
    },
    { scope, dependencies: [state, reducedMotion] },
  );


  const label =
    state === "night" ? "A plump sun: stay one night" : state === "month" ? "A calendar tile: stay a month" : "A stacked calendar: stay a year";

  return (
    <div className={`flex flex-col items-center gap-6 ${className ?? ""}`}>
      <svg
        ref={scope}
        viewBox="0 0 200 200"
        width={size}
        height={size}
        role="img"
        aria-label={label}
        style={{ filter: "drop-shadow(0 2px 3px rgba(27,26,23,0.10)) drop-shadow(10px 22px 28px rgba(27,26,23,0.20))" }}
      >
        <defs>
          <clipPath id={ids.clip} clipPathUnits="userSpaceOnUse">
            <path data-morph d={SUN_D} />
          </clipPath>
          {/* Soft matte shading from the mode tokens; highlight sits upper-left. */}
          <radialGradient id={ids.sun} cx="36%" cy="30%" r="80%">
            <stop offset="0%" stopColor="var(--hs-accent-2)" />
            <stop offset="55%" stopColor="var(--hs-accent)" />
            <stop offset="100%" stopColor="color-mix(in oklab, var(--hs-accent) 78%, var(--hs-charcoal))" />
          </radialGradient>
          <radialGradient id={ids.tile} cx="34%" cy="24%" r="92%">
            <stop offset="0%" stopColor="var(--hs-surface)" />
            <stop offset="70%" stopColor="color-mix(in oklab, var(--hs-surface) 70%, var(--hs-ground-2))" />
            <stop offset="100%" stopColor="var(--hs-ground-2)" />
          </radialGradient>
          <linearGradient id={ids.bar} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="color-mix(in oklab, var(--hs-ground-2) 70%, var(--hs-surface))" />
            <stop offset="100%" stopColor="var(--hs-ground-2)" />
          </linearGradient>
        </defs>

        {/* Year: a second page peeking out below the tile. */}
        <g data-year style={{ opacity: 0 }}>
          <path
            d={TILE_D}
            transform="translate(100 107) scale(0.94) translate(-100 -100)"
            fill="color-mix(in oklab, var(--hs-ground-2) 85%, var(--hs-charcoal))"
          />
        </g>

        <g data-body>
          <g clipPath={`url(#${ids.clip})`}>
            <rect data-fill-sun x="0" y="0" width="200" height="200" fill={`url(#${ids.sun})`} />
            <rect data-fill-tile x="0" y="0" width="200" height="200" fill={`url(#${ids.tile})`} style={{ opacity: 0 }} />
            {/* Header band: the one accent on the calendar. */}
            <rect data-band x="0" y="20" width="200" height="34" fill="var(--hs-accent)" style={{ opacity: 0 }} />
            {/* Three raised blank bars. */}
            {[0, 1, 2].map((i) => (
              <g key={i} data-bar style={{ opacity: 0 }}>
                <rect x="50" y={72 + i * 24 + 1} width={i === 0 ? 100 : i === 1 ? 78 : 60} height="11" rx="5.5" fill="rgba(27,26,23,0.06)" />
                <rect x="50" y={72 + i * 24} width={i === 0 ? 100 : i === 1 ? 78 : 60} height="11" rx="5.5" fill={`url(#${ids.bar})`} />
                <rect x="50" y={72 + i * 24} width={i === 0 ? 100 : i === 1 ? 78 : 60} height="1" rx="0.5" fill="rgba(255,255,255,0.55)" />
              </g>
            ))}
            {/* Year: the stacked fourth bar. */}
            <g data-year style={{ opacity: 0 }}>
              <rect x="50" y="145" width="44" height="11" rx="5.5" fill="rgba(27,26,23,0.06)" />
              <rect x="50" y="144" width="44" height="11" rx="5.5" fill={`url(#${ids.bar})`} />
              <rect x="50" y="144" width="44" height="1" fill="rgba(255,255,255,0.55)" />
            </g>
          </g>
        </g>
      </svg>

      <Segmented options={OPTIONS} value={state} onChange={setState} label="Stay length" />
    </div>
  );
}

/** Gallery demo: the object plus its headline, as it sits on the Stay landing page. */
export function SunCalendarMorphDemo() {
  return (
    <div className="flex flex-col items-center gap-6 py-4">
      <p className="hs-display text-center text-2xl font-semibold text-hs-ink">One night or one year.</p>
      <SunCalendarMorph />
    </div>
  );
}

export default SunCalendarMorphDemo;
