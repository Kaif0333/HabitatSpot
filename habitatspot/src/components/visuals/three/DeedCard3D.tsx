"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { useSpring } from "motion/react";
import { useMode } from "@/components/mode/ModeProvider";
import { useHsTokens, type HsTokens } from "./useHsTokens";
import { paintDeedFace, type DeedPaint } from "./deedTexture";
import { makeCardGeometry, CARD } from "./cardGeometry";

const MAX_LEAN = THREE.MathUtils.degToRad(12);
const BOB_PERIOD = 4; // seconds
/** Under reduced motion the card sits still at a slight yaw so it still reads as an object. */
const STATIC_YAW = THREE.MathUtils.degToRad(-12);
const STATIC_PITCH = THREE.MathUtils.degToRad(5);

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
};

function CardScene({ tokens, pointer, flipped, reducedMotion }: SceneProps) {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const group = useRef<THREE.Group>(null);

  const geometry = useMemo(() => makeCardGeometry(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);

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

  // The flip is a spring on the yaw; the lean is damped by hand every frame.
  const flip = useSpring(0, { stiffness: 120, damping: 16, mass: 1 });
  useEffect(() => {
    const target = flipped ? Math.PI : 0;
    if (reducedMotion) flip.jump(target);
    else flip.set(target);
  }, [flipped, reducedMotion, flip]);
  useEffect(() => flip.on("change", () => invalidate()), [flip, invalidate]);
  useEffect(() => invalidate(), [tokens, invalidate]);

  const lean = useRef<Pointer>({ x: 0, y: 0 });
  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const yaw = flip.get();
    if (reducedMotion) {
      g.rotation.set(STATIC_PITCH, yaw + STATIC_YAW, 0);
      g.position.y = 0;
      return;
    }
    const k = 1 - Math.exp(-7 * Math.min(dt, 0.1));
    lean.current.x += (pointer.current.x - lean.current.x) * k;
    lean.current.y += (pointer.current.y - lean.current.y) * k;
    g.rotation.y = yaw + lean.current.x * MAX_LEAN;
    g.rotation.x = -lean.current.y * MAX_LEAN;
    g.position.y = Math.sin((state.clock.elapsedTime * Math.PI * 2) / BOB_PERIOD) * 0.035;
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
            map={textures.frontMap}
            bumpMap={textures.frontBump}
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
      </group>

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
        className="relative w-[62%] rounded-[5%_/_8%]"
        style={{
          aspectRatio: "1.6",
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
};

/**
 * The Buy-mode deed: a plump paper-clay card in real 3D. It floats on a 4-second
 * bob, leans up to 12 degrees toward the pointer, and flips on click/tap with a
 * spring. The artwork on both faces is painted at runtime from the tokens, so it
 * follows the mode and theme. Reduced motion: still, slight yaw, instant flip.
 */
export function DeedCard3D({ className, defaultFlipped = false }: DeedCard3DProps) {
  const { reducedMotion } = useMode();
  const tokens = useHsTokens();
  const webgl = useSyncExternalStore(noop, hasWebGL, () => true);
  const wrapper = useRef<HTMLDivElement>(null);
  const pointer = useRef<Pointer>({ x: 0, y: 0 });
  const [flipped, setFlipped] = useState(defaultFlipped);
  const [inView, setInView] = useState(true);

  // Stop the render loop while the card is scrolled out of view.
  useEffect(() => {
    const el = wrapper.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "80px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = wrapper.current;
    if (!el || e.pointerType === "touch") return;
    const r = el.getBoundingClientRect();
    pointer.current.x = THREE.MathUtils.clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
    pointer.current.y = THREE.MathUtils.clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
  };
  const onPointerLeave = () => {
    pointer.current.x = 0;
    pointer.current.y = 0;
  };
  const toggle = () => setFlipped((f) => !f);

  return (
    <div
      ref={wrapper}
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
      className={`relative w-full max-w-[560px] cursor-pointer select-none rounded-[24px] outline-none focus-visible:ring-2 focus-visible:ring-hs-accent-2 focus-visible:ring-offset-4 focus-visible:ring-offset-hs-ground ${className ?? ""}`}
      style={{ aspectRatio: "16 / 10", touchAction: "manipulation" }}
    >
      {webgl ? (
        <Canvas
          flat
          dpr={[1, 2]}
          frameloop={inView && !reducedMotion ? "always" : "demand"}
          camera={{ position: [0, 0.3, 3.25], fov: 28, near: 0.1, far: 20 }}
          onCreated={({ camera }) => camera.lookAt(0, -0.02, 0)}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          style={{ position: "absolute", inset: 0, background: "transparent" }}
        >
          <CardScene tokens={tokens} pointer={pointer} flipped={flipped} reducedMotion={reducedMotion} />
        </Canvas>
      ) : (
        <DeedCardFlat tokens={tokens} flipped={flipped} reducedMotion={reducedMotion} />
      )}
    </div>
  );
}

/** Gallery demo. */
export function DeedCard3DDemo() {
  return (
    <div className="grid w-full place-items-center">
      <DeedCard3D />
    </div>
  );
}

export default DeedCard3DDemo;
