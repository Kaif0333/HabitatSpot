"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { useMode } from "@/components/mode/ModeProvider";

/**
 * "Talk to the owner, not a broker": two clay chat bubbles built from the
 * universal chat-bubble icon at 60% scale. The owner bubble stays ivory, the
 * guest bubble is tinted with a CSS mask overlay in the accent (one accent
 * element only). Three typing dots take turns between the bubbles (Motion);
 * reduced motion shows the dots fully, no loop.
 */

const ICON = "/assets/icons/shared-icon-chat-bubble-256.webp";
const SHADOW = "drop-shadow(0 2px 2px rgba(27,26,23,0.10)) drop-shadow(0 12px 18px rgba(27,26,23,0.18))";

function Dots({ color, delay, reduced }: { color: string; delay: number; reduced: boolean }) {
  return (
    <span className="flex items-center gap-[5px]" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="block size-2 rounded-full"
          style={{ background: color }}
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
  children,
}: {
  size: number;
  mirrored?: boolean;
  tint?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="relative" style={{ width: size, height: size, filter: SHADOW }}>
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
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background: "var(--hs-accent)",
            opacity: 0.55,
            mixBlendMode: "multiply",
            WebkitMaskImage: `url(${ICON})`,
            maskImage: `url(${ICON})`,
            WebkitMaskSize: "100% 100%",
            maskSize: "100% 100%",
            transform: mirrored ? "scaleX(-1)" : undefined,
          }}
        />
      ) : null}
      <div className="absolute inset-0 grid place-items-center" style={{ paddingBottom: size * 0.12 }}>
        {children}
      </div>
    </div>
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
        <Bubble size={big}>
          <Dots color="var(--hs-ink-2)" delay={0} reduced={reducedMotion} />
        </Bubble>
      </div>
      <div className="absolute" style={{ right: 0, top: size * 0.04 }}>
        <Bubble size={small} mirrored tint>
          <Dots color="#fff" delay={1.2} reduced={reducedMotion} />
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
      <span className="text-[11px] text-hs-muted">Owner (ivory) and guest (accent) take turns typing.</span>
    </div>
  );
}
