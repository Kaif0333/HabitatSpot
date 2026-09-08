/**
 * The motion module - the one place that decides how anything on HabitatSpot moves.
 *
 * Plain English for a non-technical reader:
 *
 *  - Every speed and every easing curve on the site is written down once, in
 *    `src/app/globals.css`, as a design token (`--hs-dur-fast`, `--hs-ease-out`
 *    and so on). This file *reads* those tokens at runtime and turns them into
 *    the numbers the animation library needs. Nothing here invents a speed, so
 *    changing 250ms to 220ms in the stylesheet changes the whole site.
 *  - It then names seven movements - fadeUp, stagger, sheetIn, thumbSlide,
 *    cardHover, chipSelect, skeletonToContent. Screens ask for one by name.
 *    No screen writes its own timing.
 *  - Every movement has a second, "designed still" version for people who have
 *    asked their device to reduce motion. Still does not mean broken: the panel
 *    is simply already open, the card simply does not lift. Nothing is missing;
 *    the page is calmer.
 *  - Finally it holds the rule that no element may be animated by two tools at
 *    once (see `claimAnimationOwner`), because that is how animations start
 *    fighting each other and jitter.
 *
 * This file is deliberately free of React so it can be read by a test, by a
 * server component and by the browser alike. The hook lives next door in
 * `src/hooks/useSceneMotion.ts`.
 */

import type { Transition, Variants } from "motion/react";

/* ---------------------------------------------------------------------------
   1. Reading the tokens
   ------------------------------------------------------------------------ */

/** An easing curve, in the two shapes the animation library understands. */
export type MotionEase = [number, number, number, number] | ((t: number) => number);

/** The design tokens, converted into the units the animation library wants. */
export type MotionTokens = {
  /** hover, focus, a small colour change - `--hs-dur-fast`, in seconds */
  fast: number;
  /** menus, dialogs opening, a card lift - `--hs-dur-base`, in seconds */
  base: number;
  /** sheets, page-level reveals - `--hs-dur-slow`, in seconds */
  slow: number;
  /** the whole-page colour change when the mode changes - `--hs-dur-mode` */
  mode: number;
  /** the gap between one list item and the next: half of the fast step */
  stagger: number;
  /** `--hs-ease-out`: starts fast, settles gently. The everyday curve. */
  easeOut: MotionEase;
  /** `--hs-ease-spring`: the same feel as the CSS spring, as a curve */
  easeSpring: MotionEase;
  /** the interface spring: short, with almost no bounce */
  spring: { stiffness: number; damping: number };
};

/**
 * The names of the CSS custom properties this module reads. If a name here
 * stops existing in globals.css the value falls back and the site still works
 * - it just stops being changeable from the stylesheet.
 */
export const MOTION_TOKEN_NAMES = {
  fast: "--hs-dur-fast",
  base: "--hs-dur-base",
  slow: "--hs-dur-slow",
  mode: "--hs-dur-mode",
  easeOut: "--hs-ease-out",
  easeSpring: "--hs-ease-spring",
  springStiffness: "--hs-spring-stiffness",
  springDamping: "--hs-spring-damping",
} as const;

/**
 * What the server renders with. There is no stylesheet and no browser on the
 * server, so the honest answer is "no motion at all": zero-length movements,
 * which is exactly the designed-still form. The real values are read on the
 * first browser render, before anything has had a chance to animate.
 */
export const SERVER_MOTION_TOKENS: MotionTokens = {
  fast: 0,
  base: 0,
  slow: 0,
  mode: 0,
  stagger: 0,
  easeOut: (t) => t,
  easeSpring: (t) => t,
  // The interface spring, as named in the design system (02-design-system.md
  // section 4). These two are not durations and not colours; they live here
  // because the stylesheet has no token for them yet - see the ticket report.
  spring: { stiffness: 400, damping: 32 },
};

/** "150ms" or "0.4s" turns into seconds. Anything else returns null. */
export function parseCssSeconds(raw: string): number | null {
  const value = raw.trim().toLowerCase();
  const ms = /^(-?\d*\.?\d+)ms$/.exec(value);
  if (ms) return Number(ms[1]) / 1000;
  const s = /^(-?\d*\.?\d+)s$/.exec(value);
  if (s) return Number(s[1]);
  return null;
}

/** "cubic-bezier(0.22, 1, 0.36, 1)" turns into [0.22, 1, 0.36, 1]. */
export function parseCubicBezier(raw: string): [number, number, number, number] | null {
  const match = /^cubic-bezier\(([^)]+)\)$/.exec(raw.trim().toLowerCase());
  if (!match) return null;
  const parts = match[1].split(",").map((p) => Number(p.trim()));
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) return null;
  return [parts[0], parts[1], parts[2], parts[3]];
}

/**
 * "linear(0, 0.006, 0.025 2.8%, ...)" turns into a curve function.
 *
 * Plain English: CSS can describe a spring as a long list of sample points and
 * the browser joins them with straight lines. This does the same joining in
 * JavaScript, so the spring the animation library plays is the very same curve
 * as the one written in the stylesheet - not an approximation of it.
 */
export function parseLinearEasing(raw: string): ((t: number) => number) | null {
  const match = /^linear\(([^)]+)\)$/.exec(raw.trim().toLowerCase());
  if (!match) return null;

  const stops: { value: number; at: number | null }[] = [];
  for (const chunk of match[1].split(",")) {
    const bits = chunk.trim().split(/\s+/);
    const value = Number(bits[0]);
    if (!Number.isFinite(value)) return null;
    if (bits.length === 1) {
      stops.push({ value, at: null });
      continue;
    }
    // A stop may carry one or two positions; two positions means the value is
    // held flat between them, which is the same as two stops of equal value.
    for (const position of bits.slice(1)) {
      const percent = /^(-?\d*\.?\d+)%$/.exec(position);
      if (!percent) return null;
      stops.push({ value, at: Number(percent[1]) / 100 });
    }
  }
  if (stops.length < 2) return null;

  // The first and last stops always have a position, and positions never go
  // backwards - that is what the CSS specification says.
  if (stops[0].at === null) stops[0].at = 0;
  if (stops[stops.length - 1].at === null) stops[stops.length - 1].at = 1;
  let highest = stops[0].at ?? 0;
  for (const stop of stops) {
    if (stop.at === null) continue;
    stop.at = Math.max(stop.at, highest);
    highest = stop.at;
  }
  // Anything still without a position is spread evenly between its neighbours.
  for (let i = 0; i < stops.length; i += 1) {
    if (stops[i].at !== null) continue;
    let end = i;
    while (stops[end].at === null) end += 1;
    const from = stops[i - 1].at as number;
    const to = stops[end].at as number;
    const steps = end - (i - 1);
    for (let j = i; j < end; j += 1) stops[j].at = from + ((to - from) * (j - (i - 1))) / steps;
    i = end - 1;
  }

  const points = stops as { value: number; at: number }[];
  return (t: number) => {
    if (t <= points[0].at) return points[0].value;
    const last = points[points.length - 1];
    if (t >= last.at) return last.value;
    for (let i = 1; i < points.length; i += 1) {
      const a = points[i - 1];
      const b = points[i];
      if (t > b.at) continue;
      const span = b.at - a.at;
      if (span <= 0) return b.value;
      return a.value + ((t - a.at) / span) * (b.value - a.value);
    }
    return last.value;
  };
}

/** Read every motion token off an element (the page root, in practice). */
export function readMotionTokens(element?: Element | null): MotionTokens {
  if (typeof document === "undefined" || typeof getComputedStyle !== "function") {
    return SERVER_MOTION_TOKENS;
  }
  const root = element ?? document.documentElement;
  const style = getComputedStyle(root);
  const read = (name: string) => style.getPropertyValue(name).trim();

  const fast = parseCssSeconds(read(MOTION_TOKEN_NAMES.fast)) ?? SERVER_MOTION_TOKENS.fast;
  const base = parseCssSeconds(read(MOTION_TOKEN_NAMES.base)) ?? SERVER_MOTION_TOKENS.base;
  const slow = parseCssSeconds(read(MOTION_TOKEN_NAMES.slow)) ?? SERVER_MOTION_TOKENS.slow;
  const mode = parseCssSeconds(read(MOTION_TOKEN_NAMES.mode)) ?? SERVER_MOTION_TOKENS.mode;

  const easeOut = parseCubicBezier(read(MOTION_TOKEN_NAMES.easeOut)) ?? SERVER_MOTION_TOKENS.easeOut;
  const springCurve = read(MOTION_TOKEN_NAMES.easeSpring);
  const easeSpring = parseLinearEasing(springCurve) ?? parseCubicBezier(springCurve) ?? easeOut;

  const stiffness = Number(read(MOTION_TOKEN_NAMES.springStiffness));
  const damping = Number(read(MOTION_TOKEN_NAMES.springDamping));

  return {
    fast,
    base,
    slow,
    mode,
    // One list item after another: half the fast step. Slower than this and a
    // list of eight starts to feel like it is being read out to you.
    stagger: fast / 2,
    easeOut,
    easeSpring,
    spring: {
      stiffness:
        Number.isFinite(stiffness) && stiffness > 0 ? stiffness : SERVER_MOTION_TOKENS.spring.stiffness,
      damping: Number.isFinite(damping) && damping > 0 ? damping : SERVER_MOTION_TOKENS.spring.damping,
    },
  };
}

// Read once per page load and share the answer: the speeds do not change when
// the mode or the theme changes, so re-reading would only cost work.
let cached: MotionTokens | null = null;

/** The tokens, read from the stylesheet on first use. */
export function motionTokens(): MotionTokens {
  if (typeof document === "undefined") return SERVER_MOTION_TOKENS;
  if (!cached) cached = readMotionTokens();
  return cached;
}

/** Forget the cached tokens, then read them again. */
export function refreshMotionTokens(): MotionTokens {
  cached = null;
  return motionTokens();
}

/* ---------------------------------------------------------------------------
   2. One tool per element
   ------------------------------------------------------------------------ */

/**
 * The attribute that says which tool owns an element's movement. Every element
 * this module hands props to carries it, and the GSAP helper stamps it too.
 */
export const MOTION_OWNER_ATTR = "data-hs-anim";

export type MotionOwner = "motion" | "gsap" | "css";

/** The smallest thing we need from an element, so this is testable anywhere. */
export type OwnableElement = {
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
};

/**
 * Claim an element for one animation tool.
 *
 * Plain English: two animation tools moving the same element fight over it and
 * the result stutters. This marks the element with the tool that owns it, and
 * complains loudly the moment a second tool tries to take it. The fix is
 * always the same - put a wrapper element in between and give each tool one.
 */
export function claimAnimationOwner(element: OwnableElement, owner: MotionOwner): void {
  const current = element.getAttribute(MOTION_OWNER_ATTR);
  if (current && current !== owner) {
    const message =
      `Two animation tools on one element. It is already animated by "${current}", ` +
      `so "${owner}" must not touch it as well. Wrap it and give each tool its own element.`;
    if (process.env.NODE_ENV === "production") {
      console.error(message);
      return;
    }
    throw new Error(message);
  }
  element.setAttribute(MOTION_OWNER_ATTR, owner);
}

/* ---------------------------------------------------------------------------
   3. The seven named movements
   ------------------------------------------------------------------------ */

/**
 * How far things travel. Kept short on purpose: a long slide reads as a page
 * loading badly. These are the only distances written down in the project, and
 * they live here for the same reason the speeds do.
 */
export const MOTION_DISTANCE = {
  /** a nudge - chips, small labels */
  sm: "0.25rem",
  /** the everyday arrival distance for a block of content */
  md: "0.75rem",
  /** a sheet or a panel coming up from the bottom */
  lg: "100%",
  /** the card hover lift: two pixels, and one shadow step in CSS */
  lift: "-2px",
} as const;

export const MOTION_VARIANT_NAMES = [
  "fadeUp",
  "stagger",
  "sheetIn",
  "thumbSlide",
  "cardHover",
  "chipSelect",
  "skeletonToContent",
] as const;

export type MotionVariantName = (typeof MOTION_VARIANT_NAMES)[number];

/** The props an element needs in order to move. Spread onto a `motion` tag. */
export type SceneMotionProps = {
  variants: Variants;
  initial: string | false;
  animate: string;
  exit?: string;
  whileHover?: string;
  whileTap?: string;
  transition: Transition;
  /** the one-tool-per-element stamp */
  "data-hs-anim": MotionOwner;
  /** "yes" when this element is showing the designed still version */
  "data-hs-still": "yes" | "no";
};

/** One named movement, ready to use. */
export type SceneMotion = {
  /** which movement this is */
  name: MotionVariantName;
  /** true when this is the designed still version */
  still: boolean;
  /** spread this onto the element */
  props: SceneMotionProps;
};

type BuiltMotion = Omit<SceneMotionProps, "data-hs-anim" | "data-hs-still">;

/** What the founder reads in the gallery, plus the recipe. */
export type MotionVariantSpec = {
  name: MotionVariantName;
  /** the plain-English name */
  label: string;
  /** where it is used */
  usedWhere: string;
  /** what it does normally */
  technique: string;
  /** what it does instead when the device asks for less motion */
  stillNote: string;
  /** which tokens it is built from - shown on the demo page */
  tokens: readonly string[];
  build: (tokens: MotionTokens, still: boolean) => BuiltMotion;
};

const timing = (duration: number, ease: MotionEase, still: boolean): Transition =>
  still ? { duration: 0 } : { duration, ease };

export const MOTION_VARIANTS: Record<MotionVariantName, MotionVariantSpec> = {
  fadeUp: {
    name: "fadeUp",
    label: "Fade up",
    usedWhere: "Headlines, paragraphs and whole scene blocks arriving on a page.",
    technique: "Rises a short distance and fades in over the slow step.",
    stillNote: "The block is simply already there, in its final position.",
    tokens: ["--hs-dur-slow", "--hs-ease-out"],
    build: (t, still) => ({
      variants: {
        hidden: { opacity: still ? 1 : 0, y: still ? 0 : MOTION_DISTANCE.md },
        visible: { opacity: 1, y: 0 },
        gone: { opacity: still ? 1 : 0, y: still ? 0 : `-${MOTION_DISTANCE.md}` },
      },
      initial: "hidden",
      animate: "visible",
      exit: "gone",
      transition: timing(t.slow, t.easeOut, still),
    }),
  },

  stagger: {
    name: "stagger",
    label: "Stagger",
    usedWhere: "A list, a row of chips or a grid of cards arriving together.",
    technique:
      "The container hands its children the same arrival, each one starting half the fast step after the one before.",
    stillNote: "Every child arrives at once, so nothing implies an order.",
    tokens: ["--hs-dur-fast"],
    build: (t, still) => ({
      // The container itself does not move; it only sets the rhythm and passes
      // the state names down, so each child animates with its own variant.
      variants: { hidden: {}, visible: {} },
      initial: "hidden",
      animate: "visible",
      exit: "hidden",
      transition: {
        staggerChildren: still ? 0 : t.stagger,
        delayChildren: still ? 0 : t.stagger,
      },
    }),
  },

  sheetIn: {
    name: "sheetIn",
    label: "Sheet in",
    usedWhere: "The filter sheet, the bottom sheets on a phone and dialogs.",
    technique: "Rises from below over the slow step and settles; leaves the same way.",
    stillNote: "The sheet is open immediately, with no travel.",
    tokens: ["--hs-dur-slow", "--hs-ease-out"],
    build: (t, still) => ({
      variants: {
        closed: { opacity: still ? 1 : 0, y: still ? 0 : MOTION_DISTANCE.lg },
        open: { opacity: 1, y: 0 },
      },
      initial: "closed",
      animate: "open",
      exit: "closed",
      transition: timing(t.slow, t.easeOut, still),
    }),
  },

  thumbSlide: {
    name: "thumbSlide",
    label: "Thumb slide",
    usedWhere: "The glass mode toggle's thumb, and any other sliding selection.",
    technique: "A short spring carries the thumb across; the tint crosses over underneath.",
    stillNote: "The thumb jumps to the chosen side and the tint changes at once.",
    tokens: ["--hs-ease-spring", "--hs-dur-base"],
    build: (t, still) => ({
      // A sliding thumb is a layout animation: the element does not know where
      // it is going, only that it should spring when it gets moved.
      variants: { thumb: {} },
      initial: false,
      animate: "thumb",
      transition: still
        ? { duration: 0 }
        : { type: "spring", stiffness: t.spring.stiffness, damping: t.spring.damping },
    }),
  },

  cardHover: {
    name: "cardHover",
    label: "Card hover",
    usedWhere: "Every listing, job and article card.",
    technique: "Two pixels of lift over the fast step. One shadow step comes from CSS.",
    stillNote: "No lift at all - the shadow alone marks the card under the pointer.",
    tokens: ["--hs-dur-fast", "--hs-ease-out"],
    build: (t, still) => ({
      variants: {
        rest: { y: 0 },
        lifted: { y: still ? 0 : MOTION_DISTANCE.lift },
        pressed: { y: 0 },
      },
      initial: "rest",
      animate: "rest",
      whileHover: "lifted",
      whileTap: "pressed",
      transition: timing(t.fast, t.easeOut, still),
    }),
  },

  chipSelect: {
    name: "chipSelect",
    label: "Chip select",
    usedWhere: "Filter chips, the direct-owner switch, any small on or off choice.",
    technique: "The soft accent fill springs up behind the label. Only the fill moves.",
    stillNote: "The fill is simply on or off.",
    tokens: ["--hs-dur-fast", "--hs-ease-spring"],
    build: (t, still) => ({
      variants: {
        off: { opacity: 0, scale: still ? 1 : 0.92 },
        on: { opacity: 1, scale: 1 },
      },
      initial: "off",
      animate: "on",
      exit: "off",
      transition: timing(t.fast, t.easeSpring, still),
    }),
  },

  skeletonToContent: {
    name: "skeletonToContent",
    label: "Skeleton to content",
    usedWhere: "Every card and panel that loads: the grey bars becoming the real thing.",
    technique:
      "The bars and the content are stacked in the same space and cross-fade over the base step, so the page never jumps.",
    stillNote: "The content replaces the bars at once, still without a jump.",
    tokens: ["--hs-dur-base", "--hs-ease-out"],
    build: (t, still) => ({
      variants: {
        hidden: { opacity: 0 },
        shown: { opacity: 1 },
      },
      initial: "hidden",
      animate: "shown",
      exit: "hidden",
      transition: timing(t.base, t.easeOut, still),
    }),
  },
};

/** Build one named movement. Prefer the `useSceneMotion` hook in components. */
export function sceneMotion(name: MotionVariantName, tokens: MotionTokens, still: boolean): SceneMotion {
  const built = MOTION_VARIANTS[name].build(tokens, still);
  return {
    name,
    still,
    props: { ...built, "data-hs-anim": "motion", "data-hs-still": still ? "yes" : "no" },
  };
}

/**
 * The props a *child* of a staggered container should get: the variants and
 * the timing, but not `initial` or `animate` - those are inherited from the
 * parent, which is what makes the stagger work at all.
 */
export function staggerChild(scene: SceneMotion) {
  return {
    variants: scene.props.variants,
    transition: scene.props.transition,
    "data-hs-anim": scene.props["data-hs-anim"],
    "data-hs-still": scene.props["data-hs-still"],
  };
}
