"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import { motion } from "motion/react";
import { MODES, MODE_META, type Mode } from "@/lib/mode";
import { useMode } from "@/components/mode/ModeProvider";
import { ToggleIcon } from "@/components/visuals/brand/ToggleIcons";
import { Segmented } from "@/components/visuals/shared/Segmented";

/** Same curve as --hs-ease-out, as numbers for Motion. */
const EASE_OUT = [0.22, 1, 0.36, 1] as const;
const GROW_SPRING = { type: "spring", stiffness: 300, damping: 32 } as const;
const FEATHER = 48; // px of overlap where one panel's light fades into the next

// ---- media per mode -------------------------------------------------------------
/**
 * Where each mode's hero media comes from. Stay has a real still; Buy and Jobs are
 * slots for the video loops that do not exist yet, drawn from the tokens meanwhile.
 */
export const MODE_MEDIA: Record<Mode, { src: string | null; objectPosition: string }> = {
  stay: { src: "/assets/stay/hero/stay-hero-first-16x9.png", objectPosition: "50% 64%" },
  buy: { src: null, objectPosition: "50% 50%" },
  jobs: { src: null, objectPosition: "50% 50%" },
};

// A tiny grey noise tile, painted once on the client. Empty string on the server.
let noiseTile: string | null = null;
function getNoiseTile() {
  if (noiseTile !== null) return noiseTile;
  if (typeof document === "undefined") return "";
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  if (!ctx) return (noiseTile = "");
  const img = ctx.createImageData(128, 128);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = 120 + Math.floor(Math.random() * 80);
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return (noiseTile = c.toDataURL("image/png"));
}
const noop = () => () => {};

/** Placeholder for a hero video that has not been shot yet: mode-tinted gradient, faint grain, a horizon. */
export function ModePlaceholder({ mode, label = true }: { mode: Mode; label?: boolean }) {
  const meta = MODE_META[mode];
  const noise = useSyncExternalStore(noop, getNoiseTile, () => "");
  return (
    <div
      className="absolute inset-0"
      aria-hidden="true"
      style={{
        background: `linear-gradient(180deg, color-mix(in oklab, ${meta.ground} 82%, ${meta.accent2}) 0%, ${meta.ground} 46%, color-mix(in oklab, ${meta.ground} 76%, ${meta.accent}) 100%)`,
      }}
    >
      {/* the horizon: a hairline where floor meets wall */}
      <div className="absolute inset-x-0 top-[61%] h-px" style={{ background: `color-mix(in srgb, ${meta.accent} 26%, transparent)` }} />
      {noise && (
        <div
          className="absolute inset-0 opacity-[0.07] mix-blend-multiply"
          style={{ backgroundImage: `url(${noise})`, backgroundSize: "128px 128px" }}
        />
      )}
      {label && (
        <span className="absolute right-4 top-4 text-[11px] font-medium tracking-wide text-hs-muted">
          Video loop slot · {meta.short} hero
        </span>
      )}
    </div>
  );
}

/** The mode's hero media, filling its parent (which must be positioned). */
export function ModeMedia({ mode, priority, sizes = "100vw", label }: { mode: Mode; priority?: boolean; sizes?: string; label?: boolean }) {
  const m = MODE_MEDIA[mode];
  if (!m.src) return <ModePlaceholder mode={mode} label={label} />;
  return (
    <Image
      src={m.src}
      alt=""
      fill
      priority={priority}
      sizes={sizes}
      draggable={false}
      className="select-none"
      style={{ objectFit: "cover", objectPosition: m.objectPosition }}
    />
  );
}

// ---- layout query ------------------------------------------------------------------
const ROW_QUERY = "(min-width: 768px)";
function subscribeRow(cb: () => void) {
  const mq = matchMedia(ROW_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const getRow = () => matchMedia(ROW_QUERY).matches;

// ---- the triptych -------------------------------------------------------------------
export type RootTriptychProps = {
  /** In the gallery: swallow the navigation and only switch the mode. */
  demo?: boolean;
  /** Called after a panel is chosen (the mode has already been applied). */
  onSelect?: (mode: Mode) => void;
  /** Height of the row layout. Stacked (mobile) panels are 33vh each. */
  height?: number | string;
  className?: string;
};

const MotionLink = motion.create(Link);

/**
 * The root '/' mode chooser: three tall panels, Stay / Buy / Jobs. Hover or focus
 * grows a panel from flex 1 to 1.35 on a spring while its mode tint deepens; the
 * seams are 48 px feathers so the change of light does the dividing. Click goes to
 * /stay, /buy or /jobs (and applies the mode). Arrow keys move between panels.
 * Under 768 px the panels stack, each a third of the viewport tall.
 */
export function RootTriptych({ demo, onSelect, height = "100dvh", className }: RootTriptychProps) {
  const { mode, setMode, reducedMotion } = useMode();
  const isRow = useSyncExternalStore(subscribeRow, getRow, () => true);
  const [hot, setHot] = useState<Mode | null>(null);
  const [focused, setFocused] = useState<Mode | null>(null);
  const refs = useRef<Partial<Record<Mode, HTMLAnchorElement | null>>>({});

  const grown = isRow ? (hot ?? focused) : null;

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const current = focused ?? mode;
    const i = MODES.indexOf(current);
    let next = i;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % MODES.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + MODES.length) % MODES.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = MODES.length - 1;
    else return;
    e.preventDefault();
    refs.current[MODES[next]]?.focus();
  };

  return (
    <div
      role="group"
      aria-label="Choose what you are here for"
      onKeyDown={onKeyDown}
      className={`relative flex w-full overflow-hidden ${isRow ? "flex-row" : "flex-col"} ${className ?? ""}`}
      style={{ height: isRow ? height : undefined, isolation: "isolate" }}
    >
      {MODES.map((m, index) => {
        const meta = MODE_META[m];
        const isGrown = grown === m;
        const active = mode === m;
        const feather = index > 0;
        const maskDir = isRow ? "to right" : "to bottom";
        return (
          <MotionLink
            key={m}
            prefetch={false}
            href={`/${m}`}
            ref={(el: HTMLAnchorElement | null) => {
              refs.current[m] = el;
            }}
            aria-label={`${meta.label}. ${meta.tagline}`}
            aria-current={active ? "page" : undefined}
            className="group relative block min-w-0 basis-0 outline-none"
            style={{ zIndex: index + 1, minHeight: isRow ? undefined : "33vh" }}
            initial={false}
            animate={{ flexGrow: isGrown ? 1.35 : 1 }}
            transition={reducedMotion ? { duration: 0 } : GROW_SPRING}
            onHoverStart={() => setHot(m)}
            onHoverEnd={() => setHot((h) => (h === m ? null : h))}
            onFocus={() => setFocused(m)}
            onBlur={() => setFocused((f) => (f === m ? null : f))}
            onClick={(e: React.MouseEvent) => {
              if (demo) e.preventDefault();
              setMode(m);
              onSelect?.(m);
            }}
          >
            {/* media, reaching 48 px into the previous panel and feathered so the seam is only light */}
            <div
              className="absolute"
              aria-hidden="true"
              style={{
                inset: isRow ? `0 0 0 ${feather ? -FEATHER : 0}px` : `${feather ? -FEATHER : 0}px 0 0 0`,
                maskImage: feather ? `linear-gradient(${maskDir}, transparent, #000 ${FEATHER}px)` : undefined,
                WebkitMaskImage: feather ? `linear-gradient(${maskDir}, transparent, #000 ${FEATHER}px)` : undefined,
              }}
            >
              <ModeMedia mode={m} priority={index === 0} sizes="(min-width: 768px) 45vw, 100vw" label={false} />
              {/* the mode's colour temperature, deeper while grown */}
              <motion.div
                className="absolute inset-0"
                initial={false}
                animate={{ opacity: isGrown ? 1 : 0.45 }}
                transition={reducedMotion ? { duration: 0 } : { duration: 0.6, ease: EASE_OUT }}
                style={{ background: `color-mix(in srgb, ${meta.accent2} 24%, transparent)` }}
              />
              {/* legibility for the label, only where the text sits */}
              <div
                className="absolute inset-x-0 bottom-0 h-[58%]"
                style={{
                  background:
                    "linear-gradient(to top, color-mix(in srgb, var(--hs-charcoal) 66%, transparent), color-mix(in srgb, var(--hs-charcoal) 22%, transparent) 55%, transparent)",
                }}
              />
            </div>

            {/* slot label for a hero video that is not shot yet; kept clear of the next panel's feather */}
            {!MODE_MEDIA[m].src && (
              <span
                className="absolute top-4 text-[11px] font-medium tracking-wide text-hs-muted"
                style={{ right: isRow && index < MODES.length - 1 ? FEATHER + 16 : 16 }}
              >
                Video loop slot · {meta.short} hero
              </span>
            )}

            {/* the words: real text, never baked into the image */}
            <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-6 md:p-7" style={{ color: "var(--hs-cream)" }}>
              <ToggleIcon mode={m} selected={active} size={28} disc={active} />
              <div>
                <div className="hs-display text-[22px] font-semibold leading-tight md:text-2xl">{meta.label}</div>
                <p className="mt-1 max-w-[28ch] text-sm leading-snug opacity-80">{meta.tagline}</p>
              </div>
            </div>

            {/* keyboard focus */}
            <div
              className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-[var(--hs-dur-fast)] group-focus-visible:opacity-100"
              style={{ boxShadow: "inset 0 0 0 3px var(--hs-cream)" }}
            />
          </MotionLink>
        );
      })}
    </div>
  );
}

// ---- backdrop crossfade ---------------------------------------------------------------
export type ModeSwitchBackdropProps = {
  /** Defaults to the live mode. */
  mode?: Mode;
  /** Lay the current mode's video tint (--hs-tint-video) on top. */
  tint?: boolean;
  className?: string;
};

/**
 * Full-bleed backdrop behind the heroes. All three media layers stay mounted;
 * when the mode changes the incoming one fades in over the outgoing one
 * (600 ms, ease-out), so there is never a dip to the page colour in between.
 */
export function ModeSwitchBackdrop({ mode, tint = true, className }: ModeSwitchBackdropProps) {
  const ctx = useMode();
  const current = mode ?? ctx.mode;
  // Remember the outgoing mode so it stays opaque underneath while the new one fades in.
  const [track, setTrack] = useState({ last: current, prev: current });
  if (track.last !== current) setTrack({ last: current, prev: track.last });
  const prev = track.last !== current ? track.last : track.prev;
  return (
    <div className={`absolute inset-0 overflow-hidden ${className ?? ""}`} aria-hidden="true">
      {MODES.map((m) => {
        const z = m === current ? 3 : m === prev ? 2 : 1;
        return (
          <motion.div
            key={m}
            className="absolute inset-0"
            style={{ zIndex: z }}
            initial={false}
            animate={{ opacity: m === current || m === prev ? 1 : 0 }}
            transition={ctx.reducedMotion ? { duration: 0 } : { duration: 0.6, ease: EASE_OUT }}
          >
            <ModeMedia mode={m} sizes="100vw" label={false} />
          </motion.div>
        );
      })}
      {tint && <div className="absolute inset-0 z-[4]" style={{ background: "var(--hs-tint-video)" }} />}
    </div>
  );
}

// ---- gallery demo ------------------------------------------------------------------------
const OPTIONS = MODES.map((m) => ({ value: m, label: MODE_META[m].short }));

export function RootTriptychDemo() {
  const { mode, setMode } = useMode();
  const isRow = useSyncExternalStore(subscribeRow, getRow, () => true);
  return (
    <div className="flex w-full flex-col gap-4">
      <RootTriptych demo height={isRow ? 320 : undefined} className="rounded-[20px]" />
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative h-[112px] min-w-[240px] flex-1 overflow-hidden rounded-[16px]">
          <ModeSwitchBackdrop />
          <span
            className="absolute bottom-3 left-4 z-10 text-[11px] font-medium tracking-wide"
            style={{ color: "var(--hs-cream)", textShadow: "0 1px 2px rgba(27,26,23,0.45)" }}
          >
            Backdrop behind the hero while the mode switches
          </span>
        </div>
        <Segmented options={OPTIONS} value={mode} onChange={setMode} label="Switch mode" />
      </div>
    </div>
  );
}

export default RootTriptychDemo;
