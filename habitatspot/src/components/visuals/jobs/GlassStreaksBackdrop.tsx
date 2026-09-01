"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMode } from "@/components/mode/ModeProvider";

/**
 * Jobs hero backdrop: daylight through frosted glass.
 * A fullscreen quad with a small fragment shader draws four wide diagonal light
 * bands (lower-left to upper-right) in the mode accent, the secondary accent and
 * a pale "daylight" tone over the ground colour. Each band breathes slowly and
 * drifts a few pixels on a sine, so it always returns to where it started: no
 * seam, no travel, nothing that reads as neon or an aurora. A real frosted layer
 * (backdrop blur 24 px, 60 % ground) sits on top so any headline stays readable.
 * Colours come from the live tokens and are re-read on mode/theme change.
 * The loop pauses off-screen; reduced motion freezes the bands.
 */

type Rgb = [number, number, number];

const FALLBACK = {
  ground: "#f5f7fb",
  accent: "#3a5bff",
  accent2: "#7b61ff",
  surface: "#ffffff",
  accentSoft: "#e6e8ff",
};

function hexToRgb(hex: string, fb: string): Rgb {
  const h = (hex || fb).trim().replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  if (Number.isNaN(n) || full.length !== 6) return hexToRgb(fb, "#000000");
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

type Palette = { ground: Rgb; accent: Rgb; accent2: Rgb; bright: Rgb; isDark: boolean };

function readPalette(): Palette {
  if (typeof document === "undefined") {
    return {
      ground: hexToRgb(FALLBACK.ground, FALLBACK.ground),
      accent: hexToRgb(FALLBACK.accent, FALLBACK.accent),
      accent2: hexToRgb(FALLBACK.accent2, FALLBACK.accent2),
      bright: hexToRgb(FALLBACK.surface, FALLBACK.surface),
      isDark: false,
    };
  }
  const cs = getComputedStyle(document.documentElement);
  const read = (name: string, fb: string) => cs.getPropertyValue(name).trim() || fb;
  const isDark = document.documentElement.classList.contains("dark");
  return {
    ground: hexToRgb(read("--hs-ground", FALLBACK.ground), FALLBACK.ground),
    accent: hexToRgb(read("--hs-accent", FALLBACK.accent), FALLBACK.accent),
    accent2: hexToRgb(read("--hs-accent-2", FALLBACK.accent2), FALLBACK.accent2),
    // In the dark theme the "daylight" band is the lifted accent-soft tone, not white.
    bright: isDark
      ? hexToRgb(read("--hs-accent-soft", FALLBACK.accentSoft), FALLBACK.accentSoft)
      : hexToRgb(read("--hs-surface", FALLBACK.surface), FALLBACK.surface),
    isDark,
  };
}

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// Bands are gaussian profiles across a diagonal axis. Widths are large so the
// edges are already soft before the CSS frost; the frost does the rest.
const FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uRes;
  uniform vec3 uGround;
  uniform vec3 uAccent;
  uniform vec3 uAccent2;
  uniform vec3 uBright;
  uniform float uStrength;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }

  float band(float d, float w) {
    float x = d / w;
    return exp(-x * x);
  }

  void main() {
    float aspect = uRes.x / max(uRes.y, 1.0);
    vec2 p = vec2(vUv.x * aspect, vUv.y);
    // Diagonal axis, lower-left to upper-right, about 34 degrees.
    float a = 0.593;
    float across = p.y * cos(a) - p.x * sin(a);

    float t = uTime;
    // Each band: base position, tiny 2px-ish sine drift, slow brightness breathing.
    float c0 = 0.08 + 0.012 * sin(t * 0.21 + 0.0);
    float c1 = 0.42 + 0.012 * sin(t * 0.17 + 1.9);
    float c2 = 0.72 + 0.012 * sin(t * 0.19 + 3.4);
    float c3 = -0.22 + 0.012 * sin(t * 0.15 + 5.1);

    float b0 = band(across - c0, 0.13) * (0.82 + 0.18 * sin(t * 0.39 + 0.4));
    float b1 = band(across - c1, 0.15) * (0.82 + 0.18 * sin(t * 0.33 + 2.2));
    float b2 = band(across - c2, 0.12) * (0.82 + 0.18 * sin(t * 0.36 + 4.0));
    float b3 = band(across - c3, 0.11) * (0.82 + 0.18 * sin(t * 0.29 + 1.1));

    // The frost above halves all of this, so the raw bands are stronger than they look.
    vec3 col = uGround;
    col = mix(col, uAccent2, b0 * 0.62 * uStrength);
    col = mix(col, uBright, b1 * 1.0 * uStrength);
    col = mix(col, uAccent, b2 * 0.55 * uStrength);
    col = mix(col, uAccent2, b3 * 0.42 * uStrength);

    // A whisper of daylight along the top edge.
    col = mix(col, uBright, smoothstep(0.86, 1.0, vUv.y) * 0.3 * uStrength);

    // Fine grain so the frost has something to bite on.
    float g = hash(gl_FragCoord.xy) - 0.5;
    col += g * 0.014;

    gl_FragColor = vec4(col, 1.0);
  }
`;

function Streaks({ palette, still }: { palette: Palette; still: boolean }) {
  const { size, invalidate } = useThree();
  const mat = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uRes: { value: new THREE.Vector2(1, 1) },
      uGround: { value: new THREE.Vector3() },
      uAccent: { value: new THREE.Vector3() },
      uAccent2: { value: new THREE.Vector3() },
      uBright: { value: new THREE.Vector3() },
      uStrength: { value: 1 },
    }),
    [],
  );

  // Every uniform is written inside the frame callback (never in an effect), so
  // the material ref is only ever touched by the render loop. Effects just ask
  // for a frame when something changed, which matters in "demand" mode.
  useEffect(() => {
    invalidate();
  }, [palette, size.width, size.height, invalidate]);

  useFrame((_, delta) => {
    const m = mat.current;
    if (!m) return;
    const u = m.uniforms;
    u.uGround.value.set(...palette.ground);
    u.uAccent.value.set(...palette.accent);
    u.uAccent2.value.set(...palette.accent2);
    u.uBright.value.set(...palette.bright);
    u.uStrength.value = palette.isDark ? 0.85 : 1;
    u.uRes.value.set(size.width, size.height);
    if (!still) u.uTime.value += Math.min(delta, 0.1);
  });

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial ref={mat} vertexShader={VERT} fragmentShader={FRAG} uniforms={uniforms} depthTest={false} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** Static CSS version of the same bands: paints before WebGL is ready and stands in when it is missing. */
function CssBands() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0"
      style={{
        background: [
          "linear-gradient(56deg, transparent 0%, color-mix(in srgb, var(--hs-accent-2) 45%, transparent) 14%, transparent 30%)",
          "linear-gradient(56deg, transparent 32%, color-mix(in srgb, var(--hs-surface) 70%, transparent) 46%, transparent 62%)",
          "linear-gradient(56deg, transparent 64%, color-mix(in srgb, var(--hs-accent) 40%, transparent) 76%, transparent 90%)",
          "var(--hs-ground)",
        ].join(","),
      }}
    />
  );
}

function hasWebgl(): boolean {
  if (typeof document === "undefined") return true;
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

export type GlassStreaksBackdropProps = {
  demo?: boolean;
  className?: string;
  /** Anything placed on top of the frost (the hero headline). */
  children?: React.ReactNode;
};

export function GlassStreaksBackdrop({ demo = true, className = "", children }: GlassStreaksBackdropProps) {
  const { reducedMotion } = useMode();
  const wrap = useRef<HTMLDivElement>(null);
  const [palette, setPalette] = useState<Palette>(() => readPalette());
  const [visible, setVisible] = useState(true);
  const [webgl] = useState(() => hasWebgl());

  // Tokens follow <html data-mode> and .dark.
  useEffect(() => {
    const update = () => setPalette(readPalette());
    const mo = new MutationObserver(update);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode", "class", "style"] });
    return () => mo.disconnect();
  }, []);

  // Pause off-screen.
  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const still = reducedMotion;
  const frameloop = still ? "demand" : visible ? "always" : "never";

  const headline = demo ? (
    <div className="relative z-[2] flex h-full flex-col items-center justify-center gap-4 px-8 text-center">
      <span className="text-[12px] font-semibold uppercase tracking-[0.16em] text-hs-accent">Jobs</span>
      <h2 className="hs-display text-[clamp(2.4rem,6vw,4.5rem)] leading-[0.98] font-semibold text-hs-ink">Any work, near you.</h2>
      <p className="max-w-md text-[15px] leading-relaxed text-hs-ink-2">Shifts, gigs and full-time roles, posted by the people who hire. No agent in between.</p>
    </div>
  ) : (
    children
  );

  return (
    <div ref={wrap} className={`${demo ? "absolute inset-0" : "relative"} overflow-hidden ${className}`}>
      <CssBands />
      {webgl && (
        <Canvas
          frameloop={frameloop}
          dpr={[1, 1.5]}
          flat
          gl={{ alpha: false, antialias: false, powerPreference: "low-power" }}
          orthographic
          camera={{ position: [0, 0, 1], near: 0, far: 2 }}
          resize={{ scroll: false }}
          className="!absolute !inset-0"
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
        >
          <Streaks palette={palette} still={still} />
        </Canvas>
      )}
      {/* Frosted glass: the real thing, sized to the whole backdrop so the headline never meets a raw band. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-[1]"
        style={{
          background: "color-mix(in srgb, var(--hs-ground) 60%, transparent)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
        }}
      />
      {/* Thin fixed highlight along the top edge. */}
      <div aria-hidden="true" className="absolute inset-x-0 top-0 z-[1] h-px" style={{ background: "color-mix(in srgb, var(--hs-surface) 70%, transparent)" }} />
      {headline}
    </div>
  );
}

export default GlassStreaksBackdrop;
