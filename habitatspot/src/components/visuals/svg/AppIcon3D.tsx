"use client";

import { useMemo, useSyncExternalStore } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { pinGeometry } from "./LogoMark";
import { AppIcon, IconGround, type AppIconProps } from "./AppIconPreview";
import { useHsTokens } from "../three/useHsTokens";

/**
 * The app icon as the card draws it: the master pin extruded into a rounded 3D
 * object, cream matte clay, with a soft peach glow in the doorway recess. Same
 * cream body, same peach glow and the same three-light rig as Spot, so the icon
 * and the mascot read as one family instead of two drawings of one idea.
 *
 * Geometry comes from `pinGeometry()` — the same locked numbers as the SVG — so
 * nothing here is a second drawing of the mark. The arch is a real opening; a
 * cream plate set back behind it carries the emissive peach, which is what makes
 * it read as a lit recess rather than a hole.
 *
 * Static object, so the canvas runs on `frameloop="demand"`: it draws when the
 * tokens or the size change and then sleeps. Where WebGL is missing (and in the
 * screenshot exports if ever needed) the flat `AppIcon` renders instead — the
 * documented fallback, not a second design.
 *
 * The icon PNGs are still exported from the flat face today. The face is shown
 * for review in the "3D face" row on /icon-export; when the founder signs it
 * off, the app-icon stages there swap `AppIcon` for `AppIcon3D` and
 * `node scripts/export-icons.mjs` reshoots public/icons and public/splash.
 */

/** The pin is 22.5 of the 24 grid units tall; the ortho camera works in those units. */
const PIN_H = 22.5;
const DEPTH = 3.2;
/** Locked brand peach: the icon is mode-neutral, so this never follows the accent. */
const PEACH = "#F4A261";

/* WebGL support is probed once per page. */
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

/** The dark theme is decided by the ground, exactly as Spot decides it. */
function isDarkGround(hex: string): boolean {
  const h = hex.replace("#", "").trim();
  if (h.length !== 6) return false;
  const n = Number.parseInt(h, 16);
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255 < 0.5;
}

/** The mark as a THREE.Shape, y up, centred on the visible pin. */
function buildShapes(): { solid: THREE.Shape; pin: THREE.Shape } {
  const g = pinGeometry();
  const cy = g.cy;
  const y = (v: number) => -v; // SVG y grows downward; three's grows up

  const outline = (s: THREE.Shape) => {
    s.moveTo(g.cx, y(g.tipY));
    s.bezierCurveTo(g.cx - g.tipX, y(g.tipY - g.nearTip), g.cx - g.r, y(cy + g.bulge), g.cx - g.r, y(cy));
    // left point over the top to the right point
    s.absarc(g.cx, y(cy), g.r, Math.PI, 0, true);
    s.bezierCurveTo(g.cx + g.r, y(cy + g.bulge), g.cx + g.tipX, y(g.tipY - g.nearTip), g.cx, y(g.tipY));
    s.closePath();
  };

  const solid = new THREE.Shape();
  outline(solid);

  const pin = new THREE.Shape();
  outline(pin);
  const arch = new THREE.Path();
  const { x0, x1, top, bottom, ra } = g.arch;
  arch.moveTo(x0, y(bottom));
  arch.lineTo(x0, y(top + ra));
  arch.absarc(g.cx, y(top + ra), ra, Math.PI, 0, true);
  arch.lineTo(x1, y(bottom));
  arch.closePath();
  pin.holes.push(arch);

  return { solid, pin };
}

/** Centre the visible pin on the origin: x 3-21, y -1 to -23.5 on the 24 grid. */
function centreOffset(): [number, number] {
  const g = pinGeometry();
  return [-(g.cx), (g.cy - g.r + g.tipY) / 2];
}

function PinRig({ cream, ground, isDark }: { cream: string; ground: string; isDark: boolean }) {
  const { solid, pin } = useMemo(() => buildShapes(), []);
  const [dx, dy] = useMemo(() => centreOffset(), []);

  const body = useMemo(
    () =>
      new THREE.ExtrudeGeometry(pin, {
        depth: DEPTH,
        bevelEnabled: true,
        bevelThickness: 0.75,
        bevelSize: 0.75,
        bevelOffset: 0,
        bevelSegments: 6,
        curveSegments: 64,
      }),
    [pin],
  );
  const plate = useMemo(() => new THREE.ShapeGeometry(solid, 64), [solid]);

  return (
    <group position={[dx, dy, 0]}>
      {/* the same rig as Spot: soft sky fill, warm key above, cool rim lower-left */}
      <hemisphereLight args={[isDark ? "#e8e2d8" : "#ffffff", ground, isDark ? 0.55 : 0.9]} />
      <directionalLight position={[6, 22, 18]} intensity={isDark ? 1.5 : 2.3} color="#fff7ee" />
      <directionalLight position={[-16, -10, -8]} intensity={isDark ? 1.5 : 1.0} color="#cfd9e6" />

      {/* cream plate set back behind the arch: the recess reads as lit, not hollow */}
      <mesh geometry={plate} position={[0, 0, 0.2]} scale={0.985}>
        <meshStandardMaterial color={cream} emissive={PEACH} emissiveIntensity={0.6} roughness={0.9} metalness={0} />
      </mesh>

      <mesh geometry={body} position={[0, 0, -DEPTH / 2]}>
        <meshStandardMaterial color={cream} roughness={0.82} metalness={0} />
      </mesh>
    </group>
  );
}

/**
 * The 3D icon on the same ground as the flat face. `mark` is the VISIBLE pin as
 * a fraction of the canvas, so 0.56 really is 56 % here.
 */
export function AppIcon3D({ size = 96, label, shape = "squircle", shadow = true, mark = 0.58 }: AppIconProps) {
  const tokens = useHsTokens();
  const hasWebGL = useSyncExternalStore(noop, probeWebGL, () => false);
  const isDark = isDarkGround(tokens.ground);

  if (!hasWebGL) return <AppIcon size={size} label={label} shape={shape} shadow={shadow} mark={mark / 0.9375} />;

  return (
    <IconGround size={size} shape={shape} shadow={shadow} label={label}>
      <Canvas
        orthographic
        frameloop="demand"
        dpr={[1, 2]}
        gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
        camera={{ position: [0, 0, 60], near: 1, far: 200, zoom: (size * mark) / PIN_H }}
        style={{ width: size, height: size, display: "block", background: "transparent" }}
        resize={{ scroll: false }}
      >
        <PinRig cream={tokens.cream} ground={tokens.ground} isDark={isDark} />
      </Canvas>
    </IconGround>
  );
}

/** Gallery / export stage: three sizes, same as the flat preview. */
export function AppIcon3DPreview() {
  return (
    <div className="flex items-end gap-8">
      {[180, 96, 48].map((s) => (
        <div key={s} className="flex flex-col items-center gap-3">
          <AppIcon3D size={s} label={`HabitatSpot app icon, ${s} px`} />
          <span className="hs-tabular text-[11px] text-hs-muted">{s}</span>
        </div>
      ))}
    </div>
  );
}

export default AppIcon3D;
