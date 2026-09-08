"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import type { SpotExpression } from "./SpotMascot";
import { SPOT_LIFT, SPOT_PROFILE, SPOT_TIP_R } from "./SpotFlat";
import { useSpotTokens, type SpotTokens } from "./useSpotTokens";

/**
 * Spot in 3D. The body is a lathe (a spun outline) of the silhouette in
 * SpotFlat: a sphere of radius 1 that is 60% of the total height, flowing into
 * a blunt rounded tip, with a shallow round dent pressed into the front for the
 * window. Cream matte clay, one steady glow in the window, two charcoal bean
 * eyes, a soft contact shadow. Everything animates through refs in useFrame;
 * React only re-renders on token / prop changes.
 */

/* ---------- silhouette (shared with the flat twin, y up here) ---------- */
const TIP_Y = -SPOT_PROFILE.tip; // -2.33: sphere = 2 of 3.33 = 60% of the height
const BODY_H = SPOT_PROFILE.headR + SPOT_PROFILE.tip; // 3.33
const BULGE = SPOT_PROFILE.bulge;
const NEAR_TIP = SPOT_PROFILE.nearTip;
const TIP_SWEEP = SPOT_PROFILE.tipSweep; // the blunt tip cap's half-width is SPOT_PROFILE.tipX

/* ---------- framing ----------
   The figure is lifted so its silhouette centres in the square canvas; the
   camera then frames frameHalf either side of that centre. Both twins use the
   same box, so a sprite and a live canvas are interchangeable. */
const CAM_FOV = 30;
const CAM_Z = SPOT_PROFILE.frameHalf / Math.tan((CAM_FOV * Math.PI) / 360);

const WINDOW_DIR = new THREE.Vector3(
  0,
  -0.29,
  Math.sqrt(1 - 0.29 * 0.29),
).normalize();
const WINDOW_R = 0.22;
const DENT_ANGLE = 0.29; // radians on the unit sphere, slightly wider than the disc
const DENT_DEPTH = 0.085;

const EYE_R = 0.115;
/* bean-shaped eyes: the sphere is scaled 1.0 x 1.25 x 0.42 and rolled inward */
const EYE_TALL = 1.25;
const EYE_FLAT = 0.42;
const EYE_ROLL = 0.14; // radians, tops leaning toward each other
const EYE_DIRS = [
  new THREE.Vector3(-0.3, 0.16, Math.sqrt(1 - 0.09 - 0.0256)).normalize(),
  new THREE.Vector3(0.3, 0.16, Math.sqrt(1 - 0.09 - 0.0256)).normalize(),
];
const Z_AXIS = new THREE.Vector3(0, 0, 1);
const EYE_DIST = 0.982; // how far out from the head centre the eye group sits

/* the whole figure breathes on one 4 s sine, in every expression */
const BREATH_S = 4;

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

/**
 * Outline from tip to top, ready for LatheGeometry (x = radius, y = height):
 * a rounded cap across the blunt tip, a long cubic flowing up to the equator,
 * then the quarter circle that closes the sphere.
 */
function buildProfile(): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];
  // blunt tip: a circular cap the sides meet tangentially
  const capY = TIP_Y + SPOT_TIP_R;
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * TIP_SWEEP;
    pts.push(
      new THREE.Vector2(
        SPOT_TIP_R * Math.sin(a),
        capY - SPOT_TIP_R * Math.cos(a),
      ),
    );
  }
  // cap → equator: one cubic, leaving the cap along its tangent
  const p0 = pts[pts.length - 1].clone();
  const p1 = new THREE.Vector2(
    p0.x + NEAR_TIP * Math.cos(TIP_SWEEP),
    p0.y + NEAR_TIP * Math.sin(TIP_SWEEP),
  );
  const p2 = new THREE.Vector2(1, -BULGE);
  const p3 = new THREE.Vector2(1, 0);
  const bez = new THREE.CubicBezierCurve(p0, p1, p2, p3);
  for (let i = 1; i <= 52; i++) pts.push(bez.getPoint(i / 52));
  // equator → top: quarter circle, angle 0 → 90°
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
  eyeAsym: number; // extra size on the right eye only (curious)
  eyeOpen: number; // vertical openness 0..1
  lidY: number; // lid offset: negative = crescent from below, positive = from above
  lidOn: number; // 0 hidden, 1 shown
  lookX: number; // eye rig offset (radians)
  lookY: number;
  roll: number; // head roll (radians)
  pitch: number;
  yaw: number;
  liftY: number; // held lift as a fraction of the body height (happy)
  sway: number; // sway amplitude (radians)
  swaySpeed: number;
  squash: number; // 0..1: a 2% wide-and-short squash (oops)
  dots: number; // 0..1: the thinking dots are shown
  smile: number; // 0..1: bean eyes give way to ∩ smiling arcs (happy)
};

const NEUTRAL: Pose = {
  eyeScale: 1,
  eyeAsym: 1,
  eyeOpen: 1,
  lidY: 0,
  lidOn: 0,
  lookX: 0,
  lookY: 0,
  roll: 0,
  pitch: 0,
  yaw: 0,
  liftY: 0,
  sway: 0.018,
  swaySpeed: 0.55,
  squash: 0,
  dots: 0,
  smile: 0,
};

const POSES: Record<SpotExpression, Pose> = {
  neutral: NEUTRAL,
  // happy: eyes curve into ∩ smiles, one soft bounce, then a held 3% lift
  happy: {
    ...NEUTRAL,
    pitch: -0.03,
    liftY: 0.03,
    sway: 0.026,
    swaySpeed: 0.5,
    smile: 1,
  },
  // curious: a 10° tilt with the raised eye a quarter larger
  curious: {
    ...NEUTRAL,
    eyeAsym: 1.25,
    lookX: 0.05,
    lookY: 0.06,
    roll: 0.175,
    pitch: -0.02,
    yaw: 0.04,
    sway: 0.016,
    swaySpeed: 0.45,
  },
  // thinking: eyes drift up-right, a 6° tilt the other way, three thought dots above-right
  thinking: {
    ...NEUTRAL,
    lookX: 0.16,
    lookY: 0.2,
    roll: 0.105,
    pitch: -0.05,
    yaw: -0.06,
    sway: 0.02,
    swaySpeed: 0.3,
    dots: 1,
  },
  // sleepy: thin lines and a 5° lean
  sleepy: {
    ...NEUTRAL,
    eyeOpen: 0.6,
    lidY: 0.078,
    lidOn: 1,
    lookY: -0.05,
    roll: 0.0873,
    pitch: 0.06,
    sway: 0.012,
    swaySpeed: 0.35,
  },
  // oops: small dots, a 15° tilt that settles softly, a 2% squash
  oops: {
    ...NEUTRAL,
    eyeScale: 0.85,
    eyeOpen: 1,
    lookY: 0.02,
    roll: -0.262,
    pitch: -0.06,
    yaw: 0.05,
    sway: 0.008,
    swaySpeed: 0.8,
    squash: 1,
  },
};

/* thinking dots: a trail above-right of the head, small → medium → large */
const THINK_DOTS: {
  pos: [number, number, number];
  r: number;
  delay: number;
}[] = [
  { pos: [0.7, 0.98, 0.3], r: 0.07, delay: 0 },
  { pos: [0.94, 1.2, 0.25], r: 0.105, delay: 0.14 },
  { pos: [1.22, 1.46, 0.2], r: 0.15, delay: 0.28 },
];

/* ---------- materials ---------- */
/**
 * The clay reads as a soft subsurface by letting the emissive rise toward the
 * silhouette instead of sitting flat across the whole body: a fresnel term
 * multiplied into totalEmissiveRadiance, so the rim glows and the lit face
 * stays matte.
 */
function clayFresnel(shader: { fragmentShader: string }) {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <emissivemap_fragment>",
    `#include <emissivemap_fragment>
     float hsFresnel = pow( 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ), 2.2 );
     totalEmissiveRadiance *= mix( 0.35, 1.7, hsFresnel );`,
  );
}
const clayCacheKey = () => "hs-spot-clay";

function ClayMaterial({ tokens }: { tokens: SpotTokens }) {
  return (
    <meshPhysicalMaterial
      color={tokens.cream}
      roughness={0.85}
      metalness={0}
      clearcoat={0}
      sheen={0.45}
      sheenRoughness={0.85}
      sheenColor="#ffffff"
      emissive={tokens.cream}
      emissiveIntensity={tokens.isDark ? 0.16 : 0.1}
      onBeforeCompile={clayFresnel}
      customProgramCacheKey={clayCacheKey}
    />
  );
}

/* ---------- the rig ---------- */
type RigProps = {
  expression: SpotExpression;
  follow: boolean;
  still: boolean;
  windowTint?: string;
  tokens: SpotTokens;
  hostRef: RefObject<HTMLDivElement | null>;
};

function SpotRig({
  expression,
  follow,
  still,
  windowTint,
  tokens,
  hostRef,
}: RigProps) {
  const body = useRef<THREE.Group>(null);
  const breathGroup = useRef<THREE.Group>(null);
  const eyeRig = useRef<THREE.Group>(null);
  const eyes = useRef<(THREE.Mesh | null)[]>([null, null]);
  const lids = useRef<(THREE.Mesh | null)[]>([null, null]);
  const smiles = useRef<(THREE.Group | null)[]>([null, null]);
  const shadow = useRef<THREE.Mesh>(null);
  const dots = useRef<(THREE.Mesh | null)[]>([null, null, null]);

  const geometry = useMemo(() => buildBody(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const smile = useMemo(() => buildSmile(), []);
  useEffect(() => () => smile.tube.dispose(), [smile]);

  const shadowTex = useMemo(() => makeShadowTexture(tokens.ink), [tokens.ink]);
  useEffect(() => () => shadowTex.dispose(), [shadowTex]);

  // the window glow: the mode's second accent unless a composite overrides it
  const glow = windowTint ?? tokens.accent2;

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
    expr: "neutral" as SpotExpression,
    pose: { ...NEUTRAL },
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
    p.eyeAsym += (target.eyeAsym - p.eyeAsym) * k;
    p.eyeOpen += (target.eyeOpen - p.eyeOpen) * k;
    p.lidY += (target.lidY - p.lidY) * k;
    p.lidOn += (target.lidOn - p.lidOn) * k;
    p.lookX += (target.lookX - p.lookX) * k;
    p.lookY += (target.lookY - p.lookY) * k;
    p.pitch += (target.pitch - p.pitch) * k;
    p.yaw += (target.yaw - p.yaw) * k;
    p.liftY += (target.liftY - p.liftY) * k;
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

    // breathing (one 4 s sine, every expression) + sway
    const breathe = still
      ? 0.015
      : 0.015 + 0.015 * Math.sin((a.t / BREATH_S) * Math.PI * 2);
    const sway = still ? 0 : Math.sin(a.t * p.swaySpeed * Math.PI * 2) * p.sway;

    // blink: every 4–7 s, in every expression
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
          a.nextBlink = a.t + 4 + Math.random() * 3;
        } else {
          blink = Math.sin(ph * Math.PI);
        }
      }
    }

    const roll = p.roll + sway;
    const lift = a.bounceY * 0.22 + p.liftY * BODY_H;
    const b = body.current;
    if (b) {
      b.rotation.set(
        p.pitch - a.pointer.y * 0.14,
        p.yaw + a.pointer.x * 0.22,
        roll,
      );
      b.position.y = lift;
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
    const round = 1 - sm; // the bean eye gives way to the smile arc
    for (let i = 0; i < 2; i++) {
      const asym = i === 1 ? p.eyeAsym : 1; // curious opens the raised eye
      const e = eyes.current[i];
      if (e) {
        const rs = Math.max(0.0001, round) * p.eyeScale * asym;
        e.scale.set(rs, rs * EYE_TALL * open, EYE_FLAT * Math.max(0.0001, round));
        e.visible = round > 0.002;
      }
      const l = lids.current[i];
      if (l) {
        const ls = p.lidOn * (1 - blink) * round * asym;
        l.scale.set(ls, ls * EYE_TALL, ls * 0.3);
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
    const sh = shadow.current;
    if (sh) {
      const ss = (1 + breathe * 0.6) * (1 - Math.max(0, lift) * 0.55);
      sh.scale.set(ss, ss, 1);
      // stay under the tip when Spot leans, so the light direction still reads
      sh.position.x = -TIP_Y * Math.sin(roll);
      (sh.material as THREE.MeshBasicMaterial).opacity = tokens.isDark
        ? 0.55
        : 0.8;
    }
  });

  const lightKey = tokens.isDark ? 1.5 : 2.3;
  const lightRim = tokens.isDark ? 1.5 : 1.0;

  return (
    <group position={[0, SPOT_LIFT, 0]}>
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

      <group ref={body}>
        <group ref={breathGroup}>
          <mesh geometry={geometry} castShadow={false} receiveShadow={false}>
            <ClayMaterial tokens={tokens} />
          </mesh>

          {/* the window: a softly lit disc at the floor of the dent + a whisper of
              spill onto the lip. Its brightness never moves with the pose or the breath. */}
          <mesh position={windowPos} quaternion={windowQuat}>
            <circleGeometry args={[WINDOW_R, 48]} />
            <meshStandardMaterial
              color={glow}
              emissive={glow}
              emissiveIntensity={tokens.isDark ? 0.45 : 0.28}
              roughness={0.55}
              metalness={0}
            />
          </mesh>
          <pointLight
            position={windowLightPos}
            color={glow}
            intensity={tokens.isDark ? 0.35 : 0.18}
            distance={0.75}
            decay={2}
          />

          {/* eyes ride on a rig so they slide across the surface together */}
          <group ref={eyeRig}>
            {EYE_DIRS.map((d, i) => (
              <group
                key={i}
                position={d.clone().multiplyScalar(EYE_DIST)}
                quaternion={eyeQuats[i]}
              >
                <mesh
                  ref={(m) => {
                    eyes.current[i] = m;
                  }}
                  rotation={[0, 0, i === 0 ? -EYE_ROLL : EYE_ROLL]}
                >
                  <sphereGeometry args={[EYE_R, 40, 28]} />
                  <meshStandardMaterial
                    color={tokens.eye}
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
                {/* happy: a thick charcoal ∩ stroke with round ends, in place of the bean */}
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
                        color={tokens.eye}
                        roughness={0.55}
                        metalness={0}
                      />
                    </mesh>
                    {smile.ends.map((p, j) => (
                      <mesh key={j} position={p}>
                        <sphereGeometry args={[SMILE_R, 20, 14]} />
                        <meshStandardMaterial
                          color={tokens.eye}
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
        position={[0, TIP_Y - 0.05, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[1.9, 0.95]} />
        <meshBasicMaterial
          map={shadowTex}
          transparent
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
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
  /** overrides the window glow colour, whatever mode the page is in */
  windowTint?: string;
  hostRef: RefObject<HTMLDivElement | null>;
};

export default function SpotCanvas({
  expression,
  size,
  follow,
  still,
  active,
  windowTint,
  hostRef,
}: SpotCanvasProps) {
  const tokens = useSpotTokens();
  const frameloop = still ? "demand" : active ? "always" : "never";
  return (
    <Canvas
      frameloop={frameloop}
      dpr={[1, 2]}
      flat
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      camera={{ fov: CAM_FOV, position: [0, 0, CAM_Z], near: 0.5, far: CAM_Z + 8 }}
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
        windowTint={windowTint}
        tokens={tokens}
        hostRef={hostRef}
      />
    </Canvas>
  );
}
