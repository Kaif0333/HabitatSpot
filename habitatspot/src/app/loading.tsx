"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { useMode } from "@/components/mode/ModeProvider";
import { SpotMascot } from "@/components/visuals/spot/SpotMascot";

/**
 * Page-load overlay — the live continuation of the PWA splash screen.
 *
 * Same neutral ground, same icon at 22 % of the short edge, so a launch from
 * the home screen flows from the static splash straight into this without a
 * jump. Once the page has mounted the icon hands over to Spot's idle breathing;
 * under reduced motion, or with no WebGL, the exported icon PNG simply stays.
 */

/** Matches SPLASH_ICON in the icon export sheet. */
const ICON_FRACTION = 0.22;
const ICON = "/icons/icon-512.png";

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

export default function Loading() {
  const { reducedMotion } = useMode();
  const hasWebGL = useSyncExternalStore(noop, probeWebGL, () => false);
  const [px, setPx] = useState(0);

  // 22 % of the short edge, kept in step with the viewport.
  useEffect(() => {
    const measure = () =>
      setPx(Math.round(Math.min(window.innerWidth, window.innerHeight) * ICON_FRACTION));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const breathing = px > 0 && hasWebGL && !reducedMotion;

  return (
    <div
      role="status"
      aria-live="polite"
      className="grid min-h-[60vh] w-full flex-1 place-items-center bg-hs-ground"
    >
      <span className="sr-only">Loading</span>
      {breathing ? (
        <SpotMascot expression="idle" size={px} />
      ) : (
        <Image
          src={ICON}
          alt=""
          width={512}
          height={512}
          priority
          draggable={false}
          className="select-none"
          style={{ width: `${ICON_FRACTION * 100}vmin`, height: "auto" }}
        />
      )}
    </div>
  );
}
