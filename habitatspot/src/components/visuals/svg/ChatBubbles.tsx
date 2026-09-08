"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { useMode } from "@/components/mode/ModeProvider";
import { ClayTintOverlay } from "./ClayDefs";

/**
 * "Talk to the owner, not a broker": two clay chat bubbles built from the one
 * universal chat-bubble icon. The owner bubble stays ivory; the guest bubble is
 * the same image mirrored, tinted peach through a masked overlay (accent-2, one
 * accent element only) that hides itself where masks are unsupported rather
 * than dropping a solid block on the artwork.
 *
 * Each bubble floats 6 px up and back over 3.5 s, the guest half a period
 * behind, and three typing dots take turns between them. Reduced motion holds
 * both bubbles still with the dots fully shown.
 */

const ICON = "/assets/icons/shared-icon-chat-bubble-512.webp";
const SHADOW = "drop-shadow(0 2px 2px rgba(27,26,23,0.10)) drop-shadow(0 12px 18px rgba(27,26,23,0.18))";
const FLOAT_SECONDS = 3.5;
/** One token for both indicators: the bubbles are clay objects, so the dots do not flip with the theme. */
const DOT = "var(--hs-charcoal)";

function Dots({ delay, reduced }: { delay: number; reduced: boolean }) {
  return (
    <span className="flex items-center gap-[5px]" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="block size-2 rounded-full"
          style={{ background: DOT }}
          initial={false}
          animate={reduced ? { opacity: 1, y: 0 } : { opacity: [0.35, 1, 0.35], y: [0, -3, 0] }}
          transition={
            reduced
              ? { duration: 0 }
              : { duration: 0.9, repeat: Infinity, repeatDelay: 1.5, ease: "easeInOut", delay: delay + i * 0.14 }
          }
        />
      ))}
    </span>
  );
}

function Bubble({
  size,
  mirrored,
  tint,
  float,
  reduced,
  children,
}: {
  size: number;
  mirrored?: boolean;
  tint?: boolean;
  /** seconds of offset into the float cycle */
  float: number;
  reduced: boolean;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      className="relative"
      style={{ width: size, height: size, filter: SHADOW }}
      initial={false}
      animate={reduced ? { y: 0 } : { y: [0, -6, 0] }}
      transition={
        reduced
          ? { duration: 0 }
          : { duration: FLOAT_SECONDS, repeat: Infinity, ease: "easeInOut", delay: -float }
      }
    >
      <Image
        src={ICON}
        alt=""
        width={size}
        height={size}
        draggable={false}
        className="select-none"
        style={{ transform: mirrored ? "scaleX(-1)" : undefined }}
      />
      {tint ? (
        <ClayTintOverlay
          src={ICON}
          tint="var(--hs-accent-2)"
          style={{ transform: mirrored ? "scaleX(-1)" : undefined }}
        />
      ) : null}
      <div className="absolute inset-0 grid place-items-center" style={{ paddingBottom: size * 0.12 }}>
        {children}
      </div>
    </motion.div>
  );
}

export function ChatBubbles({ size = 240 }: { size?: number }) {
  const { reducedMotion } = useMode();
  const big = size * 0.6;
  const small = size * 0.46;
  return (
    <div
      role="img"
      aria-label="Owner and guest chatting directly, no broker"
      className="relative"
      style={{ width: size, height: size }}
    >
      <div className="absolute" style={{ left: 0, bottom: size * 0.08 }}>
        <Bubble size={big} float={0} reduced={reducedMotion}>
          <Dots delay={0} reduced={reducedMotion} />
        </Bubble>
      </div>
      <div className="absolute" style={{ right: 0, top: size * 0.04 }}>
        <Bubble size={small} mirrored tint float={FLOAT_SECONDS / 2} reduced={reducedMotion}>
          <Dots delay={1.2} reduced={reducedMotion} />
        </Bubble>
      </div>
    </div>
  );
}

/** Gallery stage. */
export function ChatBubblesDemo() {
  return (
    <div className="flex flex-col items-center gap-3">
      <ChatBubbles />
      <span className="text-[11px] text-hs-muted">Owner (ivory) and guest (peach) take turns typing.</span>
    </div>
  );
}
