"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { useMode } from "@/components/mode/ModeProvider";
import { SpotMascot, type SpotExpression } from "./SpotMascot";
import { SpotFlat } from "./SpotFlat";

/** Gallery demo: Spot at hero size, five expression buttons, the flat twin beside it. */
const OPTIONS: { value: SpotExpression; label: string; hint: string }[] = [
  { value: "idle", label: "Idle", hint: "Breathes, blinks now and then." },
  {
    value: "happy",
    label: "Happy",
    hint: "Eyes curve into smiles, the window warms, and Spot gives one soft bounce.",
  },
  {
    value: "sleepy",
    label: "Sleepy",
    hint: "Half-closed eyes, slower breathing, a small lean.",
  },
  {
    value: "oops",
    label: "Oops",
    hint: "Round wide eyes and a small tilt of the head, like a gentle surprise.",
  },
  {
    value: "thinking",
    label: "Thinking",
    hint: "Looks up and to the right while three thought dots grow above its head.",
  },
];

const spring = { type: "spring", stiffness: 400, damping: 30 } as const;

export function SpotMascotDemo() {
  const [expression, setExpression] = useState<SpotExpression>("idle");
  const { reducedMotion } = useMode();
  const current = OPTIONS.find((o) => o.value === expression) ?? OPTIONS[0];

  return (
    <div className="flex w-full flex-col items-center gap-6 py-4">
      <div className="flex items-end gap-10">
        <SpotMascot expression={expression} size={300} follow />
        <div className="flex flex-col items-center gap-2">
          <SpotFlat expression={expression} size={96} />
          <span className="text-[11px] tracking-wide text-hs-muted">
            flat fallback
          </span>
        </div>
      </div>

      <div
        role="radiogroup"
        aria-label="Spot expression"
        className="flex flex-wrap justify-center gap-1.5"
      >
        {OPTIONS.map((o) => {
          const on = o.value === expression;
          return (
            <motion.button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setExpression(o.value)}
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
              {o.label}
            </motion.button>
          );
        })}
      </div>

      <p className="max-w-sm text-center text-[13px] leading-relaxed text-hs-muted">
        {current.hint}{" "}
        {reducedMotion
          ? "Reduced motion is on, so Spot holds a still pose."
          : "Move your cursor around the page: Spot's eyes and head follow it."}
      </p>
    </div>
  );
}

export default SpotMascotDemo;
