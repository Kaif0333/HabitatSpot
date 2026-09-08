"use client";

/**
 * The motion specimen sheet.
 *
 * Plain English: every movement the site is allowed to make, shown twice - once
 * as it normally plays, and once in the calmer version people get when they
 * have asked their device to reduce motion. Nothing on this page writes its own
 * speed; every stage below is driven by `useSceneMotion`, which reads the
 * design tokens out of the stylesheet.
 *
 * It is a workbench, not a page of the site: it is only served while the site
 * is running on a developer's machine, and it is never indexed.
 */

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useMode } from "@/components/mode/ModeProvider";
import { useMotionTokens, useSceneMotion, useStaggerChild } from "@/hooks/useSceneMotion";
import {
  MOTION_VARIANTS,
  MOTION_VARIANT_NAMES,
  type MotionVariantName,
  type SceneMotion,
} from "@/lib/motion";
import { activeScrollTriggerCount, gsapTargets, gsap, isGsapRegistered, useSceneGSAP } from "@/lib/gsap";

/* ---------------------------------------------------------------------------
   Small pieces of furniture
   ------------------------------------------------------------------------ */

/**
 * True once the page is running in the browser.
 *
 * The speeds below are read out of the live stylesheet, which does not exist on
 * the server - so the numbers are printed only once there is a browser to read
 * them from. Without this the server would print one number and the browser
 * another, and the page would be rebuilt from scratch on arrival.
 */
const noSubscription = () => () => {};
function useHydrated(): boolean {
  return useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
}

function Pill({ children, tone = "quiet" }: { children: React.ReactNode; tone?: "quiet" | "loud" }) {
  return (
    <span
      className={
        tone === "loud"
          ? "inline-flex items-center rounded-hs-pill bg-hs-accent px-2.5 py-1 font-mono text-[11px] tracking-tight text-hs-on-accent"
          : "inline-flex items-center rounded-hs-pill border border-hs-line bg-hs-surface px-2.5 py-1 font-mono text-[11px] tracking-tight text-hs-ink-2"
      }
    >
      {children}
    </span>
  );
}

function ActionButton({
  children,
  onClick,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="hs-tap inline-flex items-center justify-center rounded-hs-control border border-hs-line bg-hs-surface px-3 text-[13px] font-medium text-hs-ink-2 outline-none transition-[transform,box-shadow,filter] hs-dur-fast ease-hs-out hover:-translate-y-px hover:shadow-hs-lift hover:brightness-[1.02] focus-visible:hs-focus-ring motion-reduce:hover:translate-y-0"
      {...rest}
    >
      {children}
    </button>
  );
}

/** A framed stage. Everything a specimen does happens inside one of these. */
function Stage({
  title,
  note,
  children,
}: {
  title: string;
  note: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-hs-ink-2">{title}</span>
      <div className="relative grid h-40 place-items-center overflow-hidden rounded-hs-photo border border-hs-line bg-hs-ground-2 p-4">
        {children}
      </div>
      <p className="text-[12px] leading-5 text-hs-muted">{note}</p>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   One stage per named movement
   ------------------------------------------------------------------------ */

type StageProps = { still: boolean; run: number };

function FadeUpStage({ still }: StageProps) {
  const scene = useSceneMotion("fadeUp", { still });
  return (
    <motion.div {...scene.props} className="max-w-[22ch] text-center">
      <p className="hs-display text-[20px] leading-tight font-semibold text-hs-ink">A room of your own.</p>
      <p className="mt-1 text-[13px] leading-5 text-hs-muted">Direct from the owner, with no brokerage.</p>
    </motion.div>
  );
}

const STAGGER_ITEMS = ["Room", "Flat", "PG", "House"];

function StaggerStage({ still }: StageProps) {
  const container = useSceneMotion("stagger", { still });
  const child = useStaggerChild("fadeUp", { still });
  return (
    <motion.ul {...container.props} className="flex flex-wrap items-center justify-center gap-2">
      {STAGGER_ITEMS.map((label) => (
        <motion.li
          key={label}
          {...child}
          className="rounded-hs-pill border border-hs-line bg-hs-surface px-3 py-1.5 text-[13px] text-hs-ink-2"
        >
          {label}
        </motion.li>
      ))}
    </motion.ul>
  );
}

function SheetInStage({ still, run }: StageProps) {
  const scene = useSceneMotion("sheetIn", { still });
  // The stage's own control and the row's "play again" control both feed the
  // same counter, so one press moves both columns in step.
  const [nudges, setNudges] = useState(0);
  const open = (run + nudges) % 2 === 0;
  const setOpen = () => setNudges((v) => v + 1);
  return (
    <div className="relative h-full w-full overflow-hidden rounded-hs-photo">
      <div className="absolute inset-x-0 top-0 flex justify-center p-2">
        <ActionButton onClick={setOpen} aria-pressed={open}>
          {open ? "Close the sheet" : "Open the sheet"}
        </ActionButton>
      </div>
      <AnimatePresence>
        {open ? (
          <motion.div
            key="sheet"
            {...scene.props}
            className="absolute inset-x-0 bottom-0 rounded-t-hs-sheet border border-b-0 border-hs-line bg-hs-surface px-4 pt-3 pb-4 shadow-hs-float"
          >
            <span className="mx-auto mb-3 block h-1 w-10 rounded-hs-bar bg-hs-line" aria-hidden="true" />
            <p className="text-[13px] font-semibold text-hs-ink">Filters</p>
            <p className="text-[12px] leading-5 text-hs-muted">Price, dates, and direct owners only.</p>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

const THUMB_SIDES = ["Stay", "Buy", "Jobs"];

function ThumbSlideStage({ still, run }: StageProps) {
  const scene = useSceneMotion("thumbSlide", { still });
  // The row's control and a direct press feed the same counter, so the thumb
  // moves either way and both columns stay in step.
  const [nudges, setNudges] = useState(0);
  const index = (run + nudges) % THUMB_SIDES.length;
  const setIndex = (next: number) =>
    setNudges((v) => v + ((next - index + THUMB_SIDES.length) % THUMB_SIDES.length));
  return (
    <LayoutGroup id={`thumb-${still ? "still" : "normal"}`}>
      <div className="flex gap-1 rounded-hs-pill border border-hs-line bg-hs-surface p-1">
        {THUMB_SIDES.map((label, i) => (
          <button
            key={label}
            type="button"
            onClick={() => setIndex(i)}
            aria-pressed={i === index}
            className="hs-tap relative rounded-hs-pill px-4 text-[13px] font-medium outline-none focus-visible:hs-focus-ring"
          >
            {i === index ? (
              <motion.span
                layoutId="thumb"
                {...scene.props}
                className="absolute inset-0 rounded-hs-pill bg-hs-accent"
              />
            ) : null}
            <span className={i === index ? "relative text-hs-on-accent" : "relative text-hs-ink-2"}>
              {label}
            </span>
          </button>
        ))}
      </div>
    </LayoutGroup>
  );
}

function CardHoverStage({ still }: StageProps) {
  const scene = useSceneMotion("cardHover", { still });
  return (
    <motion.article
      {...scene.props}
      tabIndex={0}
      className="w-52 cursor-default rounded-hs-card border border-hs-line bg-hs-surface p-3 shadow-hs-rest outline-none transition-shadow hs-dur-fast ease-hs-out hover:shadow-hs-lift focus-visible:hs-focus-ring"
    >
      <span className="block h-16 w-full rounded-hs-photo bg-hs-ground-2" aria-hidden="true" />
      <p className="mt-2 text-[13px] font-semibold text-hs-ink">Two-room flat, Indiranagar</p>
      <p className="text-[12px] text-hs-muted">Hover or focus this card.</p>
    </motion.article>
  );
}

function ChipSelectStage({ still, run }: StageProps) {
  const scene = useSceneMotion("chipSelect", { still });
  const [nudges, setNudges] = useState(0);
  const on = (run + nudges) % 2 === 0;
  return (
    <button
      type="button"
      onClick={() => setNudges((v) => v + 1)}
      aria-pressed={on}
      className="hs-tap relative inline-flex items-center rounded-hs-pill border border-hs-line px-4 text-[13px] font-medium outline-none focus-visible:hs-focus-ring"
    >
      <AnimatePresence initial={false}>
        {on ? (
          <motion.span
            key="fill"
            {...scene.props}
            className="absolute inset-0 rounded-hs-pill bg-hs-accent-soft"
          />
        ) : null}
      </AnimatePresence>
      <span className={on ? "relative text-hs-accent-ink" : "relative text-hs-ink-2"}>
        Direct owners only
      </span>
    </button>
  );
}

function SkeletonToContentStage({ still }: StageProps) {
  const scene = useSceneMotion("skeletonToContent", { still });
  const [ready, setReady] = useState(false);
  // The bars hold for two slow steps, then the real card cross-fades in. The
  // wait is worked out from the token, so no page ever types a delay.
  const tokens = useMotionTokens();
  useEffect(() => {
    const wait = window.setTimeout(() => setReady(true), tokens.slow * 1000 * 2);
    return () => window.clearTimeout(wait);
  }, [tokens.slow]);

  return (
    <div className="grid w-52 [grid-template-areas:'stack']">
      <motion.div
        {...scene.props}
        initial="shown"
        animate={ready ? "hidden" : "shown"}
        aria-hidden={ready}
        className="[grid-area:stack] rounded-hs-card border border-hs-line bg-hs-surface p-3"
      >
        <span className="block h-16 w-full rounded-hs-photo bg-hs-skeleton" />
        <span className="mt-2 block h-3 w-4/5 rounded-hs-bar bg-hs-skeleton" />
        <span className="mt-1.5 block h-3 w-2/5 rounded-hs-bar bg-hs-skeleton" />
      </motion.div>
      <motion.div
        {...scene.props}
        animate={ready ? "shown" : "hidden"}
        aria-hidden={!ready}
        className="[grid-area:stack] rounded-hs-card border border-hs-line bg-hs-surface p-3"
      >
        <span className="block h-16 w-full rounded-hs-photo bg-hs-accent-soft" aria-hidden="true" />
        <p className="mt-2 text-[13px] font-semibold text-hs-ink">Studio near the lake</p>
        <p className="text-[12px] text-hs-muted">All-in, first month</p>
      </motion.div>
    </div>
  );
}

const STAGES: Record<MotionVariantName, (props: StageProps) => React.JSX.Element> = {
  fadeUp: FadeUpStage,
  stagger: StaggerStage,
  sheetIn: SheetInStage,
  thumbSlide: ThumbSlideStage,
  cardHover: CardHoverStage,
  chipSelect: ChipSelectStage,
  skeletonToContent: SkeletonToContentStage,
};

/* ---------------------------------------------------------------------------
   One row per named movement: the words, then both versions side by side
   ------------------------------------------------------------------------ */

function describeTiming(scene: SceneMotion): string {
  const transition = scene.props.transition as { duration?: number; type?: string; staggerChildren?: number };
  if (typeof transition.staggerChildren === "number") {
    return `${Math.round(transition.staggerChildren * 1000)}ms between children`;
  }
  if (transition.type === "spring") return "spring";
  if (typeof transition.duration === "number") return `${Math.round(transition.duration * 1000)}ms`;
  return "no movement";
}

/**
 * How each specimen is replayed. Entrances start again by being built afresh;
 * the ones that live on a state change are simply changed, because rebuilding
 * them would show nothing.
 */
const REPLAY: Record<MotionVariantName, { label: string | null; remount: boolean }> = {
  fadeUp: { label: "Play it again", remount: true },
  stagger: { label: "Play it again", remount: true },
  sheetIn: { label: "Open and close it", remount: false },
  thumbSlide: { label: "Move the thumb", remount: false },
  cardHover: { label: null, remount: false },
  chipSelect: { label: "Turn it on and off", remount: false },
  skeletonToContent: { label: "Load it again", remount: true },
};

function VariantRow({ name, allRun }: { name: MotionVariantName; allRun: number }) {
  const spec = MOTION_VARIANTS[name];
  const replay = REPLAY[name];
  const hydrated = useHydrated();
  const [run, setRun] = useState(0);
  const normal = useSceneMotion(name, { still: false });
  const still = useSceneMotion(name, { still: true });
  const StageBody = STAGES[name];
  const total = run + allRun;
  const runKey = replay.remount ? `-${total}` : "";

  return (
    <section
      aria-labelledby={`variant-${name}`}
      className="grid gap-6 border-t border-hs-line py-8 lg:grid-cols-[19rem_1fr] lg:gap-10"
    >
      <header className="min-w-0">
        <div className="flex items-baseline gap-3">
          <h3 id={`variant-${name}`} className="hs-display text-[22px] font-semibold text-hs-ink">
            {spec.label}
          </h3>
          <code className="font-mono text-[12px] text-hs-muted">{name}</code>
        </div>
        {/* The two stages below carry the "what it does" wording, so the column
            beside them says where it is used and what it is built from. */}
        <p className="mt-2 text-[13px] leading-6 text-hs-ink-2">{spec.usedWhere}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {spec.tokens.map((token) => (
            <Pill key={token}>{token}</Pill>
          ))}
          <Pill tone="loud">{hydrated ? describeTiming(normal) : "reading the stylesheet"}</Pill>
        </div>
        <div className="mt-4">
          {replay.label ? (
            <ActionButton onClick={() => setRun((v) => v + 1)}>{replay.label}</ActionButton>
          ) : (
            <p className="text-[13px] text-hs-muted">
              Hover or focus the card in either column - this one answers the pointer, so there is
              nothing to replay.
            </p>
          )}
        </div>
      </header>

      <div className="grid gap-5 sm:grid-cols-2">
        <Stage title="Normal" note={spec.technique}>
          <StageBody key={`normal${runKey}`} still={false} run={total} />
        </Stage>
        <Stage title="Designed still" note={spec.stillNote}>
          <StageBody key={`still${runKey}`} still run={total} />
        </Stage>
      </div>

      <p className="sr-only">Reduced-motion timing: {hydrated ? describeTiming(still) : "not read yet"}.</p>
    </section>
  );
}

/* ---------------------------------------------------------------------------
   The scroll scene: proves GSAP cleans itself up
   ------------------------------------------------------------------------ */

function ScrollScene() {
  const scope = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useSceneGSAP(
    ({ still }) => {
      const [bar] = gsapTargets(barRef.current);
      if (!bar) return;
      if (still) {
        // The designed still version: the measure is simply already full, so
        // the reader is told the same thing without anything moving.
        gsap.set(bar, { scaleX: 1 });
        return;
      }
      gsap.fromTo(
        bar,
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: "none",
          scrollTrigger: { trigger: scope.current, start: "top 85%", end: "bottom 45%", scrub: true },
        },
      );
    },
    { scope },
  );

  return (
    <div ref={scope} className="rounded-hs-card border border-hs-line bg-hs-surface p-5">
      <p className="text-[13px] font-semibold text-hs-ink">Scroll-driven measure</p>
      <p className="mt-1 text-[13px] leading-6 text-hs-muted">
        Scroll this section past the middle of the window. The bar is tied to the scroll position, not
        to a timer.
      </p>
      <div className="mt-4 h-2 w-full overflow-hidden rounded-hs-bar bg-hs-ground-2">
        <div ref={barRef} className="h-full w-full origin-left rounded-hs-bar bg-hs-accent" />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   The page
   ------------------------------------------------------------------------ */

export default function MotionSpecimens() {
  const { reducedMotion } = useMode();
  const tokens = useMotionTokens();
  const hydrated = useHydrated();
  const [allRun, setAllRun] = useState(0);
  const [sceneMounted, setSceneMounted] = useState(true);
  const [triggerCount, setTriggerCount] = useState(0);
  const [guardMessage, setGuardMessage] = useState<string | null>(null);
  const guardRef = useRef<HTMLDivElement>(null);
  const guardScene = useSceneMotion("cardHover");

  // Watch the number of live scroll triggers every frame, so the count below is
  // always the truth rather than a number we remembered earlier.
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      setTriggerCount(activeScrollTriggerCount());
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const tryDoubleClaim = useCallback(() => {
    const element = guardRef.current;
    if (!element) return;
    try {
      gsapTargets(element);
      setGuardMessage("The guard did not fire, which means something is wrong with it.");
    } catch (error) {
      setGuardMessage(error instanceof Error ? error.message : String(error));
    }
  }, []);

  // The tokens only exist where there is a stylesheet, so the numbers appear
  // as soon as the page is running in the browser and not a moment before.
  const ms = (seconds: number) => (hydrated ? `${Math.round(seconds * 1000)}ms` : "reading");
  const plain = (value: number) => (hydrated ? String(value) : "reading");

  return (
    <main className="mx-auto w-full max-w-hs-content px-hs-gutter py-10">
      <header className="max-w-[62ch]">
        <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-hs-muted">Workbench</p>
        <h1 className="hs-display mt-2 text-[40px] leading-[1.05] font-semibold text-hs-ink">
          The motion module
        </h1>
        <p className="mt-3 text-[15px] leading-7 text-hs-ink-2">
          Seven movements, and no others. Each one is built from the design tokens in the stylesheet, so
          nothing on the site types a speed of its own. Each one also has a designed still version - not a
          switched-off version - for anyone whose device asks for less motion.
        </p>
      </header>

      {/* The live status strip. Everything here is read at this moment. */}
      <section
        aria-label="Live settings"
        className="mt-8 grid gap-4 rounded-hs-card border border-hs-line bg-hs-surface p-5 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div>
          <p className="text-[12px] uppercase tracking-[0.08em] text-hs-muted">Device setting</p>
          <p className="mt-1 text-[15px] font-semibold text-hs-ink">
            {reducedMotion ? "Reduce motion is on" : "Reduce motion is off"}
          </p>
          <p className="mt-1 text-[12px] leading-5 text-hs-muted">
            Change it in your system settings and this page follows at once, with no reload.
          </p>
        </div>
        <div>
          <p className="text-[12px] uppercase tracking-[0.08em] text-hs-muted">Speeds, from the stylesheet</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Pill>fast {ms(tokens.fast)}</Pill>
            <Pill>base {ms(tokens.base)}</Pill>
            <Pill>slow {ms(tokens.slow)}</Pill>
            <Pill>mode {ms(tokens.mode)}</Pill>
          </div>
        </div>
        <div>
          <p className="text-[12px] uppercase tracking-[0.08em] text-hs-muted">Spring and stagger</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Pill>stiffness {plain(tokens.spring.stiffness)}</Pill>
            <Pill>damping {plain(tokens.spring.damping)}</Pill>
            <Pill>stagger {ms(tokens.stagger)}</Pill>
          </div>
        </div>
        <div>
          <p className="text-[12px] uppercase tracking-[0.08em] text-hs-muted">Scroll engine</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Pill>{isGsapRegistered() ? "registered once" : "not registered"}</Pill>
            <Pill tone={triggerCount > 0 ? "loud" : "quiet"}>{triggerCount} live {triggerCount === 1 ? "trigger" : "triggers"}</Pill>
          </div>
        </div>
      </section>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <ActionButton onClick={() => setAllRun((v) => v + 1)}>Replay every movement</ActionButton>
        <p className="text-[13px] text-hs-muted">
          Both columns replay together, so the two versions can be compared beat for beat.
        </p>
      </div>

      <div className="mt-6">
        {MOTION_VARIANT_NAMES.map((name) => (
          <VariantRow key={name} name={name} allRun={allRun} />
        ))}
      </div>

      {/* Cleanup proof. */}
      <section aria-labelledby="cleanup" className="mt-4 border-t border-hs-line pt-8">
        <h2 id="cleanup" className="hs-display text-[26px] font-semibold text-hs-ink">
          Leaving the page in the middle of an animation
        </h2>
        <p className="mt-2 max-w-[62ch] text-[14px] leading-7 text-hs-ink-2">
          Scroll animations are the usual cause of &ldquo;it broke after I clicked through&rdquo;. Every one of
          ours is built inside a hook that tears the animation down when its section leaves the page. Remove
          the section below while the bar is halfway across and watch the live trigger count fall back to
          zero.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <ActionButton onClick={() => setSceneMounted((v) => !v)}>
            {sceneMounted ? "Remove the scroll section" : "Put the scroll section back"}
          </ActionButton>
          <Pill tone={triggerCount > 0 ? "loud" : "quiet"}>{triggerCount} live {triggerCount === 1 ? "trigger" : "triggers"}</Pill>
        </div>
        <div className="mt-4">{sceneMounted ? <ScrollScene /> : null}</div>
      </section>

      {/* One tool per element. */}
      <section aria-labelledby="one-tool" className="mt-10 border-t border-hs-line pt-8 pb-16">
        <h2 id="one-tool" className="hs-display text-[26px] font-semibold text-hs-ink">
          Never two animation tools on one element
        </h2>
        <p className="mt-2 max-w-[62ch] text-[14px] leading-7 text-hs-ink-2">
          Two animation engines moving the same element fight over it, and the result stutters on a cheap
          phone. Every element the motion module touches is stamped with the tool that owns it, and the
          scroll helper refuses an element that is already claimed.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-[auto_1fr] sm:items-start">
          <motion.div
            ref={guardRef}
            {...guardScene.props}
            className="w-56 rounded-hs-card border border-hs-line bg-hs-surface p-3 shadow-hs-rest"
          >
            <p className="text-[13px] font-semibold text-hs-ink">Claimed element</p>
            <p className="mt-1 font-mono text-[11px] text-hs-muted">data-hs-anim=&quot;motion&quot;</p>
          </motion.div>
          <div>
            <ActionButton onClick={tryDoubleClaim}>Try to hand it to the scroll engine</ActionButton>
            {guardMessage ? (
              <p
                role="status"
                className="mt-3 max-w-[54ch] rounded-hs-control border border-hs-line bg-hs-danger-soft p-3 text-[13px] leading-6 text-hs-danger-ink"
              >
                {guardMessage}
              </p>
            ) : null}
          </div>
        </div>
      </section>
    </main>
  );
}
