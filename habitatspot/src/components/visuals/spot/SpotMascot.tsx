"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { useMode } from "@/components/mode/ModeProvider";
import { SpotFlat } from "./SpotFlat";

/**
 * Spot — the HabitatSpot mascot. A soft clay orb/pin with two bean eyes and a
 * steady window glow, rendered with React Three Fiber; a flat SVG twin stands
 * in before hydration, and a pre-rendered sprite stands in under reduced motion
 * or where WebGL is unavailable, so scenes never break.
 *
 * Contract (do not change without updating every scene):
 *   <SpotMascot expression="neutral" size={160} follow />
 * - expression: one of the six below ("idle" is still accepted for "neutral")
 * - size: rendered box in px (square)
 * - follow: eyes and a slight head tilt follow the pointer (off under reduced motion)
 * - windowTint: overrides the window glow, whatever mode the page is in
 * - className: applied to the wrapper, which sets its own size and position —
 *   to place Spot in a scene, wrap it rather than passing position classes here
 */
export const SPOT_EXPRESSIONS = [
  "neutral",
  "happy",
  "curious",
  "thinking",
  "sleepy",
  "oops",
] as const;

export type SpotExpression = (typeof SPOT_EXPRESSIONS)[number];

/** "idle" was the old name for "neutral"; both still resolve to the same pose. */
export type SpotExpressionInput = SpotExpression | "idle";

export function spotExpression(e: SpotExpressionInput): SpotExpression {
  return e === "idle" ? "neutral" : e;
}

/** Canvas box on the root hero: the card's 640 px desktop / 320 px mobile. */
export const SPOT_HERO_SIZE = { desktop: 640, mobile: 320 } as const;

/** Share of the square box the figure fills, so callers can size Spot by its drawing. */
export { SPOT_FIGURE_SHARE } from "./SpotFlat";

/** The 1024 px transparent sprites written by `node scripts/export-spot.mjs`. */
export function spotSpriteSrc(expression: SpotExpression): string {
  return `/spot/spot-${expression}-1024.png`;
}

/**
 * The six sprites are on disk: `node scripts/export-spot.mjs` screenshotted the live
 * 3D scene on /spot-export into public/spot. So wherever the 3D scene cannot run —
 * reduced motion, or a machine with no WebGL — Spot is the real clay mascot rather
 * than the flat SVG twin. Set this back to false only if those files are removed.
 */
const SPRITES_READY: boolean = true;

export type SpotMascotProps = {
  expression?: SpotExpressionInput;
  size?: number;
  follow?: boolean;
  /** overrides the window glow colour (the OG composer sets it per composite) */
  windowTint?: string;
  /**
   * Always render the live 3D scene, even under reduced motion. Only the sprite
   * export sheet sets this — otherwise the exporter would screenshot a sprite.
   */
  forceCanvas?: boolean;
  className?: string;
};

const SpotCanvas = dynamic(() => import("./SpotCanvas"), { ssr: false });

/* WebGL support is probed once per page and shared by every Spot. */
let webglProbe: boolean | null = null;
function probeWebGL(): boolean {
  if (webglProbe !== null) return webglProbe;
  try {
    const c = document.createElement("canvas");
    webglProbe = !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    webglProbe = false;
  }
  return webglProbe;
}
const noop = () => () => {};

/** The still fallback: one sprite, breathing on a 4 s CSS opacity cycle. */
function SpotStill({
  expression,
  size,
  breathe,
  windowTint,
}: {
  expression: SpotExpression;
  size: number;
  breathe: boolean;
  windowTint?: string;
}) {
  if (!SPRITES_READY) {
    return <SpotFlat expression={expression} size={size} windowTint={windowTint} />;
  }
  return (
    <>
      <style>{`
        @keyframes hs-spot-breath { 0%, 100% { opacity: 0.9 } 50% { opacity: 1 } }
        .hs-spot-breath { animation: hs-spot-breath 4s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .hs-spot-breath { animation: none; } }
      `}</style>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={spotSpriteSrc(expression)}
        alt=""
        width={size}
        height={size}
        draggable={false}
        className={breathe ? "hs-spot-breath" : undefined}
        style={{ display: "block", width: size, height: size }}
      />
    </>
  );
}

export function SpotMascot({
  expression = "neutral",
  size = 160,
  follow = false,
  windowTint,
  forceCanvas = false,
  className,
}: SpotMascotProps) {
  const { reducedMotion } = useMode();
  const hostRef = useRef<HTMLDivElement>(null);
  const hasWebGL = useSyncExternalStore(noop, probeWebGL, () => false);
  const [active, setActive] = useState(true);
  const pose = spotExpression(expression);

  // Pause the render loop while Spot is scrolled out of view.
  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), { rootMargin: "80px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Live 3D when it is both available and wanted; otherwise the still twin.
  const live = forceCanvas || (hasWebGL && !reducedMotion);

  return (
    <div
      ref={hostRef}
      className={className}
      style={{ width: size, height: size, position: "relative", flex: "none" }}
      aria-hidden="true"
      data-spot-expression={pose}
      data-spot-render={live ? "canvas" : SPRITES_READY ? "sprite" : "flat"}
    >
      {live ? (
        <SpotCanvas
          expression={pose}
          size={size}
          follow={follow && !reducedMotion}
          still={reducedMotion}
          active={active}
          windowTint={windowTint}
          hostRef={hostRef}
        />
      ) : (
        <SpotStill
          expression={pose}
          size={size}
          breathe={!reducedMotion}
          windowTint={windowTint}
        />
      )}
    </div>
  );
}

export default SpotMascot;
