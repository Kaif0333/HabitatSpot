"use client";

import { useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, KeyRound, Lock, Phone } from "lucide-react";
import { useMode } from "@/components/mode/ModeProvider";

export type ContactChipState = "hidden" | "prompt" | "revealed";
export type ContactChipSize = "md" | "sm";

export type MaskedContactChipProps = {
  /** Controlled state. Leave undefined and the chip steps on its own click (hidden -> prompt -> revealed -> hidden). */
  state?: ContactChipState;
  onChange?: (next: ContactChipState) => void;
  /** Demo number. Real numbers only arrive from the server after unhiding. */
  number?: string;
  /** "md" is the 44 px inline chip; "sm" is the 28 px chip that fits inside a chat bubble. */
  size?: ContactChipSize;
  className?: string;
};

const SPRING = { type: "spring", stiffness: 400, damping: 32 } as const;
const EASE = [0.22, 1, 0.36, 1] as const;
const NEXT: Record<ContactChipState, ContactChipState> = { hidden: "prompt", prompt: "revealed", revealed: "hidden" };

/** One scale per size, so the chip has a single source and the Jobs phone can drop its local copy. */
const SIZES = {
  md: {
    chip: "h-11 gap-2.5 pl-4 pr-3",
    row: "gap-2.5",
    icon: 16,
    text: "text-[15px]",
    badge: "h-7 w-7",
    badgeIcon: 16,
    bar: "h-2 w-3",
    barGap: "gap-1",
    premium: "px-2.5 py-1 text-[12px]",
  },
  sm: {
    chip: "h-7 gap-1.5 pl-2.5 pr-1.5",
    row: "gap-1.5",
    icon: 11,
    text: "text-[11px]",
    badge: "h-[18px] w-[18px]",
    badgeIcon: 10,
    bar: "h-1.5 w-2.5",
    barGap: "gap-[3px]",
    premium: "px-1.5 py-0.5 text-[9px]",
  },
} as const;

/** A hidden digit: a raised blank clay bar, lit from above. Never a glyph. */
const BAR_STYLE: CSSProperties = {
  background: "color-mix(in srgb, var(--hs-ink-2) 26%, var(--hs-surface))",
  boxShadow: "inset 0 1px 0 color-mix(in srgb, var(--hs-surface) 85%, transparent), 0 1px 1px rgba(27,26,23,0.20)",
};

/**
 * Frosted pill that hides a phone number until the visitor unhides it.
 * hidden: the public country code and five raised blank bars behind a lock.
 * prompt: "Unhide contact - Premium" call to action in the mode accent.
 * revealed: the number sharpens in (blur 6px -> 0) and the chip settles to a solid neutral.
 *
 * The masked state renders bars, never obfuscated digits, so no part of a real
 * number can leak into the DOM. Glass blurs at 12 px here; only the mode toggle
 * goes to 18.
 */
export function MaskedContactChip({
  state,
  onChange,
  number = "+91 98410 27364",
  size = "md",
  className,
}: MaskedContactChipProps) {
  const { reducedMotion } = useMode();
  const [internal, setInternal] = useState<ContactChipState>("hidden");
  const current = state ?? internal;
  const s = SIZES[size];

  const advance = () => {
    const next = NEXT[current];
    if (state === undefined) setInternal(next);
    onChange?.(next);
  };

  const spring = reducedMotion ? { duration: 0 } : SPRING;
  const fade = reducedMotion ? { duration: 0 } : { duration: 0.25, ease: EASE };
  const sharpen = reducedMotion ? { duration: 0 } : { duration: 0.3, ease: EASE };
  const labels: Record<ContactChipState, string> = {
    hidden: "Phone number hidden. Tap to unhide contact.",
    prompt: "Unhide contact with Premium",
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
      className={`relative inline-flex items-center rounded-full outline-none cursor-pointer select-none
        focus-visible:ring-2 focus-visible:ring-[var(--hs-accent-2)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--hs-ground)]
        ${s.chip} ${revealed ? "bg-hs-surface border border-hs-line" : "hs-glass"} ${className ?? ""}`}
      style={
        {
          // The chip's own blur. The card gives the two glass controls different
          // values on purpose: 12 px here, 18 px on the toggle.
          "--hs-glass-blur": "12px",
          ...(revealed
            ? { boxShadow: "0 1px 2px rgba(27,26,23,0.06), 0 8px 24px -12px rgba(27,26,23,0.25)" }
            : null),
        } as CSSProperties
      }
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {current === "hidden" && (
          <motion.span
            key="hidden"
            layout
            className={`relative z-[1] flex items-center ${s.row}`}
            initial={{ opacity: 0, filter: "blur(4px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, filter: "blur(4px)" }}
            transition={fade}
          >
            <Phone size={s.icon} strokeWidth={2} className="text-hs-ink-2" aria-hidden="true" />
            {/* Only the public country code is ever printed. */}
            <span className={`hs-tabular ${s.text} font-medium text-hs-ink tracking-[0.01em]`}>+91</span>
            <span className={`flex items-center ${s.barGap}`} aria-hidden="true">
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i} className={`${s.bar} rounded-full`} style={BAR_STYLE} />
              ))}
            </span>
            <span className={`grid ${s.badge} place-items-center rounded-full bg-hs-accent-soft text-hs-ink`}>
              <Lock size={s.badgeIcon} strokeWidth={2.2} aria-hidden="true" />
            </span>
          </motion.span>
        )}

        {current === "prompt" && (
          <motion.span
            key="prompt"
            layout
            className={`relative z-[1] flex items-center ${s.row}`}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={fade}
          >
            <span className={`grid ${s.badge} place-items-center rounded-full bg-hs-accent text-hs-on-accent`}>
              <KeyRound size={s.badgeIcon} strokeWidth={2.2} aria-hidden="true" />
            </span>
            <span className={`${s.text} font-medium text-hs-ink`}>Unhide contact</span>
            <span className="text-hs-muted" aria-hidden="true">
              &middot;
            </span>
            <span className={`rounded-full bg-hs-accent font-semibold text-hs-on-accent ${s.premium}`}>Premium</span>
          </motion.span>
        )}

        {revealed && (
          <motion.span
            key="revealed"
            layout
            className={`relative z-[1] flex items-center ${s.row}`}
            initial={{ opacity: 0, filter: "blur(6px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, filter: "blur(6px)" }}
            transition={sharpen}
          >
            <Phone size={s.icon} strokeWidth={2} className="text-hs-accent" aria-hidden="true" />
            <span className={`hs-tabular ${s.text} font-semibold text-hs-ink tracking-[0.01em]`}>{number}</span>
            <span className={`grid ${s.badge} place-items-center rounded-full bg-hs-accent-soft text-hs-ink`}>
              <Check size={s.badgeIcon} strokeWidth={2.4} aria-hidden="true" />
            </span>
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

/** One demo chip: it starts on its own state, so the row is the same in every screenshot. */
function DemoChip({ start, caption }: { start: ContactChipState; caption: string }) {
  const [state, setState] = useState<ContactChipState>(start);
  return (
    <figure className="m-0 flex flex-col items-center gap-2">
      <MaskedContactChip state={state} onChange={setState} />
      <figcaption className="text-[11px] text-hs-muted">{caption}</figcaption>
    </figure>
  );
}

/** Gallery demo: the three states side by side, so the masked one is always visible. */
export function MaskedContactChipDemo() {
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-wrap items-start justify-center gap-6 rounded-[var(--hs-radius-card)] bg-hs-ground-2 px-8 py-8">
        <DemoChip start="hidden" caption="Hidden" />
        <DemoChip start="prompt" caption="Unhide prompt" />
        <DemoChip start="revealed" caption="Revealed" />
      </div>
      <p className="text-xs text-hs-muted">Click any chip to step it through hidden, unhide, revealed.</p>
    </div>
  );
}

export default MaskedContactChipDemo;
