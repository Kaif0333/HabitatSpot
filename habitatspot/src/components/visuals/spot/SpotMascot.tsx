"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { useMode } from "@/components/mode/ModeProvider";
import { SpotFlat } from "./SpotFlat";

/**
 * Spot — the HabitatSpot mascot. A soft clay orb/pin with two eyes and a warm
 * window glow, rendered with React Three Fiber; a flat SVG twin stands in
 * before hydration and wherever WebGL is unavailable, so scenes never break.
 *
 * Contract (do not change without updating every scene):
 *   <SpotMascot expression="idle" size={160} follow />
 * - expression: idle (breathing + occasional blink) | happy | sleepy | oops | thinking
 * - size: rendered box in px (square)
 * - follow: pupils and a slight head tilt follow the pointer (off under reduced motion)
 * - className: applied to the wrapper
 */
export type SpotExpression = "idle" | "happy" | "sleepy" | "oops" | "thinking";

export type SpotMascotProps = {
  expression?: SpotExpression;
  size?: number;
  follow?: boolean;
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

export function SpotMascot({ expression = "idle", size = 160, follow = false, className }: SpotMascotProps) {
  const { reducedMotion } = useMode();
  const hostRef = useRef<HTMLDivElement>(null);
  const hasWebGL = useSyncExternalStore(noop, probeWebGL, () => false);
  const [active, setActive] = useState(true);

  // Pause the render loop while Spot is scrolled out of view.
  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), { rootMargin: "80px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={hostRef}
      className={className}
      style={{ width: size, height: size, position: "relative", flex: "none" }}
      aria-hidden="true"
      data-spot-expression={expression}
    >
      {hasWebGL ? (
        <SpotCanvas
          expression={expression}
          size={size}
          follow={follow && !reducedMotion}
          still={reducedMotion}
          active={active}
          hostRef={hostRef}
        />
      ) : (
        <SpotFlat expression={expression} size={size} />
      )}
    </div>
  );
}

export default SpotMascot;
