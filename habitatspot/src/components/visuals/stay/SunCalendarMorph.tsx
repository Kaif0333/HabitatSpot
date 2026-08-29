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
/* Geometry. Every silhouette is sampled as SAMPLES points around a    */
/* centre, so MorphSVG maps them one-to-one and the crescent's tips    */
/* fold cleanly into the tile's corners.                               */
/* ------------------------------------------------------------------ */
const SAMPLES = 96;
const CX = 100; // viewBox centre (0 0 200 200)

/** Superellipse radius: n=2 circle, larger n = squarer with soft corners. */
function squircle(theta: number, R: number, n: number) {
  const c = Math.abs(Math.cos(theta));
  const s = Math.abs(Math.sin(theta));
  return R / Math.pow(Math.pow(c, n) + Math.pow(s, n), 1 / n);
}

/** Closed smooth path through polar samples (Catmull-Rom to cubic Bezier). */
function polarPath(cx: number, cy: number, rOf: (t: number) => number, smooth = 0): string {
  const raw: number[] = [];
  for (let i = 0; i < SAMPLES; i++) raw.push(rOf((i / SAMPLES) * Math.PI * 2));
  // Optional circular weighted average: rounds off sharp kinks (the crescent's tips).
  const rs = raw.map((_, i) => {
    if (!smooth) return raw[i];
    let sum = 0;
    let w = 0;
    for (let k = -smooth; k <= smooth; k++) {
      const wk = smooth + 1 - Math.abs(k);
      sum += raw[(i + k + SAMPLES) % SAMPLES] * wk;
      w += wk;
    }
    return sum / w;
  });
  const pts: [number, number][] = [];
  for (let i = 0; i < SAMPLES; i++) {
    const t = (i / SAMPLES) * Math.PI * 2;
    pts.push([cx + rs[i] * Math.cos(t), cy + rs[i] * Math.sin(t)]);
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

/** Distance along a ray (from p, direction t) to a circle; -1 when it misses. Returns entry and exit. */
function rayCircle(px: number, py: number, t: number, cx: number, cy: number, R: number): [number, number] | null {
  const dx = Math.cos(t);
  const dy = Math.sin(t);
  const fx = px - cx;
  const fy = py - cy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - R * R;
  const disc = b * b - 4 * c;
  if (disc < 0) return null;
  const s = Math.sqrt(disc);
  return [(-b - s) / 2, (-b + s) / 2];
}

/* The moon: a full disc with a second circle bitten out of its upper-right.
   Sampled from a kernel point inside the thick part so the outline is single-valued. */
// Classic crescent: the bite shares the moon's centre line so both tips are symmetric,
// leaving a thick, plump limb on the left and an open hollow on the right.
const MOON = { cx: 96, cy: 100, R: 60 };
const BITE = { cx: 130, cy: 100, R: 52 };
const KERNEL = { x: 58, y: 100 };

const MOON_D = polarPath(KERNEL.x, KERNEL.y, (t) => {
  const outer = rayCircle(KERNEL.x, KERNEL.y, t, MOON.cx, MOON.cy, MOON.R);
  const exitOuter = outer ? outer[1] : 0;
  const bite = rayCircle(KERNEL.x, KERNEL.y, t, BITE.cx, BITE.cy, BITE.R);
  if (bite && bite[0] > 0 && bite[0] < exitOuter) return bite[0];
  return exitOuter;
}, 2);

/** Calendar tile: squarer, same footprint, sampled from the true centre. */
const TILE_D = polarPath(CX, CX, (t) => squircle(t, 72, 5));

/* Stars: tiny cream discs resting in and around the moon's hollow. */
const STARS: [number, number, number][] = [
  [150, 52, 4.4],
  [172, 86, 3.0],
  [148, 118, 3.6],
];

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
 * One SVG object that morphs between a clay crescent moon (Night), a calendar tile
 * (Month) and a fanned stack of calendar pages with a taller header carrying twelve
 * month dots (Year). The morphing path is a clipPath; everything inside (two shaded
 * fills, the header band, the bars, the dots) is revealed or hidden through it.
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
    () => ({
      clip: `hs-scm-clip-${uid}`,
      moon: `hs-scm-moon-${uid}`,
      edge: `hs-scm-edge-${uid}`,
      tile: `hs-scm-tile-${uid}`,
      bar: `hs-scm-bar-${uid}`,
    }),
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
      const outIn = isCal ? "power3.out" : "power2.in";

      gsap.to(q("[data-morph]"), {
        morphSVG: { shape: isCal ? TILE_D : MOON_D, shapeIndex: 0 },
        duration: d,
        ease: EASE,
        overwrite: "auto",
      });
      // Shading crossfade: amber moon body <-> matte tile body.
      gsap.to(q("[data-fill-moon]"), { opacity: isCal ? 0 : 1, duration: d * 0.8, ease: "power2.inOut", overwrite: "auto" });
      gsap.to(q("[data-fill-tile]"), { opacity: isCal ? 1 : 0, duration: d * 0.8, ease: "power2.inOut", overwrite: "auto" });
      // Stars settle in after the moon has formed; they leave first.
      gsap.to(q("[data-star]"), {
        opacity: isCal ? 0 : 1,
        scale: isCal ? 0.4 : 1,
        transformOrigin: "50% 50%",
        duration: isCal ? d * 0.3 : d * 0.5,
        delay: isCal ? 0 : d * 0.55,
        stagger: isCal ? 0 : d * 0.12,
        ease: isCal ? "power2.in" : "back.out(2)",
        overwrite: "auto",
      });
      // Header band drops in from the top edge; taller for the year.
      gsap.to(q("[data-band]"), {
        opacity: isCal ? 1 : 0,
        y: isCal ? 0 : -18,
        scaleY: isYear ? 1.3 : 1,
        transformOrigin: "50% 0%",
        duration: d * 0.7,
        delay: isCal ? d * 0.35 : 0,
        ease: outIn,
        overwrite: "auto",
      });
      // Bars rise in with a stagger; they sit lower under the taller year band.
      gsap.to(q("[data-bar]"), {
        opacity: isCal ? 1 : 0,
        scaleX: isCal ? 1 : 0.6,
        y: isYear ? 10 : 0,
        transformOrigin: "left center",
        duration: d * 0.6,
        delay: isCal ? d * 0.45 : 0,
        stagger: isCal ? d * 0.08 : 0,
        ease: outIn,
        overwrite: "auto",
      });
      // Year: twelve month dots in the band, and two pages fanned out behind.
      gsap.to(q("[data-dot]"), {
        opacity: isYear ? 1 : 0,
        scale: isYear ? 1 : 0.3,
        transformOrigin: "50% 50%",
        duration: d * 0.45,
        delay: isYear ? d * 0.5 : 0,
        stagger: isYear ? d * 0.03 : 0,
        ease: isYear ? "back.out(2.2)" : "power2.in",
        overwrite: "auto",
      });
      gsap.to(q("[data-page-l]"), {
        opacity: isYear ? 1 : 0,
        rotation: isYear ? -7 : 0,
        x: isYear ? -18 : 0,
        y: isYear ? 5 : 0,
        transformOrigin: "50% 50%",
        duration: d * 0.7,
        delay: isYear ? d * 0.25 : 0,
        ease: isYear ? "power3.out" : "power2.in",
        overwrite: "auto",
      });
      gsap.to(q("[data-page-r]"), {
        opacity: isYear ? 1 : 0,
        rotation: isYear ? 7 : 0,
        x: isYear ? 18 : 0,
        y: isYear ? 5 : 0,
        transformOrigin: "50% 50%",
        duration: d * 0.7,
        delay: isYear ? d * 0.25 : 0,
        ease: isYear ? "power3.out" : "power2.in",
        overwrite: "auto",
      });
      // The moon breathes very slightly while resting; nothing loops elsewhere.
      gsap.killTweensOf(q("[data-body]"));
      if (!isCal && !reducedMotion) {
        gsap.to(q("[data-body]"), {
          scale: 1.02,
          transformOrigin: "50% 50%",
          duration: 2.8,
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
    state === "night"
      ? "A crescent moon with three small stars: stay one night"
      : state === "month"
        ? "A calendar tile: stay a month"
        : "A fanned stack of calendar pages with twelve month dots: stay a year";

  const pageFill = "color-mix(in oklab, var(--hs-ground-2) 76%, var(--hs-ink))";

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
            <path data-morph d={MOON_D} />
          </clipPath>
          {/* Moon body: lit amber on the outer (left) limb, deepening toward the accent. */}
          <radialGradient id={ids.moon} cx="26%" cy="36%" r="78%">
            <stop offset="0%" stopColor="var(--hs-accent-2)" />
            <stop offset="48%" stopColor="var(--hs-accent)" />
            <stop offset="100%" stopColor="color-mix(in oklab, var(--hs-accent) 80%, var(--hs-charcoal))" />
          </radialGradient>
          {/* Faint darker inner edge: a ring just outside the bite circle. */}
          <radialGradient id={ids.edge} gradientUnits="userSpaceOnUse" cx={BITE.cx} cy={BITE.cy} r={BITE.R + 16}>
            <stop offset="74%" stopColor="var(--hs-charcoal)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--hs-charcoal)" stopOpacity="0" />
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

        {/* Year: two pages fanned out behind the front tile. */}
        <g data-page-l style={{ opacity: 0 }}>
          <path d={TILE_D} transform="translate(100 100) scale(0.95) translate(-100 -100)" fill={pageFill} />
        </g>
        <g data-page-r style={{ opacity: 0 }}>
          <path d={TILE_D} transform="translate(100 100) scale(0.95) translate(-100 -100)" fill={pageFill} />
        </g>

        {/* Night: three small stars. Outside the clip so they sit in the hollow. */}
        {STARS.map(([x, y, r], i) => (
          <circle key={i} data-star cx={x} cy={y} r={r} fill="color-mix(in oklab, var(--hs-accent) 72%, var(--hs-cream))" style={{ opacity: 1 }} />
        ))}

        <g data-body>
          <g clipPath={`url(#${ids.clip})`}>
            <g data-fill-moon>
              <rect x="0" y="0" width="200" height="200" fill={`url(#${ids.moon})`} />
              <rect x="0" y="0" width="200" height="200" fill={`url(#${ids.edge})`} />
            </g>
            <rect data-fill-tile x="0" y="0" width="200" height="200" fill={`url(#${ids.tile})`} style={{ opacity: 0 }} />
            {/* Header band: the one accent on the calendar. */}
            <rect data-band x="0" y="20" width="200" height="34" fill="var(--hs-accent)" style={{ opacity: 0 }} />
            {/* Year: twelve month dots inside the taller band. */}
            {Array.from({ length: 12 }, (_, i) => (
              <circle key={i} data-dot cx={49 + i * 9.3} cy="44" r="2.3" fill="var(--hs-cream)" style={{ opacity: 0 }} />
            ))}
            {/* Three raised blank bars. */}
            {[0, 1, 2].map((i) => (
              <g key={i} data-bar style={{ opacity: 0 }}>
                <rect x="50" y={72 + i * 24 + 1} width={i === 0 ? 100 : i === 1 ? 78 : 60} height="11" rx="5.5" fill="rgba(27,26,23,0.06)" />
                <rect x="50" y={72 + i * 24} width={i === 0 ? 100 : i === 1 ? 78 : 60} height="11" rx="5.5" fill={`url(#${ids.bar})`} />
                <rect x="50" y={72 + i * 24} width={i === 0 ? 100 : i === 1 ? 78 : 60} height="1" rx="0.5" fill="rgba(255,255,255,0.55)" />
              </g>
            ))}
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
