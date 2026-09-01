"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { motion } from "motion/react";
import { useMode } from "@/components/mode/ModeProvider";

/**
 * Jobs hero: daylight through frosted glass, with the headline composed on top.
 *
 * Three layers of light live behind a real sheet of frost (backdrop blur):
 *  1. four wide diagonal bands (lower-left to upper-right) in the mode accent,
 *     the secondary accent and a pale daylight tone. Each one drifts sideways
 *     by up to 8% of the width on its own slow period (9–14 s) and breathes in
 *     brightness and width, so the light visibly moves without ever travelling
 *     off-screen or reading as neon;
 *  2. eight soft bokeh discs (80–320 px) in the two accents, each on its own
 *     figure-of-eight path;
 *  3. a faint caustic shimmer in the top-right corner: low-amplitude noise
 *     ridges that slide like light refracted through the glass.
 * All of it is one fragment shader on a fullscreen quad. Colours are read from
 * the live tokens and re-read on mode/theme change. The loop pauses off-screen
 * and freezes under reduced motion (the frozen frame is composed to look good).
 *
 * The hero copy sits left-aligned in a max-width container on desktop and
 * centred on mobile. Everything on top is real DOM text.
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

function mixRgb(a: Rgb, b: Rgb, k: number): Rgb {
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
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
    // In the dark theme the "daylight" band is moonlight: accent-soft lifted 40% toward the ink, never white.
    bright: isDark
      ? mixRgb(
          hexToRgb(read("--hs-accent-soft", FALLBACK.accentSoft), FALLBACK.accentSoft),
          hexToRgb(read("--hs-ink", FALLBACK.surface), FALLBACK.surface),
          0.4,
        )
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

// Coordinates: p.x runs 0..aspect, p.y runs 0..1, so a length of 1.0 is one
// stage height. Band drift is expressed as a fraction of the width.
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
  uniform float uDark;

  const float TAU = 6.28318530718;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p = p * 2.03 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  float band(float d, float w) {
    float x = d / w;
    return exp(-x * x);
  }

  // Soft bokeh disc: bright core, gentle edge, slightly denser rim like a real
  // out-of-focus highlight. r is the radius in stage-height units.
  float disc(vec2 p, vec2 c, float r) {
    float d = length(p - c) / r;
    float body = smoothstep(1.0, 0.55, d);
    float rim = smoothstep(0.62, 0.92, d) * smoothstep(1.02, 0.94, d);
    return body + rim * 0.35;
  }

  void main() {
    float aspect = uRes.x / max(uRes.y, 1.0);
    vec2 p = vec2(vUv.x * aspect, vUv.y);
    float t = uTime;

    // ---- 1. light bands ---------------------------------------------------
    // Diagonal axis, lower-left to upper-right, about 34 degrees.
    float a = 0.593;
    float sa = sin(a);
    float ca = cos(a);

    // Sideways drift: peak-to-peak 8% of the width, periods 9-14 s, phases offset.
    float amp = 0.04 * aspect;
    float x0 = amp * sin(TAU * t / 11.0 + 0.0);
    float x1 = amp * 1.1 * sin(TAU * t / 14.0 + 1.9);
    float x2 = amp * 0.9 * sin(TAU * t / 9.5 + 3.6);
    float x3 = amp * sin(TAU * t / 12.5 + 5.1);

    float ac0 = p.y * ca - (p.x - x0) * sa;
    float ac1 = p.y * ca - (p.x - x1) * sa;
    float ac2 = p.y * ca - (p.x - x2) * sa;
    float ac3 = p.y * ca - (p.x - x3) * sa;

    // Breathing: brightness and width swell on their own slow periods.
    float br0 = 0.74 + 0.26 * sin(TAU * t / 8.5 + 0.4);
    float br1 = 0.74 + 0.26 * sin(TAU * t / 10.0 + 2.2);
    float br2 = 0.74 + 0.26 * sin(TAU * t / 9.0 + 4.0);
    float br3 = 0.74 + 0.26 * sin(TAU * t / 13.0 + 1.1);
    float w0 = 0.13 * (1.0 + 0.16 * sin(TAU * t / 12.0 + 2.6));
    float w1 = 0.16 * (1.0 + 0.16 * sin(TAU * t / 10.5 + 0.7));
    float w2 = 0.12 * (1.0 + 0.16 * sin(TAU * t / 13.5 + 4.4));
    float w3 = 0.11 * (1.0 + 0.16 * sin(TAU * t / 9.0 + 3.0));

    float b0 = band(ac0 - 0.08, w0) * br0;
    float b1 = band(ac1 - 0.42, w1) * br1;
    float b2 = band(ac2 - 0.72, w2) * br2;
    float b3 = band(ac3 + 0.22, w3) * br3;

    // The frost above halves all of this, so the raw bands are stronger than they look.
    vec3 col = uGround;
    col = mix(col, uAccent2, b0 * 0.85 * uStrength);
    col = mix(col, uBright, b1 * 1.0 * uStrength);
    col = mix(col, uAccent, b2 * 0.80 * uStrength);
    col = mix(col, uAccent2, b3 * 0.55 * uStrength);

    // A whisper of daylight along the top edge.
    col = mix(col, uBright, smoothstep(0.86, 1.0, vUv.y) * 0.3 * uStrength);

    // ---- 2. bokeh discs ---------------------------------------------------
    // Each disc: base centre (fraction of width, fraction of height), radius px,
    // path amplitude px, two periods, colour (0 = accent, 1 = accent-2).
    float H = max(uRes.y, 1.0);
    float bk = (uDark > 0.5 ? 0.36 : 0.22) * uStrength;

    vec2 c;
    float d;
    // disc 1: large violet, upper right
    c = vec2(0.78 * aspect, 0.70) + vec2(46.0 * sin(TAU * t / 19.0 + 0.3), 30.0 * sin(TAU * t / 13.0 + 1.2)) / H;
    d = disc(p, c, 300.0 / H);
    col = mix(col, uAccent2, d * bk * 0.8);
    // disc 2: large blue, right middle
    c = vec2(0.62 * aspect, 0.30) + vec2(54.0 * sin(TAU * t / 23.0 + 2.1), 36.0 * sin(TAU * t / 15.0 + 4.0)) / H;
    d = disc(p, c, 240.0 / H);
    col = mix(col, uAccent, d * bk * 0.7);
    // disc 3: medium violet, far right low
    c = vec2(0.93 * aspect, 0.22) + vec2(40.0 * sin(TAU * t / 17.0 + 4.4), 44.0 * sin(TAU * t / 11.0 + 0.9)) / H;
    d = disc(p, c, 160.0 / H);
    col = mix(col, uAccent2, d * bk * 1.0);
    // disc 4: small blue, upper middle
    c = vec2(0.50 * aspect, 0.82) + vec2(38.0 * sin(TAU * t / 14.0 + 1.5), 26.0 * sin(TAU * t / 21.0 + 3.3)) / H;
    d = disc(p, c, 110.0 / H);
    col = mix(col, uAccent, d * bk * 1.1);
    // disc 5: small violet, top right corner
    c = vec2(0.90 * aspect, 0.88) + vec2(30.0 * sin(TAU * t / 12.0 + 5.2), 34.0 * sin(TAU * t / 16.0 + 2.6)) / H;
    d = disc(p, c, 80.0 / H);
    col = mix(col, uAccent2, d * bk * 1.2);
    // disc 6: medium blue, lower left (behind the CTA, very faint)
    c = vec2(0.14 * aspect, 0.12) + vec2(44.0 * sin(TAU * t / 20.0 + 3.8), 28.0 * sin(TAU * t / 12.5 + 5.6)) / H;
    d = disc(p, c, 200.0 / H);
    col = mix(col, uAccent, d * bk * 0.5);
    // disc 7: small violet, upper left (behind the eyebrow, very faint)
    c = vec2(0.22 * aspect, 0.86) + vec2(32.0 * sin(TAU * t / 15.5 + 0.8), 30.0 * sin(TAU * t / 18.0 + 4.7)) / H;
    d = disc(p, c, 120.0 / H);
    col = mix(col, uAccent2, d * bk * 0.55);
    // disc 8: medium blue, lower right
    c = vec2(0.80 * aspect, 0.06) + vec2(50.0 * sin(TAU * t / 22.0 + 2.9), 32.0 * sin(TAU * t / 13.5 + 1.7)) / H;
    d = disc(p, c, 180.0 / H);
    col = mix(col, uAccent, d * bk * 0.85);

    // ---- 3. caustic shimmer, top right -----------------------------------
    vec2 q = p * 3.2;
    vec2 warp = vec2(fbm(q + vec2(t * 0.045, -t * 0.03)), fbm(q + vec2(-t * 0.035, t * 0.05) + 4.1));
    float n = fbm(q + 1.8 * warp + vec2(t * 0.02, 0.0));
    float ridge = 1.0 - abs(2.0 * n - 1.0);
    ridge = pow(ridge, 5.0);
    vec2 corner = (vUv - vec2(1.0, 1.0)) * vec2(1.0, 1.35);
    float mask = 1.0 - smoothstep(0.05, 1.0, length(corner));
    col = mix(col, uBright, ridge * mask * 0.9 * uStrength);

    // Fine grain so the frost has something to bite on.
    float g = hash(gl_FragCoord.xy) - 0.5;
    col += g * 0.014;

    gl_FragColor = vec4(col, 1.0);
  }
`;

// The frozen frame (reduced motion / no frame loop) is composed at this time.
const STILL_TIME = 5.2;

function Streaks({ palette, still }: { palette: Palette; still: boolean }) {
  const { size, invalidate } = useThree();
  const mat = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: STILL_TIME },
      uRes: { value: new THREE.Vector2(1, 1) },
      uGround: { value: new THREE.Vector3() },
      uAccent: { value: new THREE.Vector3() },
      uAccent2: { value: new THREE.Vector3() },
      uBright: { value: new THREE.Vector3() },
      uStrength: { value: 1 },
      uDark: { value: 0 },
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
    u.uStrength.value = palette.isDark ? 0.88 : 1;
    u.uDark.value = palette.isDark ? 1 : 0;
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
          "radial-gradient(300px circle at 78% 30%, color-mix(in srgb, var(--hs-accent-2) 22%, transparent), transparent 70%)",
          "radial-gradient(240px circle at 62% 70%, color-mix(in srgb, var(--hs-accent) 18%, transparent), transparent 70%)",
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

function ArrowIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-0.5">
      <path d="M3 8h9.5M8.5 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The hero copy that proves the backdrop works: real text, real buttons, brand type scale. */
function HeroCopy({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <div className="relative z-[2] flex h-full w-full items-center">
      <div className="mx-auto w-full max-w-[1200px] px-6 py-10 sm:px-10 lg:px-16">
        <div className="flex flex-col items-center text-center md:max-w-[34rem] md:items-start md:text-left">
          <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-hs-muted">Jobs</span>
          <h2
            className="hs-display mt-4 max-w-[12ch] font-semibold text-hs-ink"
            style={{ fontSize: "clamp(40px, 6vw, 72px)", lineHeight: 1.02, letterSpacing: "-0.02em" }}
          >
            Any work, near you.
          </h2>
          <p className="mt-4 max-w-[42ch] text-[17px] leading-[1.5] text-hs-ink-2 md:text-[18px]" style={{ textWrap: "pretty" }}>
            Shifts, gigs and full-time roles, posted by the people who hire. No agent in between.
          </p>
          <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
            <motion.button
              type="button"
              whileHover={reducedMotion ? undefined : { y: -2 }}
              whileTap={reducedMotion ? undefined : { scale: 0.98 }}
              transition={{ type: "spring", stiffness: 500, damping: 30 }}
              className="inline-flex h-12 items-center justify-center rounded-full bg-hs-accent px-6 text-[15px] font-semibold text-[var(--hs-cream)] shadow-[0_1px_2px_color-mix(in_srgb,var(--hs-ink)_10%,transparent),0_8px_20px_-8px_color-mix(in_srgb,var(--hs-accent)_45%,transparent)] hover:shadow-[0_2px_4px_color-mix(in_srgb,var(--hs-ink)_10%,transparent),0_14px_28px_-10px_color-mix(in_srgb,var(--hs-accent)_60%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hs-accent"
              style={{ transition: "background-color var(--hs-dur-mode) var(--hs-ease-out), box-shadow var(--hs-dur-base) var(--hs-ease-out)" }}
            >
              Find work near me
            </motion.button>
            <button
              type="button"
              className="group inline-flex h-12 items-center gap-1.5 text-[15px] font-medium text-hs-ink underline decoration-hs-line decoration-[1.5px] underline-offset-[6px] hover:decoration-hs-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hs-accent"
              style={{ transition: "text-decoration-color var(--hs-dur-base) var(--hs-ease-out), color var(--hs-dur-mode) var(--hs-ease-out)" }}
            >
              Post a job
              <ArrowIcon />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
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

  // Frost: a touch denser over the copy on the left, more open on the right where the light lives.
  // Light theme averages 60% ground, dark 45%.
  const frost = palette.isDark
    ? "linear-gradient(90deg, color-mix(in srgb, var(--hs-ground) 52%, transparent) 0%, color-mix(in srgb, var(--hs-ground) 38%, transparent) 100%)"
    : "linear-gradient(90deg, color-mix(in srgb, var(--hs-ground) 68%, transparent) 0%, color-mix(in srgb, var(--hs-ground) 52%, transparent) 100%)";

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
          background: frost,
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
        }}
      />
      {/* Thin fixed highlight along the top edge. */}
      <div aria-hidden="true" className="absolute inset-x-0 top-0 z-[1] h-px" style={{ background: "color-mix(in srgb, var(--hs-surface) 70%, transparent)" }} />
      {demo ? <HeroCopy reducedMotion={reducedMotion} /> : children}
    </div>
  );
}

export default GlassStreaksBackdrop;
