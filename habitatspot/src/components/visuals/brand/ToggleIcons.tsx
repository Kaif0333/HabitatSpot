"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { MODES, type Mode } from "@/lib/mode";
import { useMode } from "@/components/mode/ModeProvider";

/** Which clay icon stands for which mode. Never redraw these. */
export const MODE_ICON: Record<Mode, { src: string; label: string }> = {
  stay: { src: "/assets/icons/shared-icon-house-256.webp", label: "Stay" },
  buy: { src: "/assets/icons/shared-icon-pin-256.webp", label: "Buy" },
  jobs: { src: "/assets/icons/shared-icon-briefcase-256.webp", label: "Jobs" },
};

type ToggleIconProps = {
  mode: Mode;
  selected: boolean;
  /** Rendered icon size in px (22 inside the pill, 28 in the bottom bar). */
  size?: number;
  /** Draw the accent-soft disc behind the selected icon. */
  disc?: boolean;
  className?: string;
};

/**
 * One clay icon with a selected / unselected state.
 * Selected: accent-soft disc + scale 1.08. Unselected: 70% opacity, slightly desaturated.
 * Only transform, opacity and filter animate, so nothing shifts around it.
 */
export function ToggleIcon({ mode, selected, size = 22, disc = true, className }: ToggleIconProps) {
  const { reducedMotion } = useMode();
  const icon = MODE_ICON[mode];
  const box = Math.round(size * 1.6);
  return (
    <span
      className={`relative inline-grid place-items-center shrink-0 rounded-full ${className ?? ""}`}
      style={{ width: box, height: box }}
      aria-hidden="true"
    >
      {disc && (
        <motion.span
          className="absolute inset-0 rounded-full bg-hs-accent-soft"
          initial={false}
          animate={{ opacity: selected ? 1 : 0, scale: selected ? 1 : 0.7 }}
          transition={reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 400, damping: 30 }}
        />
      )}
      <motion.span
        className="relative block"
        style={{
          width: size,
          height: size,
          filter: "drop-shadow(0 2px 3px rgba(27, 26, 23, 0.22))",
        }}
        initial={false}
        animate={{
          scale: selected ? 1.1 : 1,
          opacity: selected ? 1 : 0.88,
          filter: selected
            ? "saturate(1) drop-shadow(0 2px 3px rgba(27,26,23,0.22))"
            : "saturate(0.85) drop-shadow(0 1px 2px rgba(27,26,23,0.16))",
        }}
        transition={reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 400, damping: 30 }}
      >
        <Image src={icon.src} alt="" width={size} height={size} draggable={false} className="select-none" />
      </motion.span>
    </span>
  );
}

/**
 * Gallery demo: the three icons in a row. Click one to preview its selected state
 * (and re-tint the whole gallery, because it calls setMode()).
 */
export function ToggleIcons({ demo }: { demo?: boolean }) {
  const { mode, setMode } = useMode();
  return (
    <div className="flex items-center gap-6">
      {MODES.map((m) => (
        <button
          key={m}
          type="button"
          onClick={() => setMode(m)}
          aria-pressed={mode === m}
          aria-label={`${MODE_ICON[m].label} icon, ${mode === m ? "selected" : "unselected"}`}
          className="group flex flex-col items-center gap-2 rounded-2xl p-2 outline-none focus-visible:ring-2 focus-visible:ring-[var(--hs-accent-2)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--hs-ground)]"
        >
          <ToggleIcon mode={m} selected={mode === m} size={28} />
          {demo && (
            <span className={`text-xs font-medium ${mode === m ? "text-hs-ink" : "text-hs-muted"}`}>
              {MODE_ICON[m].label}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

export default ToggleIcons;
