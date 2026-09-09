"use client";

import { useCallback, useId, useRef, useState } from "react";
import { LayoutGroup, motion } from "motion/react";
import { MODES, type Mode } from "@/lib/mode";
import { useMode } from "@/components/mode/ModeProvider";
import { MODE_ICON, ToggleIcon } from "./ToggleIcons";

export type LiquidGlassToggleProps = {
  /** "hero" = large (58% of the container, max 420px wide, 56px tall). "docked" = compact bar version (44px). */
  size?: "hero" | "docked";
  className?: string;
};

/** The thumb's layout spring, straight off the card: stiffness 400, damping 32. */
const SPRING = { type: "spring", stiffness: 400, damping: 32 } as const;

/** Icons render at 24 px inside the pill; 28 px is reserved for the mobile bottom bar. */
const ICON_PX = 24;

/**
 * The floating three-segment mode switcher (Stay / Buy / Jobs).
 * Glass pill at 18 px blur, a sliding thumb tinted 18% with the mode accent,
 * a 1 px gradient rim that is brightest along the top edge, press squash and
 * arrow-key tabs. Calls setMode() so the whole page re-tints.
 */
export function LiquidGlassToggle({ size = "hero", className }: LiquidGlassToggleProps) {
  const { mode, setMode, reducedMotion } = useMode();
  const groupId = useId();
  const safeId = groupId.replace(/[^a-zA-Z0-9]/g, "");
  const tabRefs = useRef<Record<Mode, HTMLButtonElement | null>>({ stay: null, buy: null, jobs: null });

  const hero = size === "hero";
  const height = hero ? 56 : 44;

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, current: Mode) => {
      const i = MODES.indexOf(current);
      let next: Mode | null = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") next = MODES[(i + 1) % MODES.length];
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = MODES[(i - 1 + MODES.length) % MODES.length];
      else if (e.key === "Home") next = MODES[0];
      else if (e.key === "End") next = MODES[MODES.length - 1];
      if (!next) return;
      e.preventDefault();
      setMode(next);
      tabRefs.current[next]?.focus();
    },
    [setMode],
  );

  const spring = reducedMotion ? { duration: 0 } : SPRING;

  return (
    <LayoutGroup id={safeId}>
      <div
        className={`hs-toggle-rim relative inline-block ${hero ? "w-[58%] min-w-[300px] max-w-[420px]" : "w-auto"} ${className ?? ""}`}
        style={{ height }}
      >
        <motion.div
          layout
          transition={spring}
          role="tablist"
          aria-label="Choose what you are looking for"
          aria-orientation="horizontal"
          className="hs-glass hs-glass--toggle relative grid grid-cols-3 rounded-full overflow-hidden"
          style={{ height, padding: hero ? 5 : 4, gap: 2 }}
        >
          {MODES.map((m) => {
            const selected = mode === m;
            return (
              <motion.button
                key={m}
                ref={(el) => {
                  tabRefs.current[m] = el;
                }}
                type="button"
                role="tab"
                id={`${safeId}-tab-${m}`}
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => setMode(m)}
                onKeyDown={(e) => onKeyDown(e, m)}
                whileTap={reducedMotion ? undefined : { scaleX: 1.06, scaleY: 0.94 }}
                transition={spring}
                className={`relative z-[1] flex items-center justify-center rounded-full outline-none select-none cursor-pointer
                  after:absolute after:inset-x-0 after:top-1/2 after:h-hs-tap after:-translate-y-1/2 after:content-['']
                  focus-visible:ring-2 focus-visible:ring-[var(--hs-accent-2)] focus-visible:ring-inset
                  ${hero ? "gap-2 px-3" : "gap-1.5 px-2.5"}`}
              >
                {selected && (
                  <motion.span
                    layoutId={`${safeId}-thumb`}
                    transition={spring}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full"
                    style={{
                      // Stay #F4A261 / Buy #2A9D8F / Jobs #7B61FF, each at 18% over the surface.
                      background: "color-mix(in srgb, var(--hs-accent-2) 18%, var(--hs-surface))",
                      transitionProperty: "background-color",
                      transitionDuration: reducedMotion ? "0ms" : "var(--hs-dur-base)",
                      transitionTimingFunction: "var(--hs-ease-out)",
                      boxShadow:
                        "0 1px 2px rgba(27,26,23,0.10), 0 6px 16px -6px rgba(27,26,23,0.28), inset 0 1px 0 rgba(255,255,255,0.7)",
                    }}
                  />
                )}
                <ToggleIcon mode={m} selected={selected} size={ICON_PX} disc={hero} className="relative" />
                <span
                  className={`relative text-hs-ink ${hero ? "text-[15px]" : "text-[13px]"} font-medium tracking-[-0.01em] transition-opacity`}
                  style={{ opacity: selected ? 1 : 0.72, transitionDuration: "var(--hs-dur-fast)" }}
                >
                  {MODE_ICON[m].label}
                </span>
              </motion.button>
            );
          })}
        </motion.div>

        <style href="hs-toggle-rim" precedence="default">{`
          /* The card's edge refraction: a 1 px gradient ring, brightest along the top
             edge so the light stays above, like the clay rig. It rides the wrapper, not
             the pill, so it traces the outer rim rather than the inside of the padding.
             Painted only where the mask can be cut out, so no engine ever fills the
             pill with the gradient. */
          @supports ((mask-composite: exclude) or (-webkit-mask-composite: xor)) {
            .hs-toggle-rim::after {
              content: ""; position: absolute; inset: 0; border-radius: var(--hs-radius-pill);
              pointer-events: none; z-index: 2; padding: 1px;
              background: linear-gradient(
                180deg,
                var(--hs-glass-edge) 0%,
                color-mix(in srgb, var(--hs-glass-edge) 28%, transparent) 46%,
                color-mix(in srgb, var(--hs-glass-edge) 10%, transparent) 100%
              );
              -webkit-mask-image: linear-gradient(#000 0 0), linear-gradient(#000 0 0);
              mask-image: linear-gradient(#000 0 0), linear-gradient(#000 0 0);
              -webkit-mask-clip: content-box, border-box;
              mask-clip: content-box, border-box;
              -webkit-mask-composite: xor;
              mask-composite: exclude;
            }
          }
        `}</style>
      </div>
    </LayoutGroup>
  );
}

/** Gallery demo: the toggle floating over a photo so the glass reads, with a size switch. */
export function LiquidGlassToggleDemo() {
  const [size, setSize] = useState<"hero" | "docked">("hero");
  return (
    <div
      className="relative w-full max-w-[720px] aspect-[16/9] rounded-[var(--hs-radius-card)] overflow-hidden grid place-items-center"
      style={{
        backgroundImage: "url(/assets/stay/hero/stay-hero-16x9-start.webp)",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="w-full px-6 grid place-items-center">
        <LiquidGlassToggle size={size} />
      </div>
      <div className="absolute bottom-3 right-3 flex gap-1 rounded-full hs-glass p-1">
        {(["hero", "docked"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSize(s)}
            aria-pressed={size === s}
            className={`relative z-[1] rounded-full px-3 py-1 text-xs font-medium text-hs-ink outline-none focus-visible:ring-2 focus-visible:ring-[var(--hs-accent-2)] ${
              size === s ? "bg-hs-surface" : "opacity-70"
            }`}
          >
            {s === "hero" ? "Hero" : "Docked"}
          </button>
        ))}
      </div>
    </div>
  );
}

export default LiquidGlassToggleDemo;
