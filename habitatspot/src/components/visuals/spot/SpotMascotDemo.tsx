"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { useMode } from "@/components/mode/ModeProvider";
import {
  SPOT_EXPRESSIONS,
  SPOT_HERO_SIZE,
  SpotMascot,
  type SpotExpression,
} from "./SpotMascot";
import { SpotFlat } from "./SpotFlat";

/** Gallery demo: Spot at hero size, the six expressions, the flat twin beside it. */
const HINTS: Record<SpotExpression, { label: string; hint: string }> = {
  neutral: { label: "Neutral", hint: "Breathes on a four-second cycle, blinks every few seconds." },
  happy: {
    label: "Happy",
    hint: "Eyes curve into smiles, one soft bounce, then Spot holds itself a little higher.",
  },
  curious: {
    label: "Curious",
    hint: "Tips its head ten degrees and opens the raised eye wider, as if listening.",
  },
  thinking: {
    label: "Thinking",
    hint: "Looks up and to the right while three thought beads grow above its head.",
  },
  sleepy: { label: "Sleepy", hint: "Eyes close to thin lines and Spot leans, half asleep." },
  oops: { label: "Oops", hint: "Small startled dots and a fifteen-degree tilt, like a gentle wince." },
};

const spring = { type: "spring", stiffness: 400, damping: 30 } as const;

export function SpotMascotDemo() {
  const [expression, setExpression] = useState<SpotExpression>("neutral");
  const { reducedMotion } = useMode();
  const wrapRef = useRef<HTMLDivElement>(null);
  // The card's size rule, applied for real: 640 px on desktop, 320 px on mobile.
  const [hero, setHero] = useState<number>(SPOT_HERO_SIZE.mobile);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const pick = () =>
      setHero(el.clientWidth >= 900 ? SPOT_HERO_SIZE.desktop : SPOT_HERO_SIZE.mobile);
    pick();
    const ro = new ResizeObserver(pick);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={wrapRef} className="flex w-full flex-col items-center gap-6 py-4">
      <div className="flex items-end gap-10">
        <SpotMascot expression={expression} size={hero} follow />
        <div className="flex flex-col items-center gap-2">
          <SpotFlat expression={expression} size={96} />
          <span className="text-[11px] tracking-wide text-hs-muted">
            flat twin
          </span>
        </div>
      </div>

      <div
        role="radiogroup"
        aria-label="Spot expression"
        className="flex flex-wrap justify-center gap-1.5"
      >
        {SPOT_EXPRESSIONS.map((value) => {
          const on = value === expression;
          return (
            <motion.button
              key={value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setExpression(value)}
              whileTap={reducedMotion ? undefined : { scale: 0.96 }}
              transition={spring}
              className={[
                "rounded-full border px-3.5 py-1.5 text-[13px] font-medium outline-none",
                "focus-visible:ring-2 focus-visible:ring-hs-accent focus-visible:ring-offset-2 focus-visible:ring-offset-hs-ground",
                on
                  ? "border-hs-ink bg-hs-ink text-hs-ground"
                  : "border-hs-line bg-hs-surface text-hs-ink-2 hover:text-hs-ink",
              ].join(" ")}
              style={{
                transitionProperty: "color, background-color, border-color",
                transitionDuration: "var(--hs-dur-fast)",
              }}
            >
              {HINTS[value].label}
            </motion.button>
          );
        })}
      </div>

      <p className="max-w-sm text-center text-[13px] leading-relaxed text-hs-muted">
        {HINTS[expression].hint}{" "}
        {reducedMotion
          ? "Reduced motion is on, so Spot holds a still pose."
          : "Move your cursor around the page: Spot's eyes and head follow it."}
      </p>
    </div>
  );
}

export default SpotMascotDemo;
