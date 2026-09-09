"use client";

import type { Route } from "next";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { motion } from "motion/react";
import { href } from "@/lib/href";
import { MODES, MODE_META, modeFromPath, type Mode } from "@/lib/mode";
import { motionTokens } from "@/lib/motion";
import { useMode } from "@/components/mode/ModeProvider";
import { LoopVideo } from "@/components/media/LoopVideo";
import { ToggleIcon } from "@/components/visuals/brand/ToggleIcons";
import { Segmented } from "@/components/visuals/shared/Segmented";

/** Same curve as --hs-ease-out, as numbers for Motion. */
const EASE_OUT = [0.22, 1, 0.36, 1] as const;
const GROW_SPRING = { type: "spring", stiffness: 300, damping: 32 } as const;
const FEATHER = 48; // px of overlap where one panel's light fades into the next
/** The crossfade and the select transition: 300 ms, the same figure in both places. */
const CROSSFADE = 0.3;
/** Every desktop panel windows into the same 1 : 2.4 slice of its still, at any width. */
const PANEL_RATIO = 2.4;
/** Below this the triptych stacks and the media switches to its 9:16 source. */
const ROW_QUERY = "(min-width: 768px)";
/**
 * A machine with a real pointer that can hover — a laptop or a desktop. A phone
 * and a tablet answer no to this, which is what "on touch" means below.
 */
const HOVER_QUERY = "(hover: hover) and (pointer: fine)";
/** How tall each panel is when they are stacked, unless the page says otherwise. */
const STACKED_HEIGHT = "33vh";
/** The panel in the middle of the row. It is the one that is always alive. */
const MIDDLE_MODE: Mode = MODES[Math.floor(MODES.length / 2)]!;

// ---- media per mode -------------------------------------------------------------
export type ModeMediaSet = {
  /** 16:9 poster still: desktop panels and the full-bleed backdrop. */
  landscape: string;
  /** 9:16 poster still: stacked panels and the backdrop under 768 px. */
  portrait: string;
  /** object-position tuned per file, so the calm lower third sits under the cards. */
  objectPosition: { landscape: string; portrait: string };
  /**
   * The mode's hero loop, as folders made by scripts/video_prep.py. It is always a
   * video with a poster still, never a frame sequence. Two cuts of the same scene,
   * matching the two stills above: the wide one for the row layout and the tall one
   * for the stacked layout. Null until a mode's loop exists, in which case that
   * mode simply keeps its still.
   */
  loop: { landscape: string; portrait: string } | null;
};

/**
 * Where each mode's hero media comes from. One world per mode: the root triptych, the
 * mode landing hero and the OG image all point at these same files.
 */
export const MODE_MEDIA: Record<Mode, ModeMediaSet> = {
  stay: {
    landscape: "/assets/stay/hero/stay-hero-16x9-start.webp",
    portrait: "/assets/shared/chooser/chooser-stay-9x16-start.webp",
    objectPosition: { landscape: "34% 46%", portrait: "50% 46%" },
    loop: { landscape: "/media/stay/hero-loop", portrait: "/media/stay/hero-loop-9x16" },
  },
  buy: {
    landscape: "/assets/buy/hero/buy-hero-16x9-start.webp",
    portrait: "/assets/shared/chooser/chooser-buy-9x16-start.webp",
    objectPosition: { landscape: "38% 42%", portrait: "50% 44%" },
    loop: { landscape: "/media/buy/hero-loop", portrait: "/media/buy/hero-loop-9x16" },
  },
  jobs: {
    landscape: "/assets/jobs/hero/jobs-hero-16x9-start.webp",
    portrait: "/assets/shared/chooser/chooser-jobs-9x16-start.webp",
    objectPosition: { landscape: "58% 44%", portrait: "50% 48%" },
    loop: { landscape: "/media/jobs/hero-loop", portrait: "/media/jobs/hero-loop-9x16" },
  },
};

export type ModeMediaProps = {
  mode: Mode;
  /** Use the 9:16 source: stacked panels, and any backdrop under 768 px. */
  portrait?: boolean;
  priority?: boolean;
  sizes?: string;
  /**
   * May this one move? The house rule is that at most two videos on a page are
   * ever able to play, and three panels is three loops — so the chooser turns
   * this off for the panels it is holding still, and they show the loop's own
   * poster frame instead. Same picture, no video element at all: nothing is
   * downloaded and nothing is decoded for a panel nobody is looking at.
   */
  playing?: boolean;
};

/**
 * The mode's hero media, filling its parent (which must be positioned). All three modes
 * now have a hero loop, so this is the house LoopVideo with the loop's own poster still
 * underneath; a mode with no loop yet falls back to its approved still. If a file has
 * not been copied into public/ the panel shows the mode's own light, never a broken
 * image.
 *
 * Three panels on screen means three loops, and the house rule is at most two videos
 * playing at once — so the caller says which panels may move with `playing`, and a
 * panel that may not shows the loop's own poster frame instead of a video.
 */
export function ModeMedia({
  mode,
  portrait = false,
  priority,
  sizes = "100vw",
  playing = true,
}: ModeMediaProps) {
  const media = MODE_MEDIA[mode];
  const loopFolder = media.loop ? (portrait ? media.loop.portrait : media.loop.landscape) : null;
  const src = loopFolder ? `${loopFolder}/poster.webp` : portrait ? media.portrait : media.landscape;
  const objectPosition = portrait ? media.objectPosition.portrait : media.objectPosition.landscape;
  const [failed, setFailed] = useState<string | null>(null);

  if (failed === src) {
    // Nothing arrived — no picture, no video, no 3D. The panel still has to be a
    // door, so it becomes the mode's own light: its ground colour deepening into
    // its second accent. Every word and every link on top of it still works.
    const meta = MODE_META[mode];
    return (
      <div
        className="absolute inset-0"
        aria-hidden="true"
        style={{
          background: `linear-gradient(180deg, ${meta.ground} 0%, color-mix(in oklab, ${meta.ground} 82%, ${meta.accent2}) 100%)`,
        }}
      />
    );
  }

  // Held still: the loop's own poster frame, and no <video> element at all. It is
  // the identical picture the loop starts on, so a panel waking up does not blink.
  if (loopFolder && !playing) {
    // The poster is already sized and compressed by scripts/video_prep.py, and it
    // is the very file the <video> below would use, so the optimiser would only
    // add a second address for the same bytes.
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        srcSet={`${loopFolder}/poster-mobile.webp 640w, ${src} 1280w`}
        sizes={sizes}
        alt=""
        aria-hidden="true"
        decoding="async"
        draggable={false}
        onError={() => setFailed(src)}
        className="absolute inset-0 h-full w-full select-none object-cover"
      />
    );
  }

  if (media.loop) {
    // The loop goes through the house pipeline: AV1 with an H.264 fallback, the webp
    // poster underneath, paused while off screen, and no video at all under reduced
    // motion. A loop's framing is cut at export (video_prep.py), so it carries the same
    // crop the objectPosition above describes — which is why the tall layout takes the
    // 9:16 folder rather than squeezing the wide one.
    return (
      <LoopVideo
        base={portrait ? media.loop.portrait : media.loop.landscape}
        sizes={sizes}
        className="absolute inset-0 h-full w-full"
        style={{ aspectRatio: "auto" }}
      />
    );
  }

  return (
    <Image
      src={src}
      alt=""
      fill
      priority={priority}
      sizes={sizes}
      draggable={false}
      className="select-none"
      style={{ objectFit: "cover", objectPosition }}
      onError={() => setFailed(src)}
    />
  );
}

// ---- layout query ------------------------------------------------------------------
function subscribeRow(cb: () => void) {
  const mq = matchMedia(ROW_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const getRow = () => matchMedia(ROW_QUERY).matches;

function subscribeHover(cb: () => void) {
  const mq = matchMedia(HOVER_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const getHover = () => matchMedia(HOVER_QUERY).matches;

// ---- the triptych -------------------------------------------------------------------
export type RootTriptychProps = {
  /** In the gallery: swallow the navigation and only switch the mode. */
  demo?: boolean;
  /** Called after a panel is chosen (the mode has already been applied). */
  onSelect?: (mode: Mode) => void;
  /** Height of the row layout. Stacked (mobile) panels are 33vh each. */
  height?: number | string;
  /** How tall one panel is once they stack. The front door shortens them a little. */
  stackedHeight?: string;
  className?: string;
};

const MotionLink = motion.create(Link);

/**
 * The root '/' mode chooser: three tall panels, Stay / Buy / Jobs, each windowing into
 * a fixed 1 : 2.4 slice of its hero still so the composition is the same on every
 * screen. Hover or focus grows a panel from flex 1 to 1.35 on a spring while its mode
 * tint deepens; the seams are 48 px feathers so the change of light does the dividing.
 * Choosing a panel grows it to full bleed in 300 ms while the other two fade, and the
 * still carries its view-transition name into the page backdrop, so the same picture
 * simply stays. Arrow keys move between panels. Under 768 px the panels stack, each a
 * third of the viewport tall, and switch to the 9:16 source.
 * Reduced motion: no hover growth at all, and the choice is instant.
 *
 * **Which panels move.** Never more than two, which is the house budget for a whole
 * page. On a machine with a pointer, the middle panel is always alive and the panel
 * under the pointer — or under the keyboard focus — joins it; the third holds its
 * poster frame. On a touch screen, where there is no pointer to follow, only the
 * panel actually in view plays, and it hands over as you scroll.
 */
export function RootTriptych({
  demo,
  onSelect,
  height = "100dvh",
  stackedHeight = STACKED_HEIGHT,
  className,
}: RootTriptychProps) {
  const { mode, setMode, reducedMotion } = useMode();
  const router = useRouter();
  const pathname = usePathname();
  const routeMode = modeFromPath(pathname);
  const isRow = useSyncExternalStore(subscribeRow, getRow, () => true);
  const canHover = useSyncExternalStore(subscribeHover, getHover, () => true);
  const [hot, setHot] = useState<Mode | null>(null);
  const [focused, setFocused] = useState<Mode | null>(null);
  const [chosen, setChosen] = useState<Mode | null>(null);
  const [inView, setInView] = useState<Mode | null>(null);
  const refs = useRef<Partial<Record<Mode, HTMLAnchorElement | null>>>({});
  // Set while a view transition is waiting for the next page to be drawn.
  const finishTransition = useRef<(() => void) | null>(null);

  // Reduced motion changes no sizes: the tint may deepen, the panel must not move.
  const grown = isRow && !reducedMotion ? (hot ?? focused) : null;
  // Hover is a spring; the choice is a 300 ms ease-out; reduced motion is instant.
  const panelTransition = reducedMotion
    ? { duration: 0 }
    : chosen !== null
      ? { duration: CROSSFADE, ease: EASE_OUT }
      : GROW_SPRING;

  /**
   * The two-video rule, decided in one place. Stacked: the panel in view, and
   * nothing else. In a row with a pointer: the middle panel plus whichever panel
   * the pointer or the keyboard is on. In a row without one (a tablet held wide):
   * the middle panel alone, because there is nothing to follow.
   */
  const playing = useMemo(() => {
    const set = new Set<Mode>();
    // Under reduced motion no panel renders a video at all; the poster is the hero.
    if (reducedMotion) return set;
    if (!isRow) {
      if (inView) set.add(inView);
      return set;
    }
    set.add(MIDDLE_MODE);
    if (canHover) {
      const active = hot ?? focused;
      if (active) set.add(active);
    }
    return set;
  }, [reducedMotion, isRow, inView, canHover, hot, focused]);

  // Stacked: watch which panel is most on screen, so exactly one of them plays.
  // In a row there is nothing to watch — the rule there follows the pointer — so
  // no observer is made at all, and the last value is simply ignored.
  useEffect(() => {
    if (isRow) return;
    const seen = new Map<Mode, number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const m = (entry.target as HTMLElement).dataset.hsMode as Mode | undefined;
          if (m) seen.set(m, entry.intersectionRatio);
        }
        let best: Mode | null = null;
        let bestRatio = 0;
        for (const m of MODES) {
          const ratio = seen.get(m) ?? 0;
          if (ratio > bestRatio) {
            bestRatio = ratio;
            best = m;
          }
        }
        setInView(best);
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] },
    );
    for (const m of MODES) {
      const el = refs.current[m];
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [isRow]);

  // In the gallery nothing navigates away, so the panel comes back on its own.
  useEffect(() => {
    if (!demo || !chosen) return;
    // Twice the slow step: long enough to watch the panel take the frame, short
    // enough that the gallery is usable. Read from the tokens, never typed in.
    const wait = Math.round(motionTokens().slow * 2 * 1000);
    const t = setTimeout(() => setChosen(null), wait);
    return () => clearTimeout(t);
  }, [demo, chosen]);

  // The other half of the view transition: the browser holds the old screen
  // until we say the new page is drawn, and the address changing is how we know.
  useEffect(() => {
    finishTransition.current?.();
    finishTransition.current = null;
  }, [pathname]);
  useEffect(() => () => finishTransition.current?.(), []);

  /**
   * Walk into a mode.
   *
   * Where the browser supports it, the two screens are joined by a real view
   * transition: the panel's picture keeps its name across into the mode page's
   * backdrop, so the same photograph simply stays while everything else changes.
   * Where it does not — and whenever somebody has asked for less movement — the
   * link behaves like any other link and the page simply opens.
   */
  const walkInto = (target: Route) => {
    const start = (document as Document & {
      startViewTransition?: (callback: () => Promise<void> | void) => unknown;
    }).startViewTransition;
    if (!start || reducedMotion) {
      router.push(target);
      return;
    }
    start.call(document, () =>
      new Promise<void>((resolve) => {
        finishTransition.current = resolve;
        router.push(target);
        // A safety net: if the next page never arrives, let go of the screen
        // rather than leaving the visitor looking at a frozen picture.
        const limit = Math.round(motionTokens().slow * 8 * 1000);
        setTimeout(() => {
          finishTransition.current?.();
          finishTransition.current = null;
        }, limit);
      }),
    );
  };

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
        const isChosen = chosen === m;
        const leaving = chosen !== null && !isChosen;
        const feather = index > 0;
        const feathered = feather && !isChosen;
        const maskDir = isRow ? "to right" : "to bottom";
        return (
          <MotionLink
            key={m}
            prefetch={false}
            // Every internal address on the site is built by one helper, so a
            // language prefix later is one file's change. /stay, /buy and /jobs
            // are real pages now, so the typed-link check sees them.
            href={href(`/${m}`)}
            ref={(el: HTMLAnchorElement | null) => {
              refs.current[m] = el;
            }}
            aria-label={`${meta.label}. ${meta.tagline}`}
            aria-current={routeMode === m ? "page" : undefined}
            data-hs-mode={m}
            className="group relative block min-w-0 basis-0 outline-none"
            style={{
              zIndex: isChosen ? MODES.length + 1 : index + 1,
              minHeight: isRow ? undefined : stackedHeight,
              pointerEvents: leaving ? "none" : undefined,
            }}
            initial={false}
            animate={{ flexGrow: leaving ? 0 : isChosen ? 1 : isGrown ? 1.35 : 1, opacity: leaving ? 0 : 1 }}
            transition={panelTransition}
            onHoverStart={() => setHot(m)}
            onHoverEnd={() => setHot((h) => (h === m ? null : h))}
            onFocus={() => setFocused(m)}
            onBlur={() => setFocused((f) => (f === m ? null : f))}
            onClick={(e: React.MouseEvent) => {
              // A plain click with a modifier key is the visitor asking for a new
              // tab or window. Leave it entirely alone.
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              setMode(m);
              if (!reducedMotion) setChosen(m);
              onSelect?.(m);
              // In the gallery nothing navigates: the panels are a demonstration.
              if (!demo) walkInto(href(`/${m}`));
            }}
          >
            {/* media, reaching 48 px into the previous panel and feathered so the seam is only light */}
            <div
              className="absolute overflow-hidden"
              aria-hidden="true"
              style={{
                inset: isRow ? `0 0 0 ${feather ? -FEATHER : 0}px` : `${feather ? -FEATHER : 0}px 0 0 0`,
                // the seam feather goes once the panel is on its way to full bleed
                maskImage: feathered ? `linear-gradient(${maskDir}, transparent, #000 ${FEATHER}px)` : undefined,
                WebkitMaskImage: feathered ? `linear-gradient(${maskDir}, transparent, #000 ${FEATHER}px)` : undefined,
                // the panel is the query container for its own 1 : 2.4 crop below
                containerType: isRow ? "size" : undefined,
                // the still keeps its name into the mode page, so the backdrop is visibly the same picture
                viewTransitionName: demo ? undefined : `hs-mode-${m}`,
              }}
            >
              {/* a fixed 1 : 2.4 window on the still: the panel widens, the composition does not move */}
              <div
                className="absolute left-1/2 top-1/2"
                style={{
                  width: isRow ? `max(100cqw, calc(100cqh / ${PANEL_RATIO}))` : "100%",
                  height: isRow ? `max(100cqh, calc(100cqw * ${PANEL_RATIO}))` : "100%",
                  transform: "translate(-50%, -50%)",
                }}
              >
                <ModeMedia
                  mode={m}
                  portrait={!isRow}
                  priority={index === 0}
                  playing={playing.has(m)}
                  sizes="(min-width: 768px) 45vw, 100vw"
                />
              </div>
              {/* the mode's colour temperature, deeper while grown */}
              <motion.div
                className="absolute inset-0"
                initial={false}
                animate={{ opacity: isGrown ? 1 : 0.45 }}
                transition={reducedMotion ? { duration: 0 } : { duration: CROSSFADE, ease: EASE_OUT }}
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
  /**
   * Carry the same view-transition name as the triptych panel. Off in the gallery,
   * where the panels and the backdrop share one page and the names would collide.
   */
  viewTransition?: boolean;
  className?: string;
};

/**
 * Full-bleed backdrop behind the heroes. Only two media layers ever exist: the mode
 * showing now and the one it replaced, so a page never downloads a hero nobody sees.
 * On a mode change the incoming layer fades in over the outgoing one (300 ms, ease-out),
 * so there is never a dip to the page colour in between. Under 768 px it shows the 9:16
 * source instead of the 16:9 one.
 */
export function ModeSwitchBackdrop({ mode, tint = true, viewTransition = true, className }: ModeSwitchBackdropProps) {
  const ctx = useMode();
  const current = mode ?? ctx.mode;
  const isRow = useSyncExternalStore(subscribeRow, getRow, () => true);
  // Remember the outgoing mode so it stays opaque underneath while the new one fades in.
  // The counter keeps the incoming layer a fresh element, even when a mode comes back.
  const [track, setTrack] = useState({ current, prev: current, n: 0 });
  const changing = track.current !== current;
  if (changing) setTrack({ current, prev: track.current, n: track.n + 1 });
  const prev = changing ? track.current : track.prev;
  const n = changing ? track.n + 1 : track.n;

  const layers = n === 0 ? [{ mode: current, key: `${current}-0`, incoming: false }] : [
    { mode: prev, key: `${prev}-${n - 1}`, incoming: false },
    { mode: current, key: `${current}-${n}`, incoming: true },
  ];

  return (
    <div className={`absolute inset-0 overflow-hidden ${className ?? ""}`} aria-hidden="true">
      {layers.map((layer) => (
        <motion.div
          key={layer.key}
          className="absolute inset-0"
          style={{
            zIndex: layer.incoming ? 3 : 2,
            viewTransitionName: viewTransition && layer.mode === current ? `hs-mode-${layer.mode}` : undefined,
          }}
          initial={{ opacity: layer.incoming ? 0 : 1 }}
          animate={{ opacity: 1 }}
          transition={ctx.reducedMotion ? { duration: 0 } : { duration: CROSSFADE, ease: EASE_OUT }}
        >
          <ModeMedia mode={layer.mode} portrait={!isRow} sizes="100vw" />
        </motion.div>
      ))}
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
          <ModeSwitchBackdrop viewTransition={false} />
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
