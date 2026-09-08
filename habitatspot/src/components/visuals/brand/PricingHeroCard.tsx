"use client";

import { useRef, useSyncExternalStore } from "react";
import Image from "next/image";
import { motion, useAnimationFrame, useMotionValue, useTransform } from "motion/react";
import { useMode } from "@/components/mode/ModeProvider";

export type PricingHeroCardProps = {
  className?: string;
  /** Card width in px; height follows the 3:4 portrait ratio. */
  width?: number;
};

/** Pointer tilt around the resting lean, and how fast the card chases the pointer. */
const MAX_TILT = 8;
const LERP = 0.1;
/** The card's resting yaw: 12 degrees, near edge to the viewer's left. */
const REST_LEAN = 12;
/** Idle float: 2% of the card's height, over 8 seconds. */
const FLOAT_SECONDS = 8;
const FLOAT_FRACTION = 0.02;

const STAR_SRC = "/assets/icons/shared-icon-star-512.webp";

const FINE_POINTER = "(hover: hover) and (pointer: fine)";
function subscribeFinePointer(cb: () => void) {
  const mq = matchMedia(FINE_POINTER);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
function getFinePointer() {
  return matchMedia(FINE_POINTER).matches;
}

/** The three blank bars stand proud of the face: light on the upper left, shadow to the lower right. */
const BAR_STYLE = {
  background: "color-mix(in srgb, var(--hs-clay-cream) 74%, var(--hs-cream))",
  boxShadow: "inset 1px 1px 0 rgba(255,255,255,0.85), 2px 3px 4px -1px rgba(27,26,23,0.18)",
} as const;

/**
 * Matte cream CSS-3D card (content, so no glass) with the clay star resting on its
 * upper centre. The card rests at a 12 degree lean and adds up to 8 degrees of
 * pointer tilt on top, chased with a lerp of 0.1; it floats 2% of its height over
 * 8 seconds. Reduced motion and touch devices get the resting 12 degree card, still.
 */
export function PricingHeroCard({ className, width = 220 }: PricingHeroCardProps) {
  const { reducedMotion } = useMode();
  const ref = useRef<HTMLDivElement>(null);
  const finePointer = useSyncExternalStore(subscribeFinePointer, getFinePointer, () => false);

  const tiltEnabled = finePointer && !reducedMotion;

  const px = useMotionValue(0); // -1..1 across the card
  const py = useMotionValue(0);
  const sx = useMotionValue(0); // the lerped follower
  const sy = useMotionValue(0);

  // lerp 0.1, exactly as the card specifies, instead of a spring.
  useAnimationFrame(() => {
    if (!tiltEnabled) return;
    const dx = px.get() - sx.get();
    const dy = py.get() - sy.get();
    if (Math.abs(dx) < 0.0005 && Math.abs(dy) < 0.0005) return;
    sx.set(sx.get() + dx * LERP);
    sy.set(sy.get() + dy * LERP);
  });

  // The resting lean is baked into rotateY, so the still state is the card's 12 degrees.
  const rotateY = useTransform(sx, [-1, 1], [REST_LEAN - MAX_TILT, REST_LEAN + MAX_TILT]);
  const rotateX = useTransform(sy, [-1, 1], [MAX_TILT, -MAX_TILT]);
  const starX = useTransform(sx, [-1, 1], [-8, 8]);
  const starY = useTransform(sy, [-1, 1], [-6, 6]);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!tiltEnabled || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    px.set(((e.clientX - r.left) / r.width) * 2 - 1);
    py.set(((e.clientY - r.top) / r.height) * 2 - 1);
  };
  const onLeave = () => {
    px.set(0);
    py.set(0);
  };

  const height = Math.round((width * 4) / 3);
  const starSize = Math.round(width * 0.3);
  const starTop = Math.round(height * 0.07);
  const floatY = Math.round(height * FLOAT_FRACTION);
  const loop = reducedMotion
    ? { duration: 0 }
    : { duration: FLOAT_SECONDS, ease: "easeInOut" as const, repeat: Infinity };

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={`relative ${className ?? ""}`}
      style={{ width, height, perspective: 900 }}
      aria-label="Spotlight boost"
      role="img"
    >
      <style href="hs-star-tint" precedence="default">{`
        /* No mask support: paint nothing rather than a solid accent square. */
        .hs-star-tint { display: none; }
        @supports ((-webkit-mask-image: url("#m")) or (mask-image: url("#m"))) {
          .hs-star-tint {
            display: block; position: absolute; inset: 0; pointer-events: none;
            /* hue only, so the clay keeps its own light and only its colour moves. */
            mix-blend-mode: hue;
            -webkit-mask-size: 100% 100%; mask-size: 100% 100%;
            -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat;
          }
        }
      `}</style>

      <motion.div
        className="absolute inset-0"
        style={{ transformStyle: "preserve-3d", rotateX, rotateY }}
        animate={reducedMotion ? { y: 0 } : { y: [0, -floatY, 0] }}
        transition={loop}
      >
        {/* The card face: matte cream #EFE6DA in every mode and theme, lighter top edge,
            shadow to the lower right. */}
        <div
          className="absolute inset-0 rounded-[32px]"
          style={{
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--hs-clay-cream) 86%, var(--hs-cream)) 0%, var(--hs-clay-cream) 46%, color-mix(in srgb, var(--hs-clay-cream) 93%, var(--hs-charcoal)) 100%)",
            boxShadow:
              "inset 0 1px 0 rgba(255,255,255,0.9), inset 0 -1px 0 rgba(27,26,23,0.06), 0 2px 4px rgba(27,26,23,0.06), 18px 28px 48px -22px rgba(27,26,23,0.45)",
          }}
        >
          {/* Three raised blank bars, like a plan card without words. */}
          <div className="absolute left-[14%] right-[14%] top-[52%] space-y-3">
            <div className="h-3.5 w-[70%] rounded-full" style={BAR_STYLE} />
            <div className="h-3 w-[52%] rounded-full" style={BAR_STYLE} />
            <div className="h-3 w-[40%] rounded-full" style={BAR_STYLE} />
          </div>
          {/* One accent per object. */}
          <div className="absolute left-[14%] bottom-[12%] h-2.5 w-10 rounded-full bg-hs-accent" />
        </div>

        {/* The clay star resting on the upper centre of the face. */}
        <motion.div
          className="absolute left-1/2"
          style={{
            width: starSize,
            height: starSize,
            top: starTop,
            marginLeft: -starSize / 2,
            x: starX,
            y: starY,
            translateZ: 48,
            filter: "drop-shadow(10px 16px 14px rgba(27,26,23,0.32))",
            isolation: "isolate",
          }}
          animate={reducedMotion ? { rotate: -8 } : { rotate: [-8, -4, -8] }}
          transition={loop}
        >
          <Image
            src={STAR_SRC}
            alt=""
            width={starSize}
            height={starSize}
            draggable={false}
            className="select-none"
          />
          {/* Mode tint until the pre-tinted star variants exist; Stay is already #F4A261. */}
          <span className="hs-star-tint" style={{ background: "var(--hs-accent-2)", WebkitMaskImage: `url(${STAR_SRC})`, maskImage: `url(${STAR_SRC})` }} />
        </motion.div>
      </motion.div>
    </div>
  );
}

/** Gallery demo. */
export function PricingHeroCardDemo() {
  return (
    <div className="grid place-items-center py-4">
      <PricingHeroCard />
    </div>
  );
}

export default PricingHeroCardDemo;
