"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Html } from "@react-three/drei";
import { useSpring } from "motion/react";
import { useMode } from "@/components/mode/ModeProvider";
import { useHsTokens, type HsTokens } from "./useHsTokens";
import { paintDeedFace, type DeedPaint } from "./deedTexture";
import { makeBarGeometry, makeCardGeometry, CARD } from "./cardGeometry";

/**
 * The deed face artwork: a 2 : 3 picture, 1536 px tall, sRGB, in the same proportions
 * as the mesh. It exists and is wired in on the line below, so the front of the card
 * carries the real face. The runtime painter — paintDeedFace() in deedTexture.ts —
 * still paints the back, and stands in for the front if the file ever fails to load,
 * so the object is never a grey box. Set this to null to paint both faces instead.
 */
export const DEED_FACE_TEXTURE_SRC: string | null = "/assets/buy/deed/buy-deed-face-2x3-1536.webp";

/** Pointer X across the wrapper carries the card a full half-turn either way. */
const POINTER_YAW = Math.PI;
/** Pointer Y adds only a small lean, so the card never tips out of frame. */
const MAX_PITCH = THREE.MathUtils.degToRad(8);
/** Idle sway: about two degrees over six seconds, so the object breathes. */
const SWAY = THREE.MathUtils.degToRad(2);
const SWAY_PERIOD = 6; // seconds
/** Touch has no hover, so the card turns itself: one slow revolution in 36 s. */
const AUTO_YAW_SPEED = (Math.PI * 2) / 36;
/** Under reduced motion the card sits still at a fixed yaw so it still reads as an object. */
const STATIC_YAW = THREE.MathUtils.degToRad(15);
const STATIC_PITCH = THREE.MathUtils.degToRad(5);

/** The three raised bars on the back: width, then the y of their centre, in card units. */
const BACK_BARS: ReadonlyArray<{ width: number; y: number }> = [
  { width: 0.62, y: 0.46 },
  { width: 0.46, y: 0.35 },
  { width: 0.3, y: 0.24 },
];
const BAR_H = 0.047;
const BAR_RISE = 0.012;
const BAR_X = -CARD.width / 2 + 0.115; // same margin as the painted face

type Pointer = { x: number; y: number }; // -1..1 across the wrapper

// ---- WebGL availability (checked once) ------------------------------------
let webglChecked: boolean | null = null;
function hasWebGL() {
  if (webglChecked !== null) return webglChecked;
  try {
    const c = document.createElement("canvas");
    webglChecked = !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    webglChecked = false;
  }
  return webglChecked;
}
const noop = () => () => {};

// ---- the scene --------------------------------------------------------------
type Faces = { front: DeedPaint; back: DeedPaint };

type SceneProps = {
  tokens: HsTokens;
  pointer: React.RefObject<Pointer>;
  flipped: boolean;
  reducedMotion: boolean;
  autoTurn: boolean;
  faceTextureSrc: string | null;
  breakdown?: React.ReactNode;
};

function CardScene({ tokens, pointer, flipped, reducedMotion, autoTurn, faceTextureSrc, breakdown }: SceneProps) {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const group = useRef<THREE.Group>(null);

  const geometry = useMemo(() => makeCardGeometry(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const barGeometries = useMemo(() => BACK_BARS.map((b) => makeBarGeometry(b.width, BAR_H, BAR_RISE)), []);
  useEffect(() => () => barGeometries.forEach((g) => g.dispose()), [barGeometries]);

  const faces = useMemo<Faces>(
    () => ({ front: paintDeedFace("front", tokens), back: paintDeedFace("back", tokens) }),
    [tokens],
  );
  const textures = useMemo(() => {
    const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
    const make = (canvas: HTMLCanvasElement, srgb: boolean) => {
      const t = new THREE.CanvasTexture(canvas);
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = aniso;
      t.needsUpdate = true;
      return t;
    };
    return {
      frontMap: make(faces.front.color, true),
      frontBump: make(faces.front.bump, false),
      backMap: make(faces.back.color, true),
      backBump: make(faces.back.bump, false),
    };
  }, [faces, gl]);
  useEffect(() => () => Object.values(textures).forEach((t) => t.dispose()), [textures]);

  // The generated face, when it lands: it replaces the painted placeholder on the front
  // and brings its own relief, so the painted bump map steps aside with it.
  const [loadedFace, setLoadedFace] = useState<{ src: string; texture: THREE.Texture } | null>(null);
  const generatedFace = loadedFace && loadedFace.src === faceTextureSrc ? loadedFace.texture : null;
  useEffect(() => {
    if (!faceTextureSrc) return;
    let live = true;
    new THREE.TextureLoader().load(
      faceTextureSrc,
      (texture) => {
        if (!live) {
          texture.dispose();
          return;
        }
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
        texture.needsUpdate = true;
        setLoadedFace({ src: faceTextureSrc, texture });
        invalidate();
      },
      undefined,
      // Not there yet: the painted placeholder stays and nothing is reported to the visitor.
      () => {},
    );
    return () => {
      live = false;
    };
  }, [faceTextureSrc, gl, invalidate]);
  useEffect(() => () => loadedFace?.texture.dispose(), [loadedFace]);

  const colours = useMemo(() => {
    const cream = new THREE.Color(tokens.cream);
    const side = cream.clone().lerp(new THREE.Color(tokens.charcoal), 0.08);
    const rim = new THREE.Color(tokens.accentSoft).lerp(cream, 0.35);
    const sky = new THREE.Color(tokens.ground);
    // How bright the page is (0 = dark theme). A dark room gives almost no fill, so the
    // card carries more of its own light there and still reads as cream.
    const groundLum = 0.2126 * sky.r + 0.7152 * sky.g + 0.0722 * sky.b;
    const ambient = 0.2 + (1 - Math.min(1, groundLum / 0.85)) * 1.0;
    return { cream, side, rim, sky, floor: new THREE.Color(tokens.ground2), ambient };
  }, [tokens]);

  // The flip is a spring on the yaw; the pointer lean is damped by hand every frame.
  const flip = useSpring(0, { stiffness: 120, damping: 16, mass: 1 });
  useEffect(() => {
    const target = flipped ? Math.PI : 0;
    if (reducedMotion) flip.jump(target);
    else flip.set(target);
  }, [flipped, reducedMotion, flip]);
  useEffect(() => flip.on("change", () => invalidate()), [flip, invalidate]);
  useEffect(() => invalidate(), [tokens, invalidate]);

  // Past a quarter turn the back is toward the viewer: that is when the breakdown shows.
  const [showBack, setShowBack] = useState(false);
  const lean = useRef<Pointer>({ x: 0, y: 0 });
  const auto = useRef(0);
  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const yaw = flip.get();
    if (reducedMotion) {
      g.rotation.set(STATIC_PITCH, yaw + STATIC_YAW, 0);
      return;
    }
    const k = 1 - Math.exp(-7 * Math.min(dt, 0.1));
    lean.current.x += (pointer.current.x - lean.current.x) * k;
    lean.current.y += (pointer.current.y - lean.current.y) * k;
    if (autoTurn) auto.current += Math.min(dt, 0.1) * AUTO_YAW_SPEED;
    const sway = Math.sin((state.clock.elapsedTime * Math.PI * 2) / SWAY_PERIOD) * SWAY;
    const total = yaw + lean.current.x * POINTER_YAW + auto.current + sway;
    g.rotation.y = total;
    g.rotation.x = -lean.current.y * MAX_PITCH;
    const back = Math.cos(total) < 0;
    if (back !== showBack) setShowBack(back);
  });

  return (
    <>
      {/* Physically-correct lights: diffuse = albedo * irradiance / pi, so ~3 is "one sun".
          fill: sky = page ground, floor = second neutral, so the card sits in the page's light */}
      <hemisphereLight args={[colours.sky, colours.floor, 1.5]} />
      <ambientLight color={colours.cream} intensity={colours.ambient} />
      {/* soft key, above-left */}
      <directionalLight position={[-2.2, 3.6, 3]} intensity={2.4} color={colours.cream} />
      {/* cool rim, lower-left, almost edge-on so it catches the bevel rather than the face */}
      <directionalLight position={[-3.5, -2, 0.6]} intensity={1.1} color={colours.rim} />

      <group ref={group}>
        <mesh geometry={geometry}>
          <meshPhysicalMaterial
            attach="material-0"
            map={generatedFace ?? textures.frontMap}
            bumpMap={generatedFace ? null : textures.frontBump}
            bumpScale={0.6}
            roughness={0.9}
            metalness={0}
            clearcoat={0}
          />
          <meshPhysicalMaterial attach="material-1" color={colours.side} roughness={0.92} metalness={0} />
          <meshPhysicalMaterial
            attach="material-2"
            map={textures.backMap}
            bumpMap={textures.backBump}
            bumpScale={0.6}
            roughness={0.9}
            metalness={0}
            clearcoat={0}
          />
        </mesh>

        {/* the back's three bars are real slabs, so the rim light finds their edges */}
        {BACK_BARS.map((b, i) => (
          <mesh
            key={b.y}
            geometry={barGeometries[i]}
            position={[BAR_X + b.width / 2, b.y, -CARD.depth / 2 - BAR_RISE / 2 + 0.002]}
          >
            <meshPhysicalMaterial color={colours.cream} roughness={0.92} metalness={0} clearcoat={0} />
          </mesh>
        ))}

        {/* the honest price breakdown, printed on the back and only readable past 90 degrees */}
        {breakdown && showBack && (
          <Html
            transform
            occlude="blending"
            pointerEvents="none"
            scale={0.1}
            position={[0, -0.2, -CARD.depth / 2 - 0.004]}
            rotation={[0, Math.PI, 0]}
            zIndexRange={[10, 0]}
          >
            <div aria-hidden="true" style={{ width: 320 }}>
              {breakdown}
            </div>
          </Html>
        )}
      </group>

      {/* The card's CSS drop shadow is a real contact shadow instead: the card turns, and a
          baked blur would not turn with it. The decision is recorded here, in the code it governs. */}
      <ContactShadows
        position={[0, -CARD.height / 2 - 0.14, 0]}
        opacity={0.42}
        scale={[3.4, 2.4]}
        blur={2.8}
        far={1.3}
        resolution={512}
        color={tokens.charcoal}
        frames={reducedMotion ? 1 : Infinity}
      />
    </>
  );
}

// ---- no-WebGL fallback: the same artwork on a flat CSS card --------------------
function DeedCardFlat({ tokens, flipped, reducedMotion }: { tokens: HsTokens; flipped: boolean; reducedMotion: boolean }) {
  const faces = useMemo(() => {
    if (typeof document === "undefined") return null;
    return {
      front: paintDeedFace("front", tokens).color.toDataURL("image/png"),
      back: paintDeedFace("back", tokens).color.toDataURL("image/png"),
    };
  }, [tokens]);
  const faceStyle: React.CSSProperties = {
    backfaceVisibility: "hidden",
    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.8), 0 2px 4px rgba(27,26,23,0.08), 0 24px 40px -20px rgba(27,26,23,0.45)",
  };
  return (
    <div className="absolute inset-0 grid place-items-center" style={{ perspective: 1200 }}>
      <div
        className="relative h-[92%] rounded-[8%_/_5.3%]"
        style={{
          aspectRatio: "2 / 3",
          transformStyle: "preserve-3d",
          transform: `rotateY(${flipped ? 180 : 0}deg)`,
          transition: reducedMotion ? "none" : "transform var(--hs-dur-mode) var(--hs-ease-out)",
        }}
      >
        {faces && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- runtime-painted data URL */}
            <img src={faces.front} alt="" draggable={false} className="absolute inset-0 h-full w-full rounded-[inherit] select-none" style={faceStyle} />
            {/* eslint-disable-next-line @next/next/no-img-element -- runtime-painted data URL */}
            <img
              src={faces.back}
              alt=""
              draggable={false}
              className="absolute inset-0 h-full w-full rounded-[inherit] select-none"
              style={{ ...faceStyle, transform: "rotateY(180deg)" }}
            />
          </>
        )}
      </div>
    </div>
  );
}

// ---- public component ---------------------------------------------------------
export type DeedCard3DProps = {
  className?: string;
  /** Start on the back face. */
  defaultFlipped?: boolean;
  /**
   * The honest price breakdown. It is printed on the back of the card, and stands as a
   * static panel beside the card under reduced motion. Always present for screen readers.
   */
  breakdown?: React.ReactNode;
  /** The generated 1024 x 1536 face. Defaults to DEED_FACE_TEXTURE_SRC. */
  faceTextureSrc?: string | null;
};

/**
 * The Buy-mode deed: a plump paper-clay card in real 3D, portrait like a title deed.
 * The pointer's X position turns it — right across the card is a half-turn, so the back
 * and its price breakdown come round on their own — over a two-degree idle sway; on
 * touch it turns itself slowly. Click, Enter or Space is the accessible flip. The
 * artwork is painted at runtime until the generated face lands. Reduced motion: still,
 * fixed 15-degree yaw, and the breakdown beside the card instead of on the back.
 */
export function DeedCard3D({
  className,
  defaultFlipped = false,
  breakdown,
  faceTextureSrc = DEED_FACE_TEXTURE_SRC,
}: DeedCard3DProps) {
  const { reducedMotion } = useMode();
  const tokens = useHsTokens();
  const webgl = useSyncExternalStore(noop, hasWebGL, () => true);
  const box = useRef<HTMLDivElement>(null);
  const pointer = useRef<Pointer>({ x: 0, y: 0 });
  const [flipped, setFlipped] = useState(defaultFlipped);
  const [inView, setInView] = useState(false);
  // WebGL waits until the card is near the viewport; nothing heavy runs above the fold.
  const [live, setLive] = useState(false);
  const [autoTurn, setAutoTurn] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      setLive(true);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        setInView(e.isIntersecting);
        if (e.isIntersecting) setLive(true);
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = box.current;
    if (!el) return;
    if (e.pointerType === "touch") {
      // No hover on touch, so the card takes over and turns itself.
      setAutoTurn(true);
      return;
    }
    setAutoTurn(false);
    const r = el.getBoundingClientRect();
    pointer.current.x = THREE.MathUtils.clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
    pointer.current.y = THREE.MathUtils.clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
  };
  const onPointerLeave = () => {
    pointer.current.x = 0;
    pointer.current.y = 0;
  };
  const toggle = useCallback(() => setFlipped((f) => !f), []);

  const staticPanel = reducedMotion && !!breakdown;

  return (
    <div className={`flex w-full flex-col items-center gap-6 sm:flex-row sm:justify-center ${className ?? ""}`}>
      <div
        ref={box}
        role="button"
        tabIndex={0}
        aria-pressed={flipped}
        aria-label={flipped ? "Deed card, back. Press to turn it over" : "Deed card, front. Press to turn it over"}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggle();
          }
        }}
        className="relative w-full max-w-[420px] cursor-pointer select-none rounded-[var(--hs-radius-card)] outline-none focus-visible:ring-2 focus-visible:ring-hs-accent-2 focus-visible:ring-offset-4 focus-visible:ring-offset-hs-ground"
        style={{ aspectRatio: "4 / 5", touchAction: "manipulation" }}
      >
        {live &&
          (webgl ? (
            <Canvas
              flat
              dpr={[1, 2]}
              frameloop={inView && !reducedMotion ? "always" : "demand"}
              camera={{ position: [0, 0.2, 4.15], fov: 28, near: 0.1, far: 20 }}
              onCreated={({ camera }) => camera.lookAt(0, -0.06, 0)}
              gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
              style={{ position: "absolute", inset: 0, background: "transparent" }}
            >
              <CardScene
                tokens={tokens}
                pointer={pointer}
                flipped={flipped}
                reducedMotion={reducedMotion}
                autoTurn={autoTurn && !reducedMotion}
                faceTextureSrc={faceTextureSrc ?? null}
                breakdown={reducedMotion ? undefined : breakdown}
              />
            </Canvas>
          ) : (
            <DeedCardFlat tokens={tokens} flipped={flipped} reducedMotion={reducedMotion} />
          ))}
      </div>

      {/* the breakdown reaches a screen reader whether or not the card ever turns */}
      {breakdown && !staticPanel && <div className="sr-only">{breakdown}</div>}

      {/* Reduced motion: the card does not turn, so the breakdown stands beside it. */}
      {staticPanel && (
        <div className="w-full max-w-[320px] rounded-[var(--hs-radius-card)] border border-hs-line bg-hs-surface p-5">{breakdown}</div>
      )}
    </div>
  );
}

// ---- gallery demo ------------------------------------------------------------
/** The breakdown the Buy section prints on the back of the deed. */
function PriceBreakdown() {
  const rows: ReadonlyArray<[string, string]> = [
    ["Asking price", "38,50,000"],
    ["Plot area", "1,200 sq ft"],
    ["Asking per sq ft", "3,208"],
    ["Registered nearby, last year", "2,980"],
  ];
  return (
    <div className="rounded-[var(--hs-radius-photo)] bg-hs-surface p-4 text-hs-ink">
      <p className="hs-display text-[15px] font-semibold leading-tight">Price per sq ft, honestly</p>
      <dl className="mt-3 flex flex-col gap-2 text-[13px]">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-4">
            <dt className="text-hs-muted">{k}</dt>
            <dd className="hs-tabular font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[11px] leading-snug text-hs-muted">Every figure is owner-declared.</p>
    </div>
  );
}

export function DeedCard3DDemo() {
  return (
    <div className="grid w-full place-items-center">
      <DeedCard3D breakdown={<PriceBreakdown />} />
    </div>
  );
}

export default DeedCard3DDemo;
