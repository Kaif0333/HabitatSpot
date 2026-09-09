"use client";

import { useId, useRef } from "react";
import { motion } from "motion/react";
import { useMode } from "@/components/mode/ModeProvider";

export type SegmentedOption<T extends string> = { value: T; label: string };

export type SegmentedProps<T extends string> = {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (v: T) => void;
  /** Screen-reader name for the group, e.g. "Stay length". */
  label: string;
  className?: string;
};

const SPRING = { type: "spring", stiffness: 400, damping: 30 } as const;

/**
 * Matte segmented control (no glass: this sits inside content, not floating above it).
 * A single raised thumb slides between segments via a shared layoutId. Keyboard: arrow
 * keys move the selection, Home/End jump. Colours come only from the hs tokens.
 */
export function Segmented<T extends string>({ options, value, onChange, label, className }: SegmentedProps<T>) {
  const { reducedMotion } = useMode();
  const layoutId = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const i = options.findIndex((o) => o.value === value);
    let next = i;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % options.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + options.length) % options.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = options.length - 1;
    else return;
    e.preventDefault();
    onChange(options[next].value);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={`inline-flex items-center rounded-full bg-hs-ground-2 p-1 ${className ?? ""}`}
    >
      {options.map((o, idx) => {
        const selected = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[idx] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(o.value)}
            // The pill stays 32 px tall to the eye; the invisible ::before box
            // above and below it makes the finger target the full 44 px. A label
            // never breaks onto a second line: a pill that wraps is a pill that
            // has stopped looking like one.
            className={`relative isolate rounded-full px-4 py-1.5 text-[13px] font-medium leading-5 whitespace-nowrap outline-none transition-colors duration-[var(--hs-dur-fast)] before:absolute before:inset-x-0 before:-inset-y-1.5 before:content-[''] focus-visible:ring-2 focus-visible:ring-hs-accent-2 focus-visible:ring-offset-2 focus-visible:ring-offset-hs-ground-2 ${
              selected ? "text-hs-ink" : "text-hs-muted hover:text-hs-ink-2"
            }`}
          >
            {selected && (
              <motion.span
                layoutId={layoutId}
                transition={reducedMotion ? { duration: 0 } : SPRING}
                className="absolute inset-0 -z-10 rounded-full bg-hs-surface shadow-hs-rest"
              />
            )}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
