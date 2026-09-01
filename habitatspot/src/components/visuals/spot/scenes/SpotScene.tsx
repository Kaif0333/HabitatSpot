"use client";

import { motion, type Variants } from "motion/react";
import { useMode } from "@/components/mode/ModeProvider";
import { Button } from "@/components/ui/button";
import { SpotMascot, type SpotExpression } from "@/components/visuals/spot/SpotMascot";
import { ClayIcon, DimWindow, Doorway, Floor, IconRing, TickDisc, TippedStake } from "./SceneProps";

export type SpotSceneVariant =
  | "not-found"
  | "empty-results"
  | "empty-messages"
  | "empty-notifications"
  | "onboarding"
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
  /** Mascot box size in px (default 132). */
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
    expression: "thinking",
    title: "Nothing here yet",
    body: "Try a wider area or fewer filters. New places are added every day.",
  },
  "empty-messages": {
    expression: "idle",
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

const MODE_ICONS: Record<string, string[]> = {
  stay: ["stay-icon-bed", "stay-icon-wifi", "stay-icon-meal", "stay-icon-plant", "stay-icon-sun", "stay-icon-backpack"],
  buy: ["shared-icon-house", "shared-icon-pin", "shared-icon-key", "shared-icon-shield", "shared-icon-star", "shared-icon-chat-bubble"],
  jobs: ["shared-icon-briefcase", "shared-icon-star", "shared-icon-shield", "shared-icon-chat-bubble", "shared-icon-pin", "shared-icon-bell"],
};

const container: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.06 } },
};
const rise: Variants = {
  hidden: { opacity: 0, y: 8 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] } },
};

const tileShadow = "0 1px 2px rgba(27,26,23,0.06), 0 6px 14px -8px rgba(27,26,23,0.25)";

function Art({ variant, size, mode }: { variant: SpotSceneVariant; size: number; mode: string }) {
  const box = Math.round(size * 1.55);
  const hasFloor = variant === "empty-results" || variant === "empty-messages" || variant === "empty-notifications";

  return (
    <div className="relative shrink-0" style={{ width: box, height: box }} aria-hidden="true">
      {variant === "not-found" && <TippedStake />}
      {variant === "success" && <TickDisc />}
      {variant === "onboarding" && <Doorway />}
      {variant === "offline" && <DimWindow />}
      {hasFloor && <Floor />}
      {variant === "empty-results" && <IconRing names={MODE_ICONS[mode] ?? MODE_ICONS.stay} />}

      <SpotMascot
        expression={DEFAULTS[variant].expression}
        size={size}
        follow
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
      />

      {variant === "empty-messages" && (
        <>
          <ClayIcon name="shared-icon-chat-bubble" size={44} style={{ left: "6%", top: "14%" }} />
          <ClayIcon
            name="shared-icon-chat-bubble"
            size={32}
            style={{ right: "8%", top: "34%", transform: "scaleX(-1)" }}
          />
        </>
      )}
      {variant === "empty-notifications" && (
        <ClayIcon name="shared-icon-bell" size={46} style={{ right: "6%", top: "10%", transform: "rotate(12deg)" }} />
      )}
      {variant === "onboarding" && (
        <div className="absolute inset-x-0 bottom-0 flex justify-center gap-2">
          {["shared-icon-house", "shared-icon-pin", "shared-icon-briefcase"].map((n) => (
            <span
              key={n}
              className="relative grid h-9 w-9 place-items-center rounded-[12px] bg-hs-surface"
              style={{ boxShadow: tileShadow }}
            >
              <ClayIcon name={n} size={24} className="static" />
            </span>
          ))}
        </div>
      )}
      {variant === "offline" && (
        <div className="absolute inset-0 rounded-full" style={{ background: "var(--hs-ground)", opacity: 0.18 }} />
      )}
    </div>
  );
}

/**
 * SpotScene: the mascot plus a small clay prop and real text, for 404 / empty / success /
 * offline / welcome moments. Content, not chrome: no glass. Everything reads hs tokens.
 */
export function SpotScene({ variant, title, body, action, size = 132, className }: SpotSceneProps) {
  const { mode, reducedMotion } = useMode();
  const def = DEFAULTS[variant];
  const heading = title ?? def.title;
  const copy = body ?? def.body;

  return (
    <motion.section
      role="status"
      aria-live="polite"
      variants={container}
      initial={reducedMotion ? false : "hidden"}
      animate="shown"
      className={`flex w-full max-w-[560px] flex-col items-center gap-5 text-center sm:flex-row sm:items-center sm:gap-8 sm:text-left ${className ?? ""}`}
    >
      <motion.div variants={rise}>
        <Art variant={variant} size={size} mode={mode} />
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
