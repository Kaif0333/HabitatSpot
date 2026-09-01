"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Lock, Phone, Sparkle } from "lucide-react";
import { useMode } from "@/components/mode/ModeProvider";

export type ContactChipState = "hidden" | "prompt" | "revealed";

export type MaskedContactChipProps = {
  /** Controlled state. Leave undefined and the chip steps on its own click (hidden -> prompt -> revealed -> hidden). */
  state?: ContactChipState;
  onChange?: (next: ContactChipState) => void;
  /** Demo number. Real numbers only arrive from the server after unlock. */
  number?: string;
  className?: string;
};

const SPRING = { type: "spring", stiffness: 400, damping: 30 } as const;
const EASE = [0.22, 1, 0.36, 1] as const;
const NEXT: Record<ContactChipState, ContactChipState> = { hidden: "prompt", prompt: "revealed", revealed: "hidden" };

/**
 * Frosted pill that hides a phone number until the visitor unlocks it.
 * hidden: "+91 98" plus five blank bars under blur and a lock.
 * prompt: "Unlock contact - Premium" call to action in the mode accent.
 * revealed: the number sharpens in (blur 6px -> 0) and the chip settles to a solid neutral.
 */
export function MaskedContactChip({ state, onChange, number = "+91 98410 27364", className }: MaskedContactChipProps) {
  const { reducedMotion } = useMode();
  const [internal, setInternal] = useState<ContactChipState>("hidden");
  const current = state ?? internal;

  const advance = () => {
    const next = NEXT[current];
    if (state === undefined) setInternal(next);
    onChange?.(next);
  };

  const spring = reducedMotion ? { duration: 0 } : SPRING;
  const fade = reducedMotion ? { duration: 0 } : { duration: 0.25, ease: EASE };
  const sharpen = reducedMotion ? { duration: 0 } : { duration: 0.3, ease: EASE };
  const labels: Record<ContactChipState, string> = {
    hidden: "Phone number hidden. Tap to unlock contact.",
    prompt: "Unlock contact with Premium",
    revealed: `Phone number ${number}. Tap to hide again.`,
  };
  const revealed = current === "revealed";

  return (
    <motion.button
      type="button"
      layout
      transition={spring}
      onClick={advance}
      aria-label={labels[current]}
      aria-live="polite"
      whileTap={reducedMotion ? undefined : { scale: 0.97 }}
      className={`relative inline-flex h-11 items-center gap-2.5 rounded-full pl-4 pr-3 outline-none cursor-pointer select-none
        focus-visible:ring-2 focus-visible:ring-[var(--hs-accent-2)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--hs-ground)]
        ${revealed ? "bg-hs-surface border border-hs-line" : "hs-glass"} ${className ?? ""}`}
      style={revealed ? { boxShadow: "0 1px 2px rgba(27,26,23,0.06), 0 8px 24px -12px rgba(27,26,23,0.25)" } : undefined}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {current === "hidden" && (
          <motion.span
            key="hidden"
            layout
            className="relative z-[1] flex items-center gap-2.5"
            initial={{ opacity: 0, filter: "blur(4px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, filter: "blur(4px)" }}
            transition={fade}
          >
            <Phone size={16} strokeWidth={2} className="text-hs-ink-2" aria-hidden="true" />
            <span className="hs-tabular text-[15px] font-medium text-hs-ink tracking-[0.01em]">+91 98</span>
            {/* Blank bars, never real glyphs, so nothing can leak. */}
            <span className="flex items-center gap-1" style={{ filter: "blur(1.5px)" }} aria-hidden="true">
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i} className="h-2.5 w-2.5 rounded-full bg-hs-ink-2" style={{ opacity: 0.55 }} />
              ))}
            </span>
            <span className="grid h-7 w-7 place-items-center rounded-full bg-hs-accent-soft text-hs-ink">
              <Lock size={13} strokeWidth={2.2} aria-hidden="true" />
            </span>
          </motion.span>
        )}

        {current === "prompt" && (
          <motion.span
            key="prompt"
            layout
            className="relative z-[1] flex items-center gap-2.5"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={fade}
          >
            <span className="grid h-7 w-7 place-items-center rounded-full bg-hs-accent text-hs-on-accent">
              <Sparkle size={13} strokeWidth={2.2} aria-hidden="true" />
            </span>
            <span className="text-[15px] font-medium text-hs-ink">Unlock contact</span>
            <span className="text-hs-muted" aria-hidden="true">
              &middot;
            </span>
            <span className="rounded-full bg-hs-accent px-2.5 py-1 text-[12px] font-semibold text-hs-on-accent">Premium</span>
          </motion.span>
        )}

        {revealed && (
          <motion.span
            key="revealed"
            layout
            className="relative z-[1] flex items-center gap-2.5"
            initial={{ opacity: 0, filter: "blur(6px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, filter: "blur(6px)" }}
            transition={sharpen}
          >
            <Phone size={16} strokeWidth={2} className="text-hs-accent" aria-hidden="true" />
            <span className="hs-tabular text-[15px] font-semibold text-hs-ink tracking-[0.01em]">{number}</span>
            <span className="grid h-7 w-7 place-items-center rounded-full bg-hs-accent-soft text-hs-ink">
              <Check size={13} strokeWidth={2.4} aria-hidden="true" />
            </span>
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

/** Gallery demo: chip on a soft ground, auto-stepping every few seconds until you click it. */
export function MaskedContactChipDemo() {
  const { reducedMotion } = useMode();
  const [state, setState] = useState<ContactChipState>("hidden");
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (touched || reducedMotion) return;
    const t = setInterval(() => setState((s) => NEXT[s]), 2600);
    return () => clearInterval(t);
  }, [touched, reducedMotion]);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="rounded-[var(--hs-radius-card)] bg-hs-ground-2 px-10 py-8">
        <MaskedContactChip
          state={state}
          onChange={(n) => {
            setTouched(true);
            setState(n);
          }}
        />
      </div>
      <p className="text-xs text-hs-muted">Click the chip to step through hidden, unlock, revealed.</p>
    </div>
  );
}

export default MaskedContactChipDemo;
