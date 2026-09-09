"use client";

import { useId, useRef } from "react";
import Image from "next/image";
import { useMode } from "@/components/mode/ModeProvider";
import { gsap, gsapTargetsIn, useSceneGSAP } from "@/lib/gsap";
import type { Mode } from "@/lib/mode";
import { MOTION_DISTANCE } from "@/lib/motion";
import { CLAY_SHADOW, ClayTintOverlay } from "./ClayDefs";

/**
 * How-it-works: three tiles per mode — search, chat, then the mode's own
 * closing object (a doorstep with the key in Stay, a survey stake in Buy, a
 * tick tile in Jobs). Each tile is a small SVG scene of rounded cream shapes
 * lit from one direction, with the universal clay icon placed inside it.
 *
 * One drawing, two shapes:
 *  - On a phone the steps are a short list. Each step is a 72-pixel tile
 *    beside its name and its one line, in reading order, and a thin vertical
 *    hairline joins the tiles. Three words should not cost three screens.
 *  - From a small tablet up the tiles stand in a row that fills the width of
 *    the page, three equal shares, the name and the line under each one, and
 *    a connector draws itself between them. The drawing inside each share is
 *    capped at 360 pixels and centred, so on a wide desktop the row grows to
 *    the page's edges without the clay objects growing with it; the connector
 *    is measured from one drawing's edge to the next, whatever the share is,
 *    so it always spans the gap and never floats in the middle of it.
 *
 * The list is a real ordered list, so the numbers are semantics and not just
 * paint. As the list comes up the screen the tiles rise a short distance and
 * fade in one after another; the chat tile's accent bubble pops in a beat
 * after its own tile. Every speed is a design token read through
 * `useSceneGSAP` — nothing here is typed in as seconds — and every moving
 * part is claimed for this one animation tool, so nothing else can touch it.
 * Reduced motion shows the finished drawing from the start, nothing missing.
 */

type Step = {
  title: string;
  text: string;
  /** clay icon for the search step */
  icon?: string;
  /**
   * tint multiplied into the icon so Buy and Jobs never show the Stay coral —
   * the mode's second accent, read from the tokens like every other colour
   */
  tint?: string;
  /** the closing object, drawn in SVG */
  object?: "doorstep" | "stake" | "tick";
};

const CHAT: Step = { icon: "chat-bubble", title: "Chat", text: "" };

const STEPS: Record<Mode, [Step, Step, Step]> = {
  stay: [
    { icon: "house", title: "Search", text: "Rooms, PGs and flats from owners." },
    { ...CHAT, text: "Talk to the owner on-site." },
    { object: "doorstep", title: "Visit", text: "See it, then move in." },
  ],
  buy: [
    { icon: "pin", tint: "var(--hs-accent-2)", title: "Search", text: "Plots and homes, owner-listed." },
    { ...CHAT, text: "Ask the owner directly." },
    { object: "stake", title: "Visit the plot", text: "Walk it before you decide." },
  ],
  jobs: [
    { icon: "briefcase", tint: "var(--hs-accent-2)", title: "Post or find", text: "Local roles, no middlemen." },
    { ...CHAT, text: "Employer and candidate, direct." },
    { object: "tick", title: "Hire", text: "Agree and mark it hired here." },
  ],
};

const KEY_ICON = "/assets/icons/shared-icon-key-512.webp";
const iconSrc = (name: string) => `/assets/icons/shared-icon-${name}-512.webp`;

const STEP_STYLES = `
.hs-step-pop{transform-box:fill-box;transform-origin:center}
`;

/** The shared tile scene: a cream back panel and a shelf, lit from above. */
function SceneBackdrop({ lightId }: { lightId: string }) {
  return (
    <svg viewBox="0 0 320 320" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id={lightId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--hs-cream)" stopOpacity="0.5" />
          <stop offset="0.6" stopColor="var(--hs-cream)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x={58} y={40} width={204} height={188} rx={30} fill="var(--hs-ground-2)" />
      <rect x={58} y={40} width={204} height={188} rx={30} fill={`url(#${lightId})`} />
      <rect x={40} y={224} width={240} height={40} rx={20} fill="var(--hs-ground-2)" />
    </svg>
  );
}

/** Stay: two cream steps under a doorway arch; the clay key rests on the top step. */
function Doorstep() {
  return (
    <>
      <svg viewBox="0 0 320 320" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <path d="M112 224V150a48 48 0 0 1 96 0v74Z" fill="var(--hs-surface)" />
        <path d="M112 224V150a48 48 0 0 1 96 0v74Z" fill="none" stroke="var(--hs-line)" strokeWidth={2} />
        <rect x={100} y={224} width={120} height={20} rx={9} fill="var(--hs-cream)" />
        <rect x={84} y={244} width={152} height={22} rx={10} fill="var(--hs-cream)" />
        <rect x={84} y={244} width={152} height={6} rx={3} fill="var(--hs-ground-2)" opacity={0.7} />
      </svg>
      <div
        className="absolute aspect-square select-none"
        style={{ insetInlineStart: "40%", top: "50%", width: "22%", filter: CLAY_SHADOW }}
      >
        <Image src={KEY_ICON} alt="" fill sizes="120px" className="object-contain" draggable={false} />
      </div>
    </>
  );
}

/** Buy: a plot outline with a survey stake driven into its corner. */
function SurveyStake() {
  return (
    <svg viewBox="0 0 320 320" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <rect
        x={74}
        y={120}
        width={172}
        height={112}
        rx={16}
        fill="none"
        stroke="var(--hs-line)"
        strokeWidth={3}
        strokeDasharray="7 10"
        strokeLinecap="round"
      />
      <rect x={152} y={112} width={11} height={106} rx={5} fill="var(--hs-cream)" />
      <path d="M152 218h11l-5.5 16Z" fill="var(--hs-cream)" />
      <rect x={152} y={112} width={4} height={106} rx={2} fill="var(--hs-ground-2)" opacity={0.8} />
      <rect x={128} y={104} width={48} height={30} rx={11} fill="var(--hs-accent)" />
    </svg>
  );
}

/** Jobs: a plump tick pressed into a cream tile. */
function TickTile() {
  return (
    <svg viewBox="0 0 320 320" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <rect x={108} y={100} width={104} height={104} rx={32} fill="var(--hs-cream)" />
      <rect x={108} y={100} width={104} height={104} rx={32} fill="none" stroke="var(--hs-line)" strokeWidth={2} />
      <path
        d="M132 152l20 22 36-42"
        fill="none"
        stroke="var(--hs-accent)"
        strokeWidth={17}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HowItWorksSteps({ mode: modeProp, className = "" }: { mode?: Mode; className?: string }) {
  const { mode: ctxMode } = useMode();
  const mode = modeProp ?? ctxMode;
  const root = useRef<HTMLOListElement>(null);
  const lightId = `${useId().replace(/:/g, "")}-step-light`;
  const steps = STEPS[mode];

  useSceneGSAP(
    ({ tokens, still }) => {
      const tiles = gsapTargetsIn<HTMLElement>(root.current, "[data-hs-step]");
      const lines = gsapTargetsIn<SVGPathElement>(root.current, "[data-hs-connector]");
      const pops = gsapTargetsIn<SVGGElement>(root.current, "[data-hs-pop]");

      // A connector "draws itself" by being one dash as long as its path,
      // pushed fully out of view, and then slid back in.
      for (const line of lines) {
        const length = line.getTotalLength();
        line.style.strokeDasharray = `${length}`;
        line.style.strokeDashoffset = still ? "0" : `${length}`;
      }

      if (still) {
        gsap.set(tiles, { opacity: 1, y: 0 });
        gsap.set(pops, { opacity: 1, scale: 1 });
        return;
      }

      // One tile after another, a base step apart; each takes the slow step
      // to settle. The connectors and the bubble keep time with that beat.
      const beat = tokens.base;
      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        scrollTrigger: { trigger: root.current, start: "top 80%", once: true },
      });
      tl.fromTo(
        tiles,
        { opacity: 0, y: MOTION_DISTANCE.md },
        { opacity: 1, y: 0, duration: tokens.slow, stagger: beat },
        0,
      );
      lines.forEach((line, i) => {
        // each connector sets off a fast step after the tile before it
        tl.to(line, { strokeDashoffset: 0, duration: tokens.slow }, beat * i + tokens.fast);
      });
      // the chat bubble lands a fast step after its own tile — the second,
      // which starts one beat in — has settled
      tl.fromTo(
        pops,
        { opacity: 0, scale: 0.6 },
        { opacity: 1, scale: 1, duration: tokens.base, ease: "back.out(2)" },
        beat + tokens.slow + tokens.fast,
      );
    },
    { scope: root, dependencies: [mode] },
  );

  return (
    // The hairline down the phone list is the list's own `before` line: one
    // pixel wide, running from the middle of the first tile to the middle of
    // the last, behind the tiles. It is hidden from the row layout up, where
    // the connectors between the tiles take over.
    <ol
      ref={root}
      // The gap between the tiles is named once, on the list, because the
      // connectors have to know it: each one is exactly as long as the gap
      // plus whatever room the drawings leave at their sides.
      className={`relative flex w-full flex-col gap-5 before:absolute before:top-9 before:bottom-9 before:start-9 before:w-px before:bg-hs-line sm:flex-row sm:items-start sm:gap-[var(--hs-step-gap)] sm:[--hs-step-gap:1.5rem] sm:before:hidden md:[--hs-step-gap:2.5rem] ${className}`}
    >
      <style href="hs-how-it-works" precedence="default">
        {STEP_STYLES}
      </style>
      {steps.map((s, i) => (
        <li
          key={`${mode}-${i}`}
          className="flex items-center gap-4 sm:flex-1 sm:flex-col sm:gap-3 sm:text-center"
        >
          {/* The tile starts invisible in the page the server sends, so it
              cannot flash on and then vanish before the arrival begins. The
              outer box is the whole share of the row, and is what the
              connector measures itself against; the drawing inside it is
              capped and centred. */}
          <div data-hs-step className="@container relative w-[72px] shrink-0 sm:w-full" style={{ opacity: 0 }}>
            <div data-hs-step-art className="relative sm:mx-auto sm:max-w-[360px]">
              <div className="relative aspect-square overflow-hidden rounded-hs-photo border border-hs-line bg-hs-surface shadow-hs-rest sm:rounded-hs-card">
                <SceneBackdrop lightId={lightId} />

                {s.icon ? (
                  <div className="absolute inset-0 grid place-items-center">
                    <div className="relative aspect-square w-[42%] select-none" style={{ filter: CLAY_SHADOW }}>
                      <Image
                        src={iconSrc(s.icon)}
                        alt=""
                        fill
                        sizes="(max-width: 639px) 48px, 152px"
                        className="object-contain"
                        draggable={false}
                      />
                      {s.tint ? <ClayTintOverlay src={iconSrc(s.icon)} tint={s.tint} /> : null}
                    </div>
                  </div>
                ) : null}

                {/* the chat step's second bubble, in the mode accent */}
                {s.icon === "chat-bubble" ? (
                  <svg viewBox="0 0 320 320" className="absolute inset-0 h-full w-full" aria-hidden="true">
                    <g data-hs-pop className="hs-step-pop" opacity={0}>
                      <path
                        d="M204 118h44a20 20 0 0 1 20 20v30a20 20 0 0 1-20 20h-30l-18 16 4-16h-4a20 20 0 0 1-20-20v-30a20 20 0 0 1 20-20Z"
                        fill="var(--hs-accent)"
                      />
                    </g>
                  </svg>
                ) : null}

                {s.object === "doorstep" ? <Doorstep /> : null}
                {s.object === "stake" ? <SurveyStake /> : null}
                {s.object === "tick" ? <TickTile /> : null}
              </div>

              <span className="hs-display hs-tabular absolute -top-1.5 -start-1.5 grid size-6 place-items-center rounded-full bg-hs-accent text-[12px] font-semibold text-hs-on-accent sm:-top-2 sm:-start-2 sm:size-8 sm:text-[14px]">
                {i + 1}
              </span>

              {i < steps.length - 1 ? (
                // From this drawing's end edge to the next drawing's start edge:
                // the gap, plus the room the drawing leaves on either side of
                // itself within its share (nothing, until the share is wider
                // than the drawing's cap).
                <svg
                  viewBox="0 0 80 16"
                  className="pointer-events-none absolute top-1/2 start-full hidden h-4 -translate-y-1/2 sm:block"
                  style={{ width: "calc(var(--hs-step-gap) + 100cqw - min(100cqw, 360px))" }}
                  aria-hidden="true"
                  preserveAspectRatio="none"
                >
                  <path
                    data-hs-rail
                    d="M2 8 C 26 8, 54 8, 78 8"
                    fill="none"
                    stroke="var(--hs-line)"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeDasharray="0.01 6"
                    vectorEffect="non-scaling-stroke"
                  />
                  <path
                    data-hs-connector
                    d="M2 8 C 26 8, 54 8, 78 8"
                    fill="none"
                    stroke="var(--hs-accent)"
                    strokeWidth={2}
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              ) : null}
            </div>
          </div>

          <div className="min-w-0">
            <div className="hs-display text-[15px] font-semibold text-hs-ink">{s.title}</div>
            <div className="mt-0.5 text-[13px] leading-[1.45] text-hs-muted sm:mx-auto sm:max-w-[11rem]">{s.text}</div>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Gallery stage: follows the active mode. */
export function HowItWorksStepsDemo() {
  return <HowItWorksSteps />;
}
