"use client";

import { useId, useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useMode } from "@/components/mode/ModeProvider";
import type { Mode } from "@/lib/mode";
import { CLAY_SHADOW, ClayTintOverlay } from "./ClayDefs";

gsap.registerPlugin(ScrollTrigger);

/**
 * How-it-works: three 1:1 tiles per mode — search, chat, then the mode's own
 * closing object (a doorstep with the key in Stay, a survey stake in Buy, a
 * tick tile in Jobs). Each tile is a small SVG scene of rounded cream shapes
 * lit from one direction, with the universal clay icon placed inside it.
 *
 * The row is a real ordered list, so the numbers are semantics and not just
 * paint. On scroll into view GSAP ScrollTrigger lifts the tiles 12 px and fades
 * them in; the chat tile's accent bubble pops 0.2 s behind its own tile, and
 * the connector between tiles draws itself. Reduced motion shows the end state.
 */

type Step = {
  title: string;
  text: string;
  /** clay icon for the search step */
  icon?: string;
  /** tint multiplied into the icon so Buy and Jobs never show the Stay coral */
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
    { icon: "pin", tint: "#2A9D8F", title: "Search", text: "Plots and homes, owner-listed." },
    { ...CHAT, text: "Ask the owner directly." },
    { object: "stake", title: "Visit the plot", text: "Walk it before you decide." },
  ],
  jobs: [
    { icon: "briefcase", tint: "#7B61FF", title: "Post or find", text: "Local roles, no middlemen." },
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
        style={{ left: "40%", top: "50%", width: "22%", filter: CLAY_SHADOW }}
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
  const { mode: ctxMode, reducedMotion } = useMode();
  const mode = modeProp ?? ctxMode;
  const root = useRef<HTMLOListElement>(null);
  const lightId = `${useId().replace(/:/g, "")}-step-light`;
  const steps = STEPS[mode];

  useGSAP(
    () => {
      const lines = gsap.utils.toArray<SVGPathElement>("[data-hs-connector]", root.current);
      const tiles = gsap.utils.toArray<HTMLElement>("[data-hs-step]", root.current);
      const pops = gsap.utils.toArray<SVGGElement>("[data-hs-pop]", root.current);
      lines.forEach((p) => {
        const len = p.getTotalLength();
        p.style.strokeDasharray = `${len}`;
        p.style.strokeDashoffset = reducedMotion ? "0" : `${len}`;
      });
      if (reducedMotion) {
        gsap.set(tiles, { opacity: 1, y: 0 });
        gsap.set(pops, { opacity: 1, scale: 1 });
        return;
      }
      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        scrollTrigger: { trigger: root.current, start: "top 80%", once: true },
      });
      tl.fromTo(tiles, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.28 }, 0);
      lines.forEach((p, i) => {
        tl.to(p, { strokeDashoffset: 0, duration: 0.5 }, 0.22 + i * 0.28);
      });
      // the chat bubble lands 0.2 s after its own tile (tile 2 starts at 0.28)
      tl.fromTo(
        pops,
        { opacity: 0, scale: 0.6 },
        { opacity: 1, scale: 1, duration: 0.36, ease: "back.out(2)" },
        0.28 + 0.5 + 0.2,
      );
    },
    { scope: root, dependencies: [mode, reducedMotion] },
  );

  return (
    <ol ref={root} className={`flex w-full max-w-5xl flex-col items-center gap-6 sm:flex-row sm:items-start md:gap-10 ${className}`}>
      <style href="hs-how-it-works" precedence="default">
        {STEP_STYLES}
      </style>
      {steps.map((s, i) => (
        <li key={`${mode}-${i}`} className="flex flex-1 flex-col items-center gap-3 text-center">
          <div data-hs-step className="relative w-full max-w-[320px]" style={{ opacity: 0 }}>
            <div
              className="relative aspect-square overflow-hidden rounded-[26px] border border-hs-line bg-hs-surface"
              style={{ boxShadow: "0 10px 24px -12px rgba(27,26,23,0.22)" }}
            >
              <SceneBackdrop lightId={lightId} />

              {s.icon ? (
                <div className="absolute inset-0 grid place-items-center">
                  <div className="relative aspect-square w-[42%] select-none" style={{ filter: CLAY_SHADOW }}>
                    <Image
                      src={iconSrc(s.icon)}
                      alt=""
                      fill
                      sizes="(max-width: 768px) 30vw, 160px"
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

            <span className="hs-display hs-tabular absolute -top-2 -left-2 grid size-8 place-items-center rounded-full bg-hs-accent text-[14px] font-semibold text-hs-on-accent">
              {i + 1}
            </span>

            {i < steps.length - 1 ? (
              <svg
                viewBox="0 0 80 16"
                className="pointer-events-none absolute top-1/2 left-full hidden h-4 w-6 -translate-y-1/2 sm:block md:w-10"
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

          <div>
            <div className="hs-display text-[15px] font-semibold text-hs-ink">{s.title}</div>
            <div className="mt-0.5 max-w-[11rem] text-[12.5px] leading-snug text-hs-muted">{s.text}</div>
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
