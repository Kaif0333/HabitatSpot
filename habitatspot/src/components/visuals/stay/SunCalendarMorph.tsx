"use client";

import { useId, useMemo, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useMode } from "@/components/mode/ModeProvider";
import { Segmented } from "@/components/visuals/shared/Segmented";

gsap.registerPlugin(MorphSVGPlugin, ScrollTrigger, useGSAP);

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

/** Contact shadow shared by the vector object and the clay render that rests on it. */
const CLAY_SHADOW = "drop-shadow(0 2px 3px rgba(27,26,23,0.10)) drop-shadow(10px 22px 28px rgba(27,26,23,0.20))";

/** The approved clay calendar: the real render Month rests on. */
const CALENDAR_SRC = "/assets/icons/stay-icon-calendar-512.webp";
/** The clay tile fills 84% of its icon frame and the vector tile 72% of the viewBox, so the
    render is drawn at 86% of the box to land exactly on the vector silhouette. */
const CLAY_SCALE = 0.86;

const DUR = 0.75;
const EASE = "power3.inOut";
/** Desktop scroll distance the whole morph is scrubbed over. */
const SCRUB_LENGTH = 600;
/** Length of one settling phase in timeline seconds, when the scroll drives the morph. */
const PHASE = 1.1;

type Selector = ReturnType<typeof gsap.utils.selector>;

/**
 * Adds one settling phase to a timeline: the object taking up `state`, every delay measured
 * from `at`. One function serves both drivers, so the gallery control and the scroll-scrubbed
 * page run exactly the same choreography. `overwrite` is "auto" for the control (a new pick
 * interrupts the last one) and false for the scroll timeline (scrubbing back must replay it).
 */
function addPhase(
  tl: gsap.core.Timeline,
  q: Selector,
  state: StayLength,
  d: number,
  at: number,
  overwrite: "auto" | false,
) {
  const isCal = state !== "night";
  const isYear = state === "year";
  const outIn = isCal ? "power3.out" : "power2.in";

  // Both the clip outline and the rim-light outline morph together.
  tl.to(
    q("[data-morph]"),
    { morphSVG: { shape: isCal ? TILE_D : MOON_D, shapeIndex: 0 }, duration: d, ease: EASE, overwrite },
    at,
  );
  // Shading crossfade: shaded clay moon <-> matte tile body.
  tl.to(q("[data-fill-moon]"), { opacity: isCal ? 0 : 1, duration: d * 0.8, ease: "power2.inOut", overwrite }, at);
  tl.to(q("[data-fill-tile]"), { opacity: isCal ? 1 : 0, duration: d * 0.8, ease: "power2.inOut", overwrite }, at);
  // Stars settle in one after another once the moon has formed; they leave first.
  tl.to(
    q("[data-star]"),
    {
      opacity: isCal ? 0 : 1,
      scale: isCal ? 0.4 : 1,
      transformOrigin: "50% 50%",
      duration: isCal ? d * 0.3 : d * 0.5,
      stagger: isCal ? 0 : d * 0.12,
      ease: isCal ? "power2.in" : "back.out(2)",
      overwrite,
    },
    at + (isCal ? 0 : d * 0.55),
  );
  // Header band drops in from the top edge; taller for the year.
  tl.to(
    q("[data-band]"),
    {
      opacity: isCal ? 1 : 0,
      y: isCal ? 0 : -18,
      scaleY: isYear ? 1.3 : 1,
      transformOrigin: "50% 0%",
      duration: d * 0.7,
      ease: outIn,
      overwrite,
    },
    at + (isCal ? d * 0.35 : 0),
  );
  // Bars rise in with a stagger; they sit lower under the taller year band.
  tl.to(
    q("[data-bar]"),
    {
      opacity: isCal ? 1 : 0,
      scaleX: isCal ? 1 : 0.6,
      y: isYear ? 10 : 0,
      transformOrigin: "left center",
      duration: d * 0.6,
      stagger: isCal ? d * 0.08 : 0,
      ease: outIn,
      overwrite,
    },
    at + (isCal ? d * 0.45 : 0),
  );
  // Year: twelve month dots in the band, and two pages fanned out behind.
  tl.to(
    q("[data-dot]"),
    {
      opacity: isYear ? 1 : 0,
      scale: isYear ? 1 : 0.3,
      transformOrigin: "50% 50%",
      duration: d * 0.45,
      stagger: isYear ? d * 0.03 : 0,
      ease: isYear ? "back.out(2.2)" : "power2.in",
      overwrite,
    },
    at + (isYear ? d * 0.5 : 0),
  );
  tl.to(
    q("[data-page-l]"),
    {
      opacity: isYear ? 1 : 0,
      rotation: isYear ? -7 : 0,
      x: isYear ? -18 : 0,
      y: isYear ? 5 : 0,
      transformOrigin: "50% 50%",
      duration: d * 0.7,
      ease: isYear ? "power3.out" : "power2.in",
      overwrite,
    },
    at + (isYear ? d * 0.25 : 0),
  );
  tl.to(
    q("[data-page-r]"),
    {
      opacity: isYear ? 1 : 0,
      rotation: isYear ? 7 : 0,
      x: isYear ? 18 : 0,
      y: isYear ? 5 : 0,
      transformOrigin: "50% 50%",
      duration: d * 0.7,
      ease: isYear ? "power3.out" : "power2.in",
      overwrite,
    },
    at + (isYear ? d * 0.25 : 0),
  );
  // The clay calendar is the resting state for Month: the real render fades in as the morph
  // reaches 100%, and leaves again as the pages fan out for Year.
  const rests = state === "month";
  tl.to(
    q("[data-clay]"),
    { opacity: rests ? 1 : 0, duration: rests ? d * 0.45 : d * 0.3, ease: "power2.inOut", overwrite },
    at + (rests ? d * 0.75 : 0),
  );
}

export type SunCalendarMorphProps = {
  /** What moves the object: the page scroll (landing page) or the segmented control (gallery). */
  driver?: "scroll" | "control";
  /** Controlled value for the control driver; omit for the built-in state. */
  value?: StayLength;
  onChange?: (v: StayLength) => void;
  /** Scroll container for the scroll driver; defaults to the window. */
  scroller?: HTMLElement | null;
  /** Rendered size in px (square). */
  size?: number;
  className?: string;
};

/**
 * One SVG object that morphs between a clay crescent moon (Night), a calendar tile
 * (Month) and a fanned stack of calendar pages with a taller header carrying twelve
 * month dots (Year). The morphing path is a clipPath; everything inside (the shaded
 * fills, the rim light, the header band, the bars, the dots) is revealed or hidden
 * through it. At Month the approved clay calendar render fades in on top, so the
 * resting state is a real object and only the transition is vector.
 *
 * The moon stands in for the sun by the founder's decision of 29 August; the calendar
 * end of the morph is unchanged.
 */
export function SunCalendarMorph({
  driver = "control",
  value,
  onChange,
  scroller,
  size = 220,
  className,
}: SunCalendarMorphProps) {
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

  const root = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  useGSAP(
    () => {
      const el = root.current;
      // Reduced motion renders the two resting states instead; there is nothing to drive.
      if (!el || reducedMotion) return;
      const q = gsap.utils.selector(el);

      // Resting night: the moon breathes very slightly and the stars twinkle very slowly
      // (opacity 0.7 to 1, each on its own 3 to 5 s cycle). Nothing loops elsewhere.
      const breath = gsap.to(q("[data-body]"), {
        scale: 1.02,
        transformOrigin: "50% 50%",
        duration: 2.8,
        ease: "sine.inOut",
        yoyo: true,
        repeat: -1,
        paused: true,
      });
      const twinkles = q("[data-twinkle]").map((node, i) =>
        gsap.to(node, {
          opacity: 0.7,
          duration: TWINKLE[i % TWINKLE.length],
          delay: i * 0.45,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
          paused: true,
        }),
      );
      let resting: boolean | null = null;
      const setResting = (on: boolean) => {
        if (on === resting) return;
        resting = on;
        // pause(0) also returns the moon to scale 1 and the stars to full opacity.
        if (on) {
          breath.play();
          twinkles.forEach((t) => t.play());
        } else {
          breath.pause(0);
          twinkles.forEach((t) => t.pause(0));
        }
      };

      if (driver === "control") {
        const instant = first.current;
        first.current = false;
        addPhase(gsap.timeline(), q, state, instant ? 0 : DUR, 0, "auto");
        setResting(state === "night");
        return;
      }

      // Scroll driver: rest at Night, then one timeline through Month and Year.
      first.current = false;
      addPhase(gsap.timeline(), q, "night", 0, 0, "auto");
      const build = () => {
        const tl = gsap.timeline({ paused: true });
        addPhase(tl, q, "month", 1, 0, false);
        addPhase(tl, q, "year", 1, PHASE, false);
        return tl;
      };
      const scrollEl = scroller ?? undefined;

      // Night rests until the scroll says otherwise; the triggers below correct it at once
      // if the reader has already scrolled past the start.
      setResting(true);
      const mm = gsap.matchMedia();
      // Desktop: the page scroll scrubs the whole morph over 600 px.
      mm.add("(min-width: 1024px)", () => {
        const tl = build();
        ScrollTrigger.create({
          animation: tl,
          trigger: el,
          scroller: scrollEl,
          start: "top 70%",
          end: `+=${SCRUB_LENGTH}`,
          scrub: 0.6,
          onUpdate: (self) => setResting(self.progress < 0.001),
        });
      });
      // Mobile: it plays through once, when half the object has come on screen.
      mm.add("(max-width: 1023.98px)", () => {
        const tl = build();
        tl.eventCallback("onUpdate", () => setResting(tl.progress() < 0.001));
        ScrollTrigger.create({
          trigger: el,
          scroller: scrollEl,
          start: "center bottom",
          once: true,
          onEnter: () => tl.play(),
        });
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [state, reducedMotion, driver, scroller] },
  );

  const nightLabel = "A crescent moon with five small stars: stay one night";
  const monthLabel = "A clay calendar tile: stay a month";
  const label =
    reducedMotion || state === "night"
      ? driver === "scroll" && !reducedMotion
        ? "A crescent moon that becomes a calendar as the page scrolls: stay one night, a month or a year"
        : nightLabel
      : state === "month"
        ? monthLabel
        : "A fanned stack of calendar pages with twelve month dots: stay a year";

  /* The tile body is the clay cream in every mode and theme, so the vector tile and the clay
     render that rests on it are one object; only the accent band follows the mode. */
  const pageFill = "color-mix(in oklab, var(--hs-clay-cream) 78%, var(--hs-charcoal))";
  const clay = Math.round(size * CLAY_SCALE);

  const object = (
    <svg viewBox="0 0 200 200" width={size} height={size} role="img" aria-label={label} style={{ filter: CLAY_SHADOW }}>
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
        {/* Tile body: clay cream almost everywhere, the light only a soft bloom near the
            upper-left corner, so the fill tween reads amber to ivory. */}
        <radialGradient id={ids.tile} cx="32%" cy="22%" r="78%">
          <stop offset="0%" stopColor="color-mix(in oklab, var(--hs-clay-cream) 62%, var(--hs-cream))" />
          <stop offset="30%" stopColor="color-mix(in oklab, var(--hs-clay-cream) 88%, var(--hs-cream))" />
          <stop offset="66%" stopColor="var(--hs-clay-cream)" />
          <stop offset="100%" stopColor="color-mix(in oklab, var(--hs-clay-cream) 88%, var(--hs-charcoal))" />
        </radialGradient>
        <linearGradient id={ids.bar} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="color-mix(in oklab, var(--hs-clay-cream) 72%, var(--hs-cream))" />
          <stop offset="100%" stopColor="color-mix(in oklab, var(--hs-clay-cream) 86%, var(--hs-charcoal))" />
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
          {/* Header band: the one accent on the calendar, the peach second accent. */}
          <rect data-band x="0" y="20" width="200" height="34" fill="var(--hs-accent-2)" style={{ opacity: 0 }} />
          {/* Year: twelve month dots inside the taller band. */}
          {Array.from({ length: 12 }, (_, i) => (
            <circle key={i} data-dot cx={49 + i * 9.3} cy="44" r="2.3" fill="var(--hs-on-accent)" style={{ opacity: 0 }} />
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
  );

  // Reduced motion: the two resting states side by side, no control and no morph.
  if (reducedMotion) {
    return (
      <div ref={root} className={`flex flex-wrap items-center justify-center gap-8 ${className ?? ""}`}>
        {object}
        <Image
          src={CALENDAR_SRC}
          alt={monthLabel}
          width={clay}
          height={clay}
          draggable={false}
          className="select-none"
          style={{ filter: CLAY_SHADOW }}
        />
      </div>
    );
  }

  return (
    <div ref={root} className={`flex flex-col items-center gap-6 ${className ?? ""}`}>
      <div className="relative" style={{ width: size, height: size }}>
        {object}
        {/* The real clay render, resting exactly on the vector silhouette at Month. */}
        <Image
          data-clay
          src={CALENDAR_SRC}
          alt=""
          width={clay}
          height={clay}
          draggable={false}
          className="pointer-events-none absolute left-1/2 top-1/2 select-none"
          style={{ opacity: 0, marginLeft: -clay / 2, marginTop: -clay / 2, filter: CLAY_SHADOW }}
        />
      </div>

      {driver === "control" && <Segmented options={OPTIONS} value={state} onChange={setState} label="Stay length" />}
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
