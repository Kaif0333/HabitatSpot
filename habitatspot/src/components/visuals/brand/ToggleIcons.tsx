"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { MODES, MODE_META, type Mode } from "@/lib/mode";
import { useMode } from "@/components/mode/ModeProvider";

/** Which clay icon stands for which mode. Never redraw these. */
export const MODE_ICON: Record<Mode, { src: string; label: string }> = {
  stay: { src: "/assets/icons/shared-icon-house-256.webp", label: "Stay" },
  buy: { src: "/assets/icons/shared-icon-pin-256.webp", label: "Buy" },
  jobs: { src: "/assets/icons/shared-icon-briefcase-256.webp", label: "Jobs" },
};

/**
 * The accent each icon's coloured region has to carry — the icon's OWN mode, never
 * the page's. All three clay masters were lit with the Stay coral, so the pin arch
 * and the briefcase clasp are re-hued here (house roof #E76F51, pin arch #2A9D8F,
 * briefcase clasp #7B61FF) until pre-tinted variants exist.
 */
const ICON_TINT: Record<Mode, string> = {
  stay: MODE_META.stay.accent,
  buy: MODE_META.buy.accent2,
  jobs: MODE_META.jobs.accent2,
};

/** The card's state change: 150 ms ease-out (= --hs-dur-fast / --hs-ease-out). */
const STATE = { duration: 0.15, ease: [0.22, 1, 0.36, 1] } as const;

/** The resting drop shadow. Unselected adds grayscale; reduced motion keeps this one. */
const REST_FILTER = "drop-shadow(0 2px 3px rgba(27,26,23,0.22))";
const DIM_FILTER = "grayscale(0.6) drop-shadow(0 1px 2px rgba(27,26,23,0.16))";

type ToggleIconProps = {
  mode: Mode;
  selected: boolean;
  /** Rendered icon size in px (24 inside the pill, 28 in the mobile bottom bar). */
  size?: number;
  /** Draw the accent-soft disc behind the selected icon. */
  disc?: boolean;
  className?: string;
};

/**
 * One clay icon with a selected / unselected state.
 * Selected: accent-soft disc, scale 1.08 and the icon's own mode accent on its
 * coloured region. Unselected: 55% opacity, grayscale 60%.
 * Only transform, opacity and filter animate, so nothing shifts around it.
 * Reduced motion changes opacity and nothing else, exactly as the card asks.
 */
export function ToggleIcon({ mode, selected, size = 24, disc = true, className }: ToggleIconProps) {
  const { reducedMotion } = useMode();
  const icon = MODE_ICON[mode];
  // Without the disc there is nothing to leave room for, which is how a 24 px icon
  // fits the 44 px docked pill (36 px of inner height) without touching the rim.
  const box = disc ? Math.round(size * 1.6) : size;
  return (
    <span
      className={`relative inline-grid place-items-center shrink-0 rounded-full ${className ?? ""}`}
      style={{ width: box, height: box }}
      aria-hidden="true"
    >
      <style href="hs-icon-tint" precedence="default">{`
        /* No mask support: paint nothing rather than a solid accent square. */
        .hs-icon-tint { display: none; }
        @supports ((-webkit-mask-image: url("#m")) or (mask-image: url("#m"))) {
          .hs-icon-tint {
            display: block; position: absolute; inset: 0; pointer-events: none;
            /* hue only: the near-neutral cream body keeps its colour, the saturated
               roof / arch / clasp move to the mode accent. */
            mix-blend-mode: hue;
            -webkit-mask-size: 100% 100%; mask-size: 100% 100%;
            -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat;
          }
        }
      `}</style>

      {disc && (
        <motion.span
          className="absolute inset-0 rounded-full bg-hs-accent-soft"
          initial={false}
          animate={{ opacity: selected ? 1 : 0, scale: selected ? 1 : 0.7 }}
          transition={reducedMotion ? { duration: 0 } : STATE}
        />
      )}
      <motion.span
        className="relative block"
        style={{ width: size, height: size, filter: REST_FILTER, isolation: "isolate" }}
        initial={false}
        animate={
          reducedMotion
            ? { scale: 1, opacity: selected ? 1 : 0.55, filter: REST_FILTER }
            : {
                scale: selected ? 1.08 : 1,
                opacity: selected ? 1 : 0.55,
                filter: selected ? REST_FILTER : DIM_FILTER,
              }
        }
        transition={reducedMotion ? { duration: 0 } : STATE}
      >
        <Image src={icon.src} alt="" width={size} height={size} draggable={false} className="select-none" />
        {selected && (
          <span
            className="hs-icon-tint"
            style={{
              background: ICON_TINT[mode],
              WebkitMaskImage: `url(${icon.src})`,
              maskImage: `url(${icon.src})`,
            }}
          />
        )}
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
