"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { motion } from "motion/react";
import { useMode } from "@/components/mode/ModeProvider";

/**
 * Jobs hero: daylight through frosted glass, with the headline composed on top.
 *
 * Three fixed diagonal bands of light (lower-left to upper-right), evenly
 * spaced along the axis and drawn as wide gaussians, so the light is already
 * soft where it is painted — the blur lives in the shader, not in a
 * full-viewport compositor filter. Over a #F5F7FB ground the bands are the
 * mode accent, a daylight tone and the secondary accent, each pulled ~40%
 * toward the ground so the colour stays milky rather than neon.
 *
 * Motion is one 8 s breath: each band's brightness swings on that period with
 * its own phase, and the whole set drifts 2 px along the axis on a pure sine,
 * so every cycle returns exactly to where it started. Nothing travels, nothing
 * floats, nothing shimmers.
 *
 * The canvas renders on demand at 30 fps, stops entirely off-screen, caps the
 * device pixel ratio at 1.5 and freezes at t = 0 under reduced motion — the
 * frozen frame is composed to look good. This is the one always-on GPU element
 * on the Jobs landing page, and it shares the frame budget with a hero video
 * loop, so the veil above it is a plain translucent wash: no backdrop blur over
 * a playing video.
 *
 * The right-hand third stays quiet by design: that is where the 16:9 hero media
 * sits. Everything on top is real DOM.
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

/**
 * The four colours are read straight from the tokens — in Jobs that is
 * #3A5BFF, #7B61FF, #FFFFFF and the #F5F7FB ground, with no computed mixes.
 * In dark theme the daylight band becomes the accent-soft token (still one
 * token, not a mix), because white light behind a dark ground is not light.
 */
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

// Coordinates: p.x runs 0..aspect, p.y runs 0..1, so a length of 1.0 is one
// stage height and the band offsets below are in stage heights.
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

  const float TAU = 6.28318530718;
  const float BREATH = 8.0;   // seconds: one full breath, drift included
  const float DRIFT_PX = 2.0; // the only travel there is

  // A band is a wide gaussian: the softness is the blur, so nothing downstream
  // has to blur it again.
  float band(float d, float w) {
    float x = d / w;
    return exp(-x * x);
  }

  void main() {
    float aspect = uRes.x / max(uRes.y, 1.0);
    vec2 p = vec2(vUv.x * aspect, vUv.y);
    float t = uTime;

    // Axis across the bands; the bands themselves run lower-left to upper-right
    // at about 34 degrees.
    float sa = 0.55919;
    float ca = 0.82904;

    // One shared 2 px drift on a pure sine: it returns exactly to the start of
    // every breath, and no band travels on its own.
    float drift = (DRIFT_PX / max(uRes.y, 1.0)) * sin(TAU * t / BREATH);
    float ax = p.y * ca - p.x * sa + drift;

    // Brightness breathing only. One period, one phase per band, so t = 0 is a
    // composed frame: the daylight band near its peak, the violet at rest.
    float br0 = 0.72 + 0.28 * sin(TAU * t / BREATH + 0.0);
    float br1 = 0.72 + 0.28 * sin(TAU * t / BREATH + 2.1);
    float br2 = 0.72 + 0.28 * sin(TAU * t / BREATH + 4.2);

    // Fixed widths and fixed, evenly spaced offsets: -0.25, 0.25, 0.75.
    float b0 = band(ax + 0.25, 0.17) * br0;
    float b1 = band(ax - 0.25, 0.19) * br1;
    float b2 = band(ax - 0.75, 0.16) * br2;

    // Saturation clamp: every band sits 35-40% of the way back to the ground,
    // which is what makes it pastel milky instead of a coloured light.
    vec3 cAccent = mix(uAccent, uGround, 0.40);
    vec3 cDay = mix(uBright, uGround, 0.35);
    vec3 cAccent2 = mix(uAccent2, uGround, 0.40);

    vec3 col = uGround;
    col = mix(col, cAccent, b0 * uStrength);
    col = mix(col, cDay, b1 * uStrength);
    col = mix(col, cAccent2, b2 * uStrength);

    // A whisper of daylight along the top edge.
    col = mix(col, cDay, smoothstep(0.88, 1.0, vUv.y) * 0.22 * uStrength);

    gl_FragColor = vec4(col, 1.0);
  }
`;

// 30 fps: the card's throttle. The canvas renders on demand, never faster.
const FRAME_MS = 1000 / 30;

function Streaks({ palette, still, running }: { palette: Palette; still: boolean; running: boolean }) {
  const { size, invalidate } = useThree();
  const mat = useRef<THREE.ShaderMaterial>(null);
  // Shader time is kept here, not taken from the render clock, so the 8 s
  // breath stays true however the frames are throttled. Reduced motion leaves
  // it at 0, which is the composed still.
  const time = useRef(0);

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

  // The clock: one rAF that asks for a frame only once 33.3 ms have passed, and
  // only while the backdrop is on screen and moving.
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      const dt = now - last;
      if (dt < FRAME_MS) return;
      last = now - (dt % FRAME_MS);
      time.current += Math.min(dt, 250) / 1000;
      invalidate();
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [running, invalidate]);

  useFrame(() => {
    const m = mat.current;
    if (!m) return;
    const u = m.uniforms;
    u.uGround.value.set(...palette.ground);
    u.uAccent.value.set(...palette.accent);
    u.uAccent2.value.set(...palette.accent2);
    u.uBright.value.set(...palette.bright);
    u.uStrength.value = palette.isDark ? 0.88 : 1;
    u.uRes.value.set(size.width, size.height);
    u.uTime.value = still ? 0 : time.current;
  });

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial ref={mat} vertexShader={VERT} fragmentShader={FRAG} uniforms={uniforms} depthTest={false} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/**
 * Static CSS version of the same three bands, in the same order and spacing and
 * on the same diagonal (326deg is the axis across bands that run lower-left to
 * upper-right). It paints before WebGL is ready and stands in when it is missing.
 */
function CssBands() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0"
      style={{
        background: [
          "linear-gradient(326deg, transparent 6%, color-mix(in srgb, var(--hs-accent) 34%, transparent) 20%, transparent 34%)",
          "linear-gradient(326deg, transparent 36%, color-mix(in srgb, var(--hs-surface) 60%, transparent) 50%, transparent 64%)",
          "linear-gradient(326deg, transparent 66%, color-mix(in srgb, var(--hs-accent-2) 34%, transparent) 80%, transparent 94%)",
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

/**
 * The hero copy that proves the backdrop works: real text, real buttons, brand
 * type scale, with the 16:9 slot the hero video loop will fill marked out on the
 * right so the light can be judged behind and around it.
 */
function HeroCopy({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <div className="relative z-[2] flex h-full w-full items-center">
      <div className="mx-auto w-full max-w-[1200px] px-6 py-10 sm:px-10 lg:px-16">
        <div className="grid items-center gap-10 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-12">
          <div className="flex flex-col items-center text-center md:items-start md:text-left">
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
                className="inline-flex h-12 items-center justify-center rounded-full bg-hs-accent px-6 text-[15px] font-semibold text-hs-on-accent shadow-[0_1px_2px_color-mix(in_srgb,var(--hs-ink)_10%,transparent),0_8px_20px_-8px_color-mix(in_srgb,var(--hs-accent)_45%,transparent)] hover:shadow-[0_2px_4px_color-mix(in_srgb,var(--hs-ink)_10%,transparent),0_14px_28px_-10px_color-mix(in_srgb,var(--hs-accent)_60%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hs-accent"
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

          {/* Where the hero video loop lands. Marked, not filled: the backdrop
              has to read behind and around it, and this is how that is judged. */}
          <div
            aria-hidden="true"
            className="grid aspect-video w-full place-items-center rounded-[var(--hs-radius-card)] border border-dashed border-hs-line"
          >
            <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-hs-muted">Video loop</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export type GlassStreaksBackdropProps = {
  demo?: boolean;
  className?: string;
  /** Anything placed on top of the frost (the hero headline and its media). */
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
  // On demand while it is on screen (the 30 fps clock lives in Streaks), and
  // stopped outright when it is not.
  const frameloop = visible ? "demand" : "never";

  // The frost is a plain translucent wash of the ground, not a compositor blur:
  // the bands are already soft, and a blur over the whole hero would be paid for
  // on every frame — with a video loop on the right, twice over. It opens up
  // through the middle, where the light has to read, and stays denser at both
  // edges: under the copy on the left and behind the media on the right.
  const frost = palette.isDark
    ? "linear-gradient(90deg, color-mix(in srgb, var(--hs-ground) 50%, transparent) 0%, color-mix(in srgb, var(--hs-ground) 34%, transparent) 46%, color-mix(in srgb, var(--hs-ground) 48%, transparent) 100%)"
    : "linear-gradient(90deg, color-mix(in srgb, var(--hs-ground) 62%, transparent) 0%, color-mix(in srgb, var(--hs-ground) 46%, transparent) 46%, color-mix(in srgb, var(--hs-ground) 60%, transparent) 100%)";

  return (
    <div ref={wrap} className={`${demo ? "absolute inset-0" : "relative"} overflow-hidden ${className}`}>
      <CssBands />
      {webgl && (
        <div aria-hidden="true" role="presentation" className="absolute inset-0">
          <Canvas
            frameloop={frameloop}
            /* Device pixel ratio capped at 1.5: this canvas shares the frame
               budget with the hero video loop. */
            dpr={[1, 1.5]}
            flat
            gl={{ alpha: false, antialias: false, powerPreference: "low-power" }}
            orthographic
            camera={{ position: [0, 0, 1], near: 0, far: 2 }}
            resize={{ scroll: false }}
            className="!absolute !inset-0"
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
          >
            <Streaks palette={palette} still={still} running={visible && !still} />
          </Canvas>
        </div>
      )}
      {/* The sheet of frost itself, sized to the whole backdrop so the headline never meets a raw band. */}
      <div aria-hidden="true" className="absolute inset-0 z-[1]" style={{ background: frost }} />
      {/* Thin fixed highlight along the top edge. */}
      <div aria-hidden="true" className="absolute inset-x-0 top-0 z-[1] h-px" style={{ background: "color-mix(in srgb, var(--hs-surface) 70%, transparent)" }} />
      {demo ? <HeroCopy reducedMotion={reducedMotion} /> : children}
    </div>
  );
}

export default GlassStreaksBackdrop;
