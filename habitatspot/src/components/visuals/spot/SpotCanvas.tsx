"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import type { SpotExpression } from "./SpotMascot";
import { useSpotTokens, type SpotTokens } from "./useSpotTokens";

/**
 * Spot in 3D. The body is a lathe (a spun outline) of the exact logo pin,
 * head radius = 1, with a shallow round dent pressed into the front for the
 * window. Cream matte clay, one accent-2 glow in the window, two charcoal
 * eyes, a soft contact shadow. Everything animates through refs in useFrame;
 * React only re-renders on token / prop changes.
 */

/* ---------- pin numbers (from LogoMark, normalised so head radius = 1) ---------- */
const TIP_Y = -1.5; // tip sits 0.5 R below the head's bottom
const BULGE = 6 / 9; // how long the sides stay vertical before curving in
const NEAR_TIP = 2.6 / 9;
const TIP_X = 2.4 / 9;

const WINDOW_DIR = new THREE.Vector3(
  0,
  -0.29,
  Math.sqrt(1 - 0.29 * 0.29),
).normalize();
const WINDOW_R = 0.22;
const DENT_ANGLE = 0.29; // radians on the unit sphere, slightly wider than the disc
const DENT_DEPTH = 0.085;

const EYE_R = 0.115;
const EYE_DIRS = [
  new THREE.Vector3(-0.3, 0.16, Math.sqrt(1 - 0.09 - 0.0256)).normalize(),
  new THREE.Vector3(0.3, 0.16, Math.sqrt(1 - 0.09 - 0.0256)).normalize(),
];
const Z_AXIS = new THREE.Vector3(0, 0, 1);
const EYE_DIST = 0.982; // how far out from the head centre the eye group sits

/* happy: each eye becomes a thick ∩ arc (smiling eyes) drawn as a charcoal tube that hugs the head */
const SMILE_W = 0.155; // half width of the dome
const SMILE_H = 0.115; // height of the dome above its centre line
const SMILE_CY = 0.01; // centre line, a touch above the round eye's centre (raised on the face)
const SMILE_DIP = 0.15; // radians the two ends continue below the centre line
const SMILE_R = 0.034; // tube radius (stroke thickness / 2)
const SMILE_SHELL = 1.032; // the arc's centre line rides on this shell so it reads as a raised stroke

/** Half-ellipse dome in the eye's local frame, wrapped onto a shell just above the head surface. */
class SmileCurve extends THREE.Curve<THREE.Vector3> {
  constructor() {
    super();
  }
  getPoint(t: number, target = new THREE.Vector3()): THREE.Vector3 {
    // sweep from the left end (past 180°) over the top to the right end (past 0°)
    const th = Math.PI + SMILE_DIP - t * (Math.PI + 2 * SMILE_DIP);
    target.set(SMILE_W * Math.cos(th), SMILE_CY + SMILE_H * Math.sin(th), 0);
    // the head centre sits EYE_DIST behind this frame's origin along -z
    target.z += EYE_DIST;
    target.normalize().multiplyScalar(SMILE_SHELL);
    target.z -= EYE_DIST;
    return target;
  }
}

function buildSmile(): { tube: THREE.BufferGeometry; ends: THREE.Vector3[] } {
  const curve = new SmileCurve();
  const tube = new THREE.TubeGeometry(curve, 28, SMILE_R, 14, false);
  return { tube, ends: [curve.getPoint(0), curve.getPoint(1)] };
}

function smoothstep(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Outline from tip to top, ready for LatheGeometry (x = radius, y = height). */
function buildProfile(): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];
  // rounded tip → side: cubic from (0,TIP_Y) up to (1,0)
  const p0 = new THREE.Vector2(0, TIP_Y);
  const p1 = new THREE.Vector2(TIP_X, TIP_Y + NEAR_TIP);
  const p2 = new THREE.Vector2(1, -BULGE);
  const p3 = new THREE.Vector2(1, 0);
  const bez = new THREE.CubicBezierCurve(p0, p1, p2, p3);
  for (let i = 0; i <= 44; i++) pts.push(bez.getPoint(i / 44));
  // side → top: quarter circle, angle 0 → 90°
  for (let i = 1; i <= 56; i++) {
    const a = (i / 56) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.cos(a), Math.sin(a)));
  }
  pts[pts.length - 1].x = 0;
  return pts;
}

function buildBody(): THREE.BufferGeometry {
  const geo = new THREE.LatheGeometry(buildProfile(), 112);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const dir = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    if (v.y < -0.95) continue; // only the head can be dented
    dir.copy(v).normalize();
    const ang = Math.acos(Math.min(1, Math.max(-1, dir.dot(WINDOW_DIR))));
    if (ang > DENT_ANGLE) continue;
    const fall = 1 - smoothstep(DENT_ANGLE * 0.62, DENT_ANGLE, ang);
    v.addScaledVector(dir, -DENT_DEPTH * fall);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function makeShadowTexture(ink: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  if (ctx) {
    const col = new THREE.Color(ink);
    const rgb = `${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)}`;
    const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
    g.addColorStop(0, `rgba(${rgb},0.34)`);
    g.addColorStop(0.45, `rgba(${rgb},0.14)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ---------- expression poses ---------- */
type Pose = {
  eyeScale: number; // overall eye size
  eyeOpen: number; // vertical openness 0..1
  lidY: number; // lid offset: negative = crescent from below, positive = from above
  lidOn: number; // 0 hidden, 1 shown
  lookX: number; // eye rig offset (radians)
  lookY: number;
  roll: number; // head roll (radians)
  pitch: number;
  yaw: number;
  breath: number; // seconds per breath
  sway: number; // sway amplitude (radians)
  swaySpeed: number;
  squash: number; // 0..1: a 2% wide-and-short squash (oops)
  dots: number; // 0..1: the thinking dots are shown
  smile: number; // 0..1: round eyes give way to ∩ smiling arcs (happy)
};

const POSES: Record<SpotExpression, Pose> = {
  idle: {
    eyeScale: 1,
    eyeOpen: 1,
    lidY: 0,
    lidOn: 0,
    lookX: 0,
    lookY: 0,
    roll: 0,
    pitch: 0,
    yaw: 0,
    breath: 4,
    sway: 0.018,
    swaySpeed: 0.55,
    squash: 0,
    dots: 0,
    smile: 0,
  },
  // happy: eyes curve into ∩ smiles, the window warms, one soft bounce, then a gentle sway
  happy: {
    eyeScale: 1,
    eyeOpen: 1,
    lidY: 0,
    lidOn: 0,
    lookX: 0,
    lookY: 0,
    roll: 0,
    pitch: -0.03,
    yaw: 0,
    breath: 3.6,
    sway: 0.026,
    swaySpeed: 0.5,
    squash: 0,
    dots: 0,
    smile: 1,
  },
  sleepy: {
    eyeScale: 1,
    eyeOpen: 0.6,
    lidY: 0.078,
    lidOn: 1,
    lookX: 0,
    lookY: -0.05,
    roll: 0.09,
    pitch: 0.06,
    yaw: 0,
    breath: 6.5,
    sway: 0.012,
    swaySpeed: 0.35,
    squash: 0,
    dots: 0,
    smile: 0,
  },
  // oops: round, slightly bigger eyes, an 8° tilt that settles softly, a 2% squash
  oops: {
    eyeScale: 1.3,
    eyeOpen: 1,
    lidY: 0,
    lidOn: 0,
    lookX: 0,
    lookY: 0.02,
    roll: -0.15,
    pitch: -0.06,
    yaw: 0.05,
    breath: 3.4,
    sway: 0.008,
    swaySpeed: 0.8,
    squash: 1,
    dots: 0,
    smile: 0,
  },
  // thinking: eyes drift up-right, a 6° tilt the other way, three thought dots above-right
  thinking: {
    eyeScale: 1,
    eyeOpen: 1,
    lidY: 0,
    lidOn: 0,
    lookX: 0.16,
    lookY: 0.2,
    roll: 0.105,
    pitch: -0.05,
    yaw: -0.06,
    breath: 4.5,
    sway: 0.02,
    swaySpeed: 0.3,
    squash: 0,
    dots: 1,
    smile: 0,
  },
};

/* thinking dots: a trail above-right of the head, small → medium → large (rig space, before the thinking shrink) */
const THINK_DOTS: {
  pos: [number, number, number];
  r: number;
  delay: number;
}[] = [
  { pos: [0.7, 0.98, 0.3], r: 0.07, delay: 0 },
  { pos: [0.94, 1.2, 0.25], r: 0.105, delay: 0.14 },
  { pos: [1.22, 1.46, 0.2], r: 0.15, delay: 0.28 },
];
const THINK_SHRINK = 0.86; // the whole figure scales down (anchored at its tip) while thinking so the dots keep clear of the box edge

/* ---------- materials ---------- */
function ClayMaterial({ tokens }: { tokens: SpotTokens }) {
  return (
    <meshPhysicalMaterial
      color={tokens.cream}
      roughness={0.86}
      metalness={0}
      clearcoat={0}
      sheen={0.45}
      sheenRoughness={0.85}
      sheenColor="#ffffff"
      emissive={tokens.cream}
      emissiveIntensity={tokens.isDark ? 0.09 : 0.05}
    />
  );
}

/* ---------- the rig ---------- */
type RigProps = {
  expression: SpotExpression;
  follow: boolean;
  still: boolean;
  tokens: SpotTokens;
  hostRef: RefObject<HTMLDivElement | null>;
};

function SpotRig({ expression, follow, still, tokens, hostRef }: RigProps) {
  const body = useRef<THREE.Group>(null);
  const breathGroup = useRef<THREE.Group>(null);
  const eyeRig = useRef<THREE.Group>(null);
  const eyes = useRef<(THREE.Mesh | null)[]>([null, null]);
  const lids = useRef<(THREE.Mesh | null)[]>([null, null]);
  const smiles = useRef<(THREE.Group | null)[]>([null, null]);
  const windowMat = useRef<THREE.MeshStandardMaterial>(null);
  const windowLight = useRef<THREE.PointLight>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const stage = useRef<THREE.Group>(null);
  const dots = useRef<(THREE.Mesh | null)[]>([null, null, null]);

  const geometry = useMemo(() => buildBody(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const smile = useMemo(() => buildSmile(), []);
  useEffect(() => () => smile.tube.dispose(), [smile]);

  const shadowTex = useMemo(() => makeShadowTexture(tokens.ink), [tokens.ink]);
  useEffect(() => () => shadowTex.dispose(), [shadowTex]);

  const eyeQuats = useMemo(
    () =>
      EYE_DIRS.map((d) => new THREE.Quaternion().setFromUnitVectors(Z_AXIS, d)),
    [],
  );
  const windowQuat = useMemo(
    () => new THREE.Quaternion().setFromUnitVectors(Z_AXIS, WINDOW_DIR),
    [],
  );
  const windowPos = useMemo(
    () => WINDOW_DIR.clone().multiplyScalar(1 - DENT_DEPTH + 0.012),
    [],
  );
  const windowLightPos = useMemo(
    () => WINDOW_DIR.clone().multiplyScalar(1.12),
    [],
  );

  // All animation state lives here; nothing in React state.
  const anim = useRef({
    t: 0,
    expr: "idle" as SpotExpression,
    pose: { ...POSES.idle },
    pointer: new THREE.Vector2(),
    pointerTarget: new THREE.Vector2(),
    nextBlink: 2.2,
    blinkStart: -1,
    blinkDur: 0.16,
    bounceY: 0,
    bounceV: 0,
    rollV: 0,
    dotsSince: -1, // time the thinking dots started appearing
  });

  // Expression changes: set target + a little physical impulse.
  useEffect(() => {
    const a = anim.current;
    if (a.expr === expression) return;
    a.expr = expression;
    if (still) return;
    if (expression === "happy") a.bounceV = 1.9; // one soft bounce, not a hop
    if (expression === "oops") a.rollV = -0.9; // a small nudge so the tilt overshoots by a hair and settles
    if (expression === "sleepy") a.nextBlink = a.t + 0.3;
    if (expression === "thinking") a.dotsSince = a.t;
  }, [expression, still]);

  // Pointer follow (whole window, measured from the mascot's own centre).
  useEffect(() => {
    if (!follow || still) {
      anim.current.pointerTarget.set(0, 0);
      return;
    }
    const onMove = (e: PointerEvent) => {
      const host = hostRef.current;
      if (!host) return;
      const r = host.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const reach = Math.max(
        260,
        Math.min(window.innerWidth, window.innerHeight) * 0.45,
      );
      anim.current.pointerTarget.set(
        THREE.MathUtils.clamp((e.clientX - cx) / reach, -1, 1),
        THREE.MathUtils.clamp((cy - e.clientY) / reach, -1, 1),
      );
    };
    const onLeave = () => anim.current.pointerTarget.set(0, 0);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [follow, still, hostRef]);

  useFrame((_, rawDelta) => {
    const a = anim.current;
    const target = POSES[a.expr];
    const dt = Math.min(rawDelta, 1 / 20);
    const k = still ? 1 : 1 - Math.pow(1 - 0.12, dt * 60); // lerp 0.12 per 60 fps frame

    if (!still) a.t += dt;
    const p = a.pose;
    p.eyeScale += (target.eyeScale - p.eyeScale) * k;
    p.eyeOpen += (target.eyeOpen - p.eyeOpen) * k;
    p.lidY += (target.lidY - p.lidY) * k;
    p.lidOn += (target.lidOn - p.lidOn) * k;
    p.lookX += (target.lookX - p.lookX) * k;
    p.lookY += (target.lookY - p.lookY) * k;
    p.pitch += (target.pitch - p.pitch) * k;
    p.yaw += (target.yaw - p.yaw) * k;
    p.breath += (target.breath - p.breath) * k;
    p.sway += (target.sway - p.sway) * k;
    p.swaySpeed += (target.swaySpeed - p.swaySpeed) * k;
    p.squash += (target.squash - p.squash) * k;
    p.dots += (target.dots - p.dots) * k;
    p.smile += (target.smile - p.smile) * k;
    a.pointer.lerp(a.pointerTarget, k);

    // roll uses a small spring so "oops" snaps and settles
    if (still) {
      p.roll = target.roll;
    } else {
      const acc = -120 * (p.roll - target.roll) - 16 * a.rollV;
      a.rollV += acc * dt;
      p.roll += a.rollV * dt;
    }

    // bounce spring (happy): well damped, so it rises once and settles without a second hop
    if (still) {
      a.bounceY = 0;
    } else {
      const acc = -170 * a.bounceY - 19 * a.bounceV;
      a.bounceV += acc * dt;
      a.bounceY += a.bounceV * dt;
    }

    // breathing + sway
    const breathe = still
      ? 0.015
      : 0.015 + 0.015 * Math.sin((a.t / p.breath) * Math.PI * 2);
    const sway = still ? 0 : Math.sin(a.t * p.swaySpeed * Math.PI * 2) * p.sway;

    // blink
    let blink = 0;
    if (!still) {
      if (a.blinkStart < 0 && a.t >= a.nextBlink) {
        a.blinkStart = a.t;
        a.blinkDur = a.expr === "sleepy" ? 0.34 : 0.15;
      }
      if (a.blinkStart >= 0) {
        const ph = (a.t - a.blinkStart) / a.blinkDur;
        if (ph >= 1) {
          a.blinkStart = -1;
          const gap =
            a.expr === "sleepy"
              ? 2.2 + Math.random() * 2
              : 3 + Math.random() * 3;
          a.nextBlink = a.t + gap;
        } else {
          blink = Math.sin(ph * Math.PI);
        }
      }
    }

    const b = body.current;
    if (b) {
      b.rotation.set(
        p.pitch - a.pointer.y * 0.14,
        p.yaw + a.pointer.x * 0.22,
        p.roll + sway,
      );
      b.position.y = a.bounceY * 0.22;
    }
    const bg = breathGroup.current;
    if (bg) {
      const s = 1 + breathe;
      bg.scale.set(
        s * (1 + 0.02 * p.squash),
        s * (1 - 0.02 * p.squash),
        s * (1 + 0.01 * p.squash),
      );
    }
    const st = stage.current;
    if (st) {
      const s = 1 - (1 - THINK_SHRINK) * p.dots;
      st.scale.set(s, s, s);
      st.position.y = TIP_Y * (1 - s); // keep the tip on the ground while the figure shrinks
    }
    // thinking dots: pop in one after another, then bob gently out of step with each other
    for (let i = 0; i < THINK_DOTS.length; i++) {
      const d = dots.current[i];
      if (!d) continue;
      const def = THINK_DOTS[i];
      let s: number;
      if (still) {
        s = p.dots > 0.5 ? 1 : 0;
      } else if (a.expr === "thinking" && a.dotsSince >= 0) {
        const ph = Math.min(
          1,
          Math.max(0, (a.t - a.dotsSince - def.delay) / 0.42),
        );
        const ease = 1 - Math.pow(1 - ph, 3);
        s = ease * (1 + 0.12 * Math.sin(ph * Math.PI)); // a hair of overshoot
      } else {
        s = p.dots; // fading out: shrink together
      }
      d.visible = s > 0.001;
      d.scale.setScalar(Math.max(0.0001, s));
      const bob = still
        ? 0
        : Math.sin(a.t * 1.6 + i * 0.9) * 0.028 * (i + 1) * 0.5;
      d.position.set(def.pos[0], def.pos[1] + bob, def.pos[2]);
    }
    const er = eyeRig.current;
    if (er) {
      er.rotation.set(
        -a.pointer.y * 0.12 - p.lookY,
        a.pointer.x * 0.18 + p.lookX,
        0,
      );
    }
    const open = Math.max(0.06, p.eyeOpen * (1 - 0.94 * blink));
    const sm = Math.min(1, Math.max(0, p.smile));
    const round = 1 - sm; // the round eye gives way to the smile arc
    for (let i = 0; i < 2; i++) {
      const e = eyes.current[i];
      if (e) {
        const rs = Math.max(0.0001, round);
        e.scale.set(p.eyeScale * rs, p.eyeScale * open * rs, 0.42 * rs);
        e.visible = round > 0.002;
      }
      const l = lids.current[i];
      if (l) {
        const ls = p.lidOn * (1 - blink) * round;
        l.scale.set(ls, ls, ls * 0.3);
        l.position.y = p.lidY * p.eyeScale;
      }
      const s = smiles.current[i];
      if (s) {
        // grows from the arc's centre with a hair of overshoot as it lands
        const ss = sm * (1 + 0.08 * Math.sin(sm * Math.PI));
        s.scale.setScalar(Math.max(0.0001, ss));
        s.visible = sm > 0.002;
      }
    }
    // the window warms a touch (+15 %) while smiling
    const wm = windowMat.current;
    if (wm) wm.emissiveIntensity = (tokens.isDark ? 0.45 : 0.28) * (1 + 0.15 * sm);
    const wl = windowLight.current;
    if (wl) wl.intensity = (tokens.isDark ? 0.35 : 0.18) * (1 + 0.15 * sm);
    const sh = shadow.current;
    if (sh) {
      const ss = (1 + breathe * 0.6) * (1 - Math.max(0, a.bounceY) * 0.35);
      sh.scale.set(ss, ss, 1);
      (sh.material as THREE.MeshBasicMaterial).opacity = tokens.isDark
        ? 0.55
        : 0.8;
    }
  });

  const lightKey = tokens.isDark ? 1.5 : 2.3;
  const lightRim = tokens.isDark ? 1.5 : 1.0;

  return (
    <group position={[0, 0.28, 0]}>
      {/* soft top light, a fill from the front, a cool rim from lower-left */}
      <hemisphereLight
        args={[
          tokens.isDark ? tokens.line : "#ffffff",
          tokens.ground,
          tokens.isDark ? 0.55 : 0.9,
        ]}
      />
      <directionalLight
        position={[1.1, 4, 3]}
        intensity={lightKey}
        color="#fff7ee"
      />
      <directionalLight
        position={[-1.5, 0.8, 4]}
        intensity={0.45}
        color="#ffffff"
      />
      <directionalLight
        position={[-3, -2, -1.4]}
        intensity={lightRim}
        color="#cfd9e6"
      />

      <group ref={stage}>
        <group ref={body}>
          <group ref={breathGroup}>
            <mesh geometry={geometry} castShadow={false} receiveShadow={false}>
              <ClayMaterial tokens={tokens} />
            </mesh>

            {/* the window: a softly lit disc at the floor of the dent + a whisper of spill onto the lip */}
            <mesh position={windowPos} quaternion={windowQuat}>
              <circleGeometry args={[WINDOW_R, 48]} />
              <meshStandardMaterial
                ref={windowMat}
                color={tokens.accent2}
                emissive={tokens.accent2}
                emissiveIntensity={tokens.isDark ? 0.45 : 0.28}
                roughness={0.55}
                metalness={0}
              />
            </mesh>
            <pointLight
              ref={windowLight}
              position={windowLightPos}
              color={tokens.accent2}
              intensity={tokens.isDark ? 0.35 : 0.18}
              distance={0.75}
              decay={2}
            />

            {/* eyes ride on a rig so they slide across the surface together */}
            <group ref={eyeRig}>
              {EYE_DIRS.map((d, i) => (
                <group
                  key={i}
                  position={d.clone().multiplyScalar(0.982)}
                  quaternion={eyeQuats[i]}
                >
                  <mesh
                    ref={(m) => {
                      eyes.current[i] = m;
                    }}
                  >
                    <sphereGeometry args={[EYE_R, 40, 28]} />
                    <meshStandardMaterial
                      color={tokens.charcoal}
                      roughness={0.55}
                      metalness={0}
                    />
                  </mesh>
                  {/* body-coloured lid that carves a crescent (happy) or a half-close (sleepy) */}
                  <mesh
                    ref={(m) => {
                      lids.current[i] = m;
                    }}
                    position={[0, 0, 0.026]}
                    scale={[0, 0, 0]}
                  >
                    <sphereGeometry args={[EYE_R * 1.12, 40, 28]} />
                    <ClayMaterial tokens={tokens} />
                  </mesh>
                  {/* happy: a thick charcoal ∩ stroke with round ends, in place of the round eye */}
                  <group
                    ref={(g) => {
                      smiles.current[i] = g;
                    }}
                    position={[0, SMILE_CY + SMILE_H * 0.5, 0]}
                    scale={[0.0001, 0.0001, 0.0001]}
                    visible={false}
                  >
                    <group position={[0, -(SMILE_CY + SMILE_H * 0.5), 0]}>
                      <mesh geometry={smile.tube}>
                        <meshStandardMaterial
                          color={tokens.charcoal}
                          roughness={0.55}
                          metalness={0}
                        />
                      </mesh>
                      {smile.ends.map((p, j) => (
                        <mesh key={j} position={p}>
                          <sphereGeometry args={[SMILE_R, 20, 14]} />
                          <meshStandardMaterial
                            color={tokens.charcoal}
                            roughness={0.55}
                            metalness={0}
                          />
                        </mesh>
                      ))}
                    </group>
                  </group>
                </group>
              ))}
            </group>
          </group>
        </group>

        {/* thinking dots: three clay beads, not attached to the head so they never tilt with it */}
        {THINK_DOTS.map((d, i) => (
          <mesh
            key={i}
            ref={(m) => {
              dots.current[i] = m;
            }}
            position={d.pos}
            scale={[0.0001, 0.0001, 0.0001]}
            visible={false}
          >
            <sphereGeometry args={[d.r, 32, 24]} />
            <ClayMaterial tokens={tokens} />
          </mesh>
        ))}

        {/* contact shadow */}
        <mesh
          ref={shadow}
          position={[0, TIP_Y - 0.06, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[2.3, 1.15]} />
          <meshBasicMaterial
            map={shadowTex}
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  );
}

/* ---------- canvas ---------- */
export type SpotCanvasProps = {
  expression: SpotExpression;
  size: number;
  follow: boolean;
  /** true under reduced motion: render one still pose */
  still: boolean;
  /** false when scrolled off screen: stop the render loop */
  active: boolean;
  hostRef: RefObject<HTMLDivElement | null>;
};

export default function SpotCanvas({
  expression,
  size,
  follow,
  still,
  active,
  hostRef,
}: SpotCanvasProps) {
  const tokens = useSpotTokens();
  const frameloop = still ? "demand" : active ? "always" : "never";
  return (
    <Canvas
      frameloop={frameloop}
      dpr={[1, 1.5]}
      flat
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      camera={{ fov: 30, position: [0, 0.1, 7.4], near: 0.5, far: 20 }}
      style={{
        width: size,
        height: size,
        display: "block",
        background: "transparent",
      }}
      resize={{ scroll: false }}
    >
      <SpotRig
        expression={expression}
        follow={follow}
        still={still}
        tokens={tokens}
        hostRef={hostRef}
      />
    </Canvas>
  );
}
