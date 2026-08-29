"use client";

import { useCallback, useId, useRef, useState, useSyncExternalStore } from "react";
import { LayoutGroup, motion } from "motion/react";
import { MODES, type Mode } from "@/lib/mode";
import { useMode } from "@/components/mode/ModeProvider";
import { MODE_ICON, ToggleIcon } from "./ToggleIcons";

export type LiquidGlassToggleProps = {
  /** "hero" = large (max 440px wide, 56px tall). "docked" = compact bar version (44px). */
  size?: "hero" | "docked";
  className?: string;
};

const SPRING = { type: "spring", stiffness: 400, damping: 30 } as const;

/** Chromium is the only engine that renders `backdrop-filter: url(#svgFilter)`. */
const noopSubscribe = () => () => {};
function detectChromiumRefraction(): boolean {
  try {
    const ua = navigator.userAgent;
    const isChromium = /Chrome|Chromium|Edg\//.test(ua) && !/Firefox|FxiOS/.test(ua);
    const supports = typeof CSS !== "undefined" && CSS.supports("backdrop-filter", "url(#x) blur(1px)");
    return isChromium && supports;
  } catch {
    return false;
  }
}
function useChromiumRefraction() {
  return useSyncExternalStore(noopSubscribe, detectChromiumRefraction, () => false);
}

/**
 * The floating three-segment mode switcher (Stay / Buy / Jobs).
 * Glass pill, sliding liquid thumb (Motion layoutId spring), press squash, hover sheen,
 * keyboard tabs with arrow keys. Calls setMode() so the whole page re-tints.
 */
export function LiquidGlassToggle({ size = "hero", className }: LiquidGlassToggleProps) {
  const { mode, setMode, reducedMotion } = useMode();
  const groupId = useId();
  const safeId = groupId.replace(/[^a-zA-Z0-9]/g, "");
  const filterId = `hs-refract-${safeId}`;
  const refraction = useChromiumRefraction();
  const tabRefs = useRef<Record<Mode, HTMLButtonElement | null>>({ stay: null, buy: null, jobs: null });

  const hero = size === "hero";
  const height = hero ? 56 : 44;
  const iconPx = hero ? 28 : 22;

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
        className={`relative inline-block ${hero ? "w-full max-w-[440px]" : "w-auto"} ${className ?? ""}`}
        style={{ height }}
      >
        {/* Refraction layer: SVG displacement behind the pill (Chromium only). Others: blur only from .hs-glass. */}
        {refraction && (
          <>
            <svg width="0" height="0" aria-hidden="true" className="absolute">
              <defs>
                <filter id={filterId} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
                  <feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="2" seed="3" result="noise" />
                  <feGaussianBlur in="noise" stdDeviation="2" result="soft" />
                  <feDisplacementMap in="SourceGraphic" in2="soft" scale="5" xChannelSelector="R" yChannelSelector="G" />
                </filter>
              </defs>
            </svg>
            <motion.div
              layout
              transition={spring}
              aria-hidden="true"
              className="absolute inset-0 rounded-full pointer-events-none"
              style={{
                backdropFilter: `url(#${filterId}) blur(var(--hs-glass-blur)) saturate(var(--hs-glass-sat))`,
                WebkitBackdropFilter: `url(#${filterId}) blur(var(--hs-glass-blur)) saturate(var(--hs-glass-sat))`,
              }}
            />
          </>
        )}

        <motion.div
          layout
          transition={spring}
          role="tablist"
          aria-label="Choose what you are looking for"
          aria-orientation="horizontal"
          className="hs-glass hs-toggle-sheen relative grid grid-cols-3 rounded-full overflow-hidden"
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
                  focus-visible:ring-2 focus-visible:ring-[var(--hs-accent-2)] focus-visible:ring-inset
                  ${hero ? "gap-2 px-3" : "gap-1.5 px-2.5"}`}
              >
                {selected && (
                  <motion.span
                    layoutId={`${safeId}-thumb`}
                    transition={spring}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-hs-surface"
                    style={{
                      boxShadow:
                        "0 1px 2px rgba(27,26,23,0.10), 0 6px 16px -6px rgba(27,26,23,0.28), inset 0 1px 0 rgba(255,255,255,0.7)",
                    }}
                  />
                )}
                <ToggleIcon mode={m} selected={selected} size={iconPx} disc={hero} className="relative" />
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

        <style href="hs-toggle-sheen" precedence="default">{`
          .hs-toggle-sheen::after {
            content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 2;
            background: linear-gradient(115deg, rgba(255,255,255,0) 30%, rgba(255,255,255,0.35) 50%, rgba(255,255,255,0) 70%);
            transform: translateX(-120%);
            opacity: 0;
          }
          .hs-toggle-sheen:hover::after {
            opacity: 1;
            transition: transform 700ms var(--hs-ease-out), opacity 150ms linear;
            transform: translateX(120%);
          }
          @media (prefers-reduced-motion: reduce) {
            .hs-toggle-sheen:hover::after { transition: none; transform: none; opacity: 0; }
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
        backgroundImage: "url(/assets/stay/hero/stay-hero-first-16x9.png)",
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
