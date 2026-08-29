"use client";

import { useRef, useSyncExternalStore } from "react";
import Image from "next/image";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useMode } from "@/components/mode/ModeProvider";

export type PricingHeroCardProps = {
  className?: string;
  /** Card width in px; height follows the 3:4 portrait ratio. */
  width?: number;
};

const MAX_TILT = 6;
const FINE_POINTER = "(hover: hover) and (pointer: fine)";
function subscribeFinePointer(cb: () => void) {
  const mq = matchMedia(FINE_POINTER);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
function getFinePointer() {
  return matchMedia(FINE_POINTER).matches;
}

const BAR_STYLE = {
  background: "rgba(27,26,23,0.08)",
  boxShadow: "inset 0 1px 1px rgba(27,26,23,0.06), 0 1px 0 rgba(255,255,255,0.8)",
} as const;

/**
 * Matte cream CSS-3D card (content, so no glass) with the clay star floating above it.
 * Idle float: 4s ease loop on transform only. Pointer tilt: max 6deg, spring-smoothed,
 * disabled under reduced motion and on touch devices.
 */
export function PricingHeroCard({ className, width = 220 }: PricingHeroCardProps) {
  const { reducedMotion } = useMode();
  const ref = useRef<HTMLDivElement>(null);
  const finePointer = useSyncExternalStore(subscribeFinePointer, getFinePointer, () => false);

  const tiltEnabled = finePointer && !reducedMotion;

  const px = useMotionValue(0); // -1..1 across the card
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 120, damping: 18, mass: 0.6 });
  const sy = useSpring(py, { stiffness: 120, damping: 18, mass: 0.6 });
  const rotateY = useTransform(sx, [-1, 1], [-MAX_TILT, MAX_TILT]);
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
  const starSize = Math.round(width * 0.42);
  const loop = reducedMotion ? { duration: 0 } : { duration: 4, ease: "easeInOut" as const, repeat: Infinity };

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={`relative ${className ?? ""}`}
      style={{ width, height: height + starSize * 0.35, perspective: 900 }}
      aria-label="Spotlight boost"
      role="img"
    >
      <motion.div
        className="absolute left-0 right-0 bottom-0"
        style={{ height, transformStyle: "preserve-3d", rotateX, rotateY }}
        animate={reducedMotion ? { y: 0 } : { y: [0, -6, 0] }}
        transition={loop}
      >
        {/* The card face: matte cream, lighter top edge, shadow to the lower right. */}
        <div
          className="absolute inset-0 rounded-[32px]"
          style={{
            background:
              "linear-gradient(180deg, var(--hs-cream) 0%, color-mix(in oklab, var(--hs-cream) 92%, var(--hs-charcoal)) 100%)",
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

        {/* The clay star floating above the upper-centre of the card. */}
        <motion.div
          className="absolute left-1/2"
          style={{
            width: starSize,
            height: starSize,
            top: -starSize * 0.35,
            marginLeft: -starSize / 2,
            x: starX,
            y: starY,
            translateZ: 48,
            filter: "drop-shadow(10px 16px 14px rgba(27,26,23,0.32))",
          }}
          animate={reducedMotion ? { rotate: -8 } : { rotate: [-8, -4, -8] }}
          transition={loop}
        >
          <Image
            src="/assets/icons/shared-icon-star-512.webp"
            alt=""
            width={starSize}
            height={starSize}
            draggable={false}
            className="select-none"
          />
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
