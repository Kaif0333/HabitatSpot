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
/* Geometry. Every silhouette is SAMPLES points in clockwise order,    */
/* indexed by the same polar angle from the tile's centre, so MorphSVG */
/* maps them one-to-one: the crescent's tips fold exactly into the     */
/* tile's right-hand corners and its bite flattens into the right edge.*/
/* ------------------------------------------------------------------ */
const SAMPLES = 96;
const CX = 100; // viewBox centre (0 0 200 200)

type Pt = [number, number];

/** Superellipse radius: n=2 circle, larger n = squarer with soft corners. */
function squircle(theta: number, R: number, n: number) {
  const c = Math.abs(Math.cos(theta));
  const s = Math.abs(Math.sin(theta));
  return R / Math.pow(Math.pow(c, n) + Math.pow(s, n), 1 / n);
}

/** Closed smooth path through ordered points (Catmull-Rom to cubic Bezier). */
function smoothClosedPath(pts: Pt[]): string {
  const n = pts.length;
  const f = (v: number) => v.toFixed(2);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + " Z";
}

/** Polar samples around a centre, one per tile angle. */
function polarPoints(cx: number, cy: number, rOf: (t: number) => number): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i < SAMPLES; i++) {
    const t = (i / SAMPLES) * Math.PI * 2;
    const r = rOf(t);
    pts.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]);
  }
  return pts;
}

/* The moon: a disc, centred left, with a second circle bitten out of its right side.
   The bite shares the moon's centre line, so both tips are symmetric and the limb is
   thick and plump on the left with a wide open hollow on the right. */
const MOON = { cx: 92, cy: 100, R: 58 };
const BITE = { cx: 114, cy: 100, R: 50 };
/** Samples spent on the bite (the tile's right edge); the rest trace the outer limb. */
const BITE_SAMPLES = 24;

function crescentPoints(): Pt[] {
  const d = BITE.cx - MOON.cx;
  const a = (d * d + MOON.R * MOON.R - BITE.R * BITE.R) / (2 * d);
  const h = Math.sqrt(MOON.R * MOON.R - a * a);
  const tipMoon = Math.atan2(h, a); // lower tip seen from the moon's centre
  const tipBite = Math.atan2(h, a - d); // lower tip seen from the bite's centre
  const half = BITE_SAMPLES / 2;
  const outerN = SAMPLES - BITE_SAMPLES;
  const pts: Pt[] = [];
  for (let i = 0; i < SAMPLES; i++) {
    if (i < half) {
      // Bite midpoint (faces right) down to the lower tip.
      const phi = Math.PI - (i / half) * (Math.PI - tipBite);
      pts.push([BITE.cx + BITE.R * Math.cos(phi), BITE.cy + BITE.R * Math.sin(phi)]);
    } else if (i <= half + outerN) {
      // Outer limb: lower tip, round the bottom, left and top, to the upper tip.
      const theta = tipMoon + ((i - half) / outerN) * (Math.PI * 2 - 2 * tipMoon);
      pts.push([MOON.cx + MOON.R * Math.cos(theta), MOON.cy + MOON.R * Math.sin(theta)]);
    } else {
      // Upper tip back along the bite to its midpoint.
      const phi = -tipBite - ((i - half - outerN) / half) * (Math.PI - tipBite);
      pts.push([BITE.cx + BITE.R * Math.cos(phi), BITE.cy + BITE.R * Math.sin(phi)]);
    }
  }
  return pts;
}

const MOON_D = smoothClosedPath(crescentPoints());

/** Calendar tile: squarer, same footprint, sampled from the true centre. */
const TILE_D = smoothClosedPath(polarPoints(CX, CX, (t) => squircle(t, 72, 5)));

/* Night sky: five tiny stars, two soft four-point sparkles and three discs,
   resting in the moon's hollow and drifting above-right. */
type Star = { x: number; y: number; r: number; sparkle?: boolean };
const STARS: Star[] = [
  { x: 135, y: 96, r: 7.5, sparkle: true },
  { x: 124, y: 130, r: 2.6 },
  { x: 159, y: 52, r: 5.2, sparkle: true },
  { x: 179, y: 84, r: 2.3 },
  { x: 146, y: 66, r: 1.7 },
];
/** Half-periods of the resting twinkle (full cycle 3.2 to 4.8 s). */
const TWINKLE = [2.0, 1.6, 2.4, 1.8, 2.2];

/** Four-point sparkle with concave sides; a round-joined stroke softens the arms. */
function sparklePath(cx: number, cy: number, R: number) {
  const k = 0.28 * R;
  const f = (v: number) => v.toFixed(2);
  return (
    `M${f(cx)} ${f(cy - R)}` +
    ` C${f(cx)} ${f(cy - k)} ${f(cx + k)} ${f(cy)} ${f(cx + R)} ${f(cy)}` +
    ` C${f(cx + k)} ${f(cy)} ${f(cx)} ${f(cy + k)} ${f(cx)} ${f(cy + R)}` +
    ` C${f(cx)} ${f(cy + k)} ${f(cx - k)} ${f(cy)} ${f(cx - R)} ${f(cy)}` +
    ` C${f(cx - k)} ${f(cy)} ${f(cx)} ${f(cy - k)} ${f(cx)} ${f(cy - R)} Z`
  );
}

/* Star colour: pale amber on the light ground (cream would vanish), warm cream in the dark. */
const STAR_FILL =
  "fill-[color-mix(in_oklab,var(--hs-accent-2)_66%,var(--hs-cream))] dark:fill-[color-mix(in_oklab,var(--hs-cream)_86%,var(--hs-accent-2))]";
const STAR_STROKE =
  "stroke-[color-mix(in_oklab,var(--hs-accent-2)_66%,var(--hs-cream))] dark:stroke-[color-mix(in_oklab,var(--hs-cream)_86%,var(--hs-accent-2))]";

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
 * month dots (Year). The morphing path is a clipPath; everything inside (the shaded
 * fills, the rim light, the header band, the bars, the dots) is revealed or hidden
 * through it.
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
      shade: `hs-scm-shade-${uid}`,
      edge: `hs-scm-edge-${uid}`,
      rim: `hs-scm-rim-${uid}`,
      rimMask: `hs-scm-rim-mask-${uid}`,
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

      // Both the clip outline and the rim-light outline morph together.
      gsap.to(q("[data-morph]"), {
        morphSVG: { shape: isCal ? TILE_D : MOON_D, shapeIndex: 0 },
        duration: d,
        ease: EASE,
        overwrite: "auto",
      });
      // Shading crossfade: shaded clay moon <-> matte tile body.
      gsap.to(q("[data-fill-moon]"), { opacity: isCal ? 0 : 1, duration: d * 0.8, ease: "power2.inOut", overwrite: "auto" });
      gsap.to(q("[data-fill-tile]"), { opacity: isCal ? 1 : 0, duration: d * 0.8, ease: "power2.inOut", overwrite: "auto" });
      // Stars settle in one after another once the moon has formed; they leave first.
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
      // Resting night: the moon breathes very slightly and the stars twinkle very slowly
      // (opacity 0.7 to 1, each on its own 3 to 5 s cycle). Nothing loops elsewhere.
      const body = q("[data-body]");
      const twinkles = q("[data-twinkle]");
      gsap.killTweensOf(body);
      gsap.killTweensOf(twinkles);
      if (!isCal && !reducedMotion) {
        gsap.to(body, {
          scale: 1.02,
          transformOrigin: "50% 50%",
          duration: 2.8,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
        });
        twinkles.forEach((el, i) => {
          gsap.to(el, {
            opacity: 0.7,
            duration: TWINKLE[i % TWINKLE.length],
            delay: d + i * 0.45,
            ease: "sine.inOut",
            yoyo: true,
            repeat: -1,
          });
        });
      } else {
        gsap.to(body, { scale: 1, transformOrigin: "50% 50%", duration: d * 0.5, overwrite: "auto" });
        gsap.set(twinkles, { opacity: 1 });
      }
    },
    { scope, dependencies: [state, reducedMotion] },
  );

  const label =
    state === "night"
      ? "A crescent moon with five small stars: stay one night"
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
          {/* Moon body: lit from the upper-left. Pale cream-amber on the lit limb,
              mid-tone accent-2 through the middle, deeper accent toward the lower-right. */}
          <radialGradient id={ids.moon} gradientUnits="userSpaceOnUse" cx="60" cy="70" r="118">
            <stop offset="0%" stopColor="color-mix(in oklab, var(--hs-accent-2) 50%, var(--hs-cream))" />
            <stop offset="20%" stopColor="color-mix(in oklab, var(--hs-accent-2) 84%, var(--hs-cream))" />
            <stop offset="46%" stopColor="var(--hs-accent-2)" />
            <stop offset="78%" stopColor="var(--hs-accent)" />
            <stop offset="100%" stopColor="color-mix(in oklab, var(--hs-accent) 78%, var(--hs-charcoal))" />
          </radialGradient>
          {/* Form shadow: the lower-right of the limb turns away from the light. */}
          <linearGradient id={ids.shade} gradientUnits="userSpaceOnUse" x1="50" y1="60" x2="128" y2="156">
            <stop offset="0%" stopColor="var(--hs-charcoal)" stopOpacity="0" />
            <stop offset="55%" stopColor="var(--hs-charcoal)" stopOpacity="0" />
            <stop offset="100%" stopColor="var(--hs-charcoal)" stopOpacity="0.26" />
          </linearGradient>
          {/* Faint darker inner edge: a soft ring just outside the bite circle. */}
          <radialGradient id={ids.edge} gradientUnits="userSpaceOnUse" cx={BITE.cx} cy={BITE.cy} r={BITE.R + 16}>
            <stop offset="74%" stopColor="var(--hs-charcoal)" stopOpacity="0.2" />
            <stop offset="100%" stopColor="var(--hs-charcoal)" stopOpacity="0" />
          </radialGradient>
          {/* Rim: a hair of cream light on the upper-left edge, a hair of shadow on the lower-right. */}
          <linearGradient id={ids.rim} gradientUnits="userSpaceOnUse" x1="38" y1="46" x2="126" y2="152">
            <stop offset="0%" stopColor="var(--hs-cream)" stopOpacity="0.9" />
            <stop offset="30%" stopColor="var(--hs-cream)" stopOpacity="0.4" />
            <stop offset="52%" stopColor="var(--hs-cream)" stopOpacity="0" />
            <stop offset="62%" stopColor="var(--hs-charcoal)" stopOpacity="0" />
            <stop offset="100%" stopColor="var(--hs-charcoal)" stopOpacity="0.3" />
          </linearGradient>
          {/* The rim belongs to the outer limb only: the inner curve keeps its soft shadow. */}
          <mask id={ids.rimMask} maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
            <circle cx={MOON.cx} cy={MOON.cy} r={MOON.R + 3} fill="#fff" />
            <circle cx={BITE.cx} cy={BITE.cy} r={BITE.R + 2.5} fill="#000" />
          </mask>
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

        {/* Night: five small stars. Outside the clip so they sit in the hollow and above-right.
            The outer group enters and leaves; the inner group carries the resting twinkle. */}
        {STARS.map((s, i) => (
          <g key={i} data-star style={{ opacity: 1 }}>
            <g data-twinkle style={{ opacity: 1 }}>
              {s.sparkle ? (
                <path d={sparklePath(s.x, s.y, s.r)} className={`${STAR_FILL} ${STAR_STROKE}`} strokeWidth="0.9" strokeLinejoin="round" />
              ) : (
                <circle cx={s.x} cy={s.y} r={s.r} className={STAR_FILL} />
              )}
            </g>
          </g>
        ))}

        <g data-body>
          <g clipPath={`url(#${ids.clip})`}>
            <g data-fill-moon>
              <rect x="0" y="0" width="200" height="200" fill={`url(#${ids.moon})`} />
              <rect x="0" y="0" width="200" height="200" fill={`url(#${ids.shade})`} />
              <rect x="0" y="0" width="200" height="200" fill={`url(#${ids.edge})`} />
              {/* The rim light rides the same outline; half of its stroke shows inside the clip. */}
              <path data-morph d={MOON_D} fill="none" stroke={`url(#${ids.rim})`} strokeWidth="2.4" mask={`url(#${ids.rimMask})`} />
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
