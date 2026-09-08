"use client";

import { useEffect, useRef, useState } from "react";
import { motion, type Variants } from "motion/react";
import { useMode } from "@/components/mode/ModeProvider";
import { MODE_META, MODES } from "@/lib/mode";
import { Button } from "@/components/ui/button";
import {
  SPOT_FIGURE_SHARE,
  SpotMascot,
  type SpotExpression,
} from "@/components/visuals/spot/SpotMascot";
import {
  ClayDisc,
  ClayIcon,
  DimWindow,
  Doorway,
  Floor,
  FoldedBlanket,
  PropStage,
  TickTile,
  TippedStake,
} from "./SceneProps";

export type SpotSceneVariant =
  | "not-found"
  | "empty-results"
  | "empty-messages"
  | "empty-notifications"
  | "onboarding"
  | "chat-empty"
  | "success"
  | "offline";

export type SpotSceneProps = {
  variant: SpotSceneVariant;
  /** Headline; defaults to warm copy per variant. */
  title?: string;
  /** One-line supporting copy; defaults per variant. */
  body?: string;
  /** Optional primary action. */
  action?: { label: string; onClick?: () => void; href?: string };
  /** Mascot box in px. Left out, it is derived from the art box height. */
  size?: number;
  className?: string;
};

type SceneDef = { expression: SpotExpression; title: string; body: string };

const DEFAULTS: Record<SpotSceneVariant, SceneDef> = {
  "not-found": {
    expression: "oops",
    title: "That page has moved on",
    body: "The link may be old or mistyped. Head back and we will find you a better spot.",
  },
  "empty-results": {
    expression: "curious",
    title: "Nothing here yet",
    body: "Try a wider area or fewer filters. New places are added every day.",
  },
  "empty-messages": {
    expression: "thinking",
    title: "No conversations yet",
    body: "When you contact an owner or employer, the chat will appear here.",
  },
  "empty-notifications": {
    expression: "sleepy",
    title: "All quiet for now",
    body: "We will let you know when someone replies or a saved search finds something.",
  },
  onboarding: {
    expression: "happy",
    title: "Welcome to HabitatSpot",
    body: "One account for places to stay, property to buy, and jobs nearby. Pick where to start.",
  },
  "chat-empty": {
    expression: "happy",
    title: "Say the first thing",
    body: "Ask about the dates, the deposit or the commute. Your number stays hidden until you choose to share it.",
  },
  success: {
    expression: "happy",
    title: "Done, that is on its way",
    body: "The other person has been notified. You can follow up from your messages.",
  },
  offline: {
    expression: "sleepy",
    title: "You are offline",
    body: "Check your connection and try again. Anything you saved is still here.",
  },
};

/** Spot's drawing is 35% of the art box height; the canvas box is a little larger. */
const SPOT_OF_SCENE = 0.35;
/** Every clay cut-out in these scenes is 60% of the Spot size. */
const PROP_OF_SPOT = 0.6;
/** Art box height used until the real one is measured (the 4:5 desktop box). */
const BOX_H_FALLBACK = 290;

/** The three onboarding tiles, fixed left to right whatever mode the page is in. */
const ONBOARDING_TILES = [
  { mode: MODES[0], icon: "shared-icon-house", tint: MODE_META.stay.accent },
  { mode: MODES[1], icon: "shared-icon-pin", tint: MODE_META.buy.accent2 },
  { mode: MODES[2], icon: "shared-icon-briefcase", tint: MODE_META.jobs.accent2 },
] as const;

const container: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.06 } },
};
const rise: Variants = {
  hidden: { opacity: 0, y: 8 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] } },
};

/* Lit from the upper left, so tiles cast to the lower-right like every other prop. */
const tileShadow = "0 1px 2px rgba(27,26,23,0.06), 4px 6px 14px -8px rgba(27,26,23,0.25)";

function Art({
  variant,
  spot,
  reducedMotion,
}: {
  variant: SpotSceneVariant;
  spot: number;
  reducedMotion: boolean;
}) {
  const prop = Math.round(spot * PROP_OF_SPOT);
  const tile = Math.round(spot * 0.28);
  const hasFloor = variant === "empty-messages" || variant === "chat-empty";

  return (
    <>
      {variant === "not-found" && <TippedStake />}
      {variant === "empty-results" && <ClayDisc />}
      {variant === "empty-notifications" && <FoldedBlanket />}
      {variant === "success" && <TickTile />}
      {variant === "onboarding" && <Doorway />}
      {variant === "offline" && <DimWindow />}
      {hasFloor && <Floor />}

      {/* Spot stands in the middle of the art box; the wrapper does the
          positioning, because the mascot sets position on its own host node. */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <SpotMascot expression={DEFAULTS[variant].expression} size={spot} follow />
      </div>

      {(variant === "empty-messages" || variant === "chat-empty") && (
        <PropStage>
          <ClayIcon
            name="shared-icon-chat-bubble"
            size={prop}
            style={{ left: "1%", top: "3%" }}
          />
        </PropStage>
      )}
      {variant === "empty-notifications" && (
        <PropStage>
          {/* tipped over, resting on the folded blanket */}
          <ClayIcon
            name="shared-icon-bell"
            size={prop}
            style={{ right: "10%", bottom: "16%", transform: "rotate(-64deg)" }}
          />
        </PropStage>
      )}
      {variant === "onboarding" && (
        <div className="absolute inset-x-0 bottom-[4%] flex justify-center gap-2">
          {ONBOARDING_TILES.map((t, i) => (
            <motion.span
              key={t.mode}
              className="relative grid place-items-center rounded-[12px]"
              style={{
                width: tile,
                height: tile,
                // the three brand colours, fixed left to right, at 18% over the surface
                backgroundColor: `${t.tint}2e`,
                border: `1px solid ${t.tint}66`,
                boxShadow: tileShadow,
              }}
              animate={reducedMotion ? undefined : { y: [0, -3, 0] }}
              transition={
                reducedMotion
                  ? undefined
                  : { duration: 6, repeat: Infinity, ease: "easeInOut", delay: i * 0.7 }
              }
            >
              <ClayIcon name={t.icon} size={Math.round(tile * 0.66)} inFlow />
            </motion.span>
          ))}
        </div>
      )}
      {variant === "offline" && (
        // the whole scene sits under a soft wash of the page ground, as if the lights dropped
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(60% 55% at 50% 46%, var(--hs-ground) 0%, transparent 100%)",
            opacity: 0.22,
          }}
        />
      )}
    </>
  );
}

/**
 * SpotScene: the mascot plus a small clay prop and real text, for 404 / empty /
 * chat-empty / success / offline / welcome moments. Content, not chrome: no glass.
 * Everything reads hs tokens.
 */
export function SpotScene({ variant, title, body, action, size, className }: SpotSceneProps) {
  const { reducedMotion } = useMode();
  const boxRef = useRef<HTMLDivElement>(null);
  const [boxH, setBoxH] = useState(BOX_H_FALLBACK);
  const def = DEFAULTS[variant];
  const heading = title ?? def.title;
  const copy = body ?? def.body;

  // The art box is 4:5 on sm+ and a 3:2 band on mobile, so Spot is sized from
  // the box it is actually standing in, never a fixed pixel number.
  useEffect(() => {
    const el = boxRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => {
      const h = Math.round(entry.contentRect.height);
      if (h > 0) setBoxH(h);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const spot = size ?? Math.round((boxH * SPOT_OF_SCENE) / SPOT_FIGURE_SHARE);

  return (
    <motion.section
      role="status"
      aria-live="polite"
      variants={container}
      initial={reducedMotion ? false : "hidden"}
      animate="shown"
      className={`flex w-full max-w-[560px] flex-col items-center gap-5 text-center sm:flex-row sm:items-center sm:gap-8 sm:text-left ${className ?? ""}`}
    >
      <motion.div
        variants={rise}
        ref={boxRef}
        aria-hidden="true"
        className="relative aspect-[3/2] w-full shrink-0 sm:aspect-[4/5] sm:w-[232px]"
      >
        <Art variant={variant} spot={spot} reducedMotion={reducedMotion} />
      </motion.div>

      <div className="flex min-w-0 flex-col items-center gap-2 sm:items-start">
        <motion.h2
          variants={rise}
          className="hs-display text-[22px] font-semibold leading-[1.15] text-hs-ink sm:text-[24px]"
        >
          {heading}
        </motion.h2>
        <motion.p variants={rise} className="max-w-[34ch] text-[15px] leading-[1.5] text-hs-muted">
          {copy}
        </motion.p>
        {action && (
          <motion.div variants={rise} className="pt-2">
            <Button
              onClick={action.onClick}
              nativeButton={!action.href}
              render={action.href ? <a href={action.href} /> : undefined}
              className="h-11 rounded-full border-0 bg-hs-accent px-5 text-[15px] font-medium text-hs-on-accent shadow-none hover:-translate-y-px hover:bg-hs-accent hover:shadow-[0_6px_16px_-8px_rgba(27,26,23,0.35)] focus-visible:ring-2 focus-visible:ring-hs-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-hs-ground active:translate-y-px"
            >
              {action.label}
            </Button>
          </motion.div>
        )}
      </div>
    </motion.section>
  );
}

export default SpotScene;
