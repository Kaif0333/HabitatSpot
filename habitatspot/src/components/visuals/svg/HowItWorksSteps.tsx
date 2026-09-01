"use client";

import { useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useMode } from "@/components/mode/ModeProvider";
import type { Mode } from "@/lib/mode";

/**
 * How-it-works: three steps per mode with clay icons and connector lines
 * that draw in on mount (SVG stroke-dashoffset via GSAP). Step numbers are
 * live text in the display face. Reduced motion shows the final state.
 */

type Step = { icon: string; title: string; text: string };

const STEPS: Record<Mode, Step[]> = {
  stay: [
    { icon: "house", title: "Search", text: "Rooms, PGs and flats from owners." },
    { icon: "chat-bubble", title: "Chat", text: "Talk to the owner on-site." },
    { icon: "key", title: "Visit", text: "See it, then move in." },
  ],
  buy: [
    { icon: "house", title: "Search", text: "Plots and homes, owner-listed." },
    { icon: "chat-bubble", title: "Chat", text: "Ask the owner directly." },
    { icon: "pin", title: "Visit the plot", text: "Walk it before you decide." },
  ],
  jobs: [
    { icon: "briefcase", title: "Post or find", text: "Local roles, no middlemen." },
    { icon: "chat-bubble", title: "Chat", text: "Employer and candidate, direct." },
    { icon: "star", title: "Hire", text: "Agree and mark it hired here." },
  ],
};

export function HowItWorksSteps({ mode: modeProp, className = "" }: { mode?: Mode; className?: string }) {
  const { mode: ctxMode, reducedMotion } = useMode();
  const mode = modeProp ?? ctxMode;
  const root = useRef<HTMLDivElement>(null);
  const steps = STEPS[mode];

  useGSAP(
    () => {
      const lines = gsap.utils.toArray<SVGPathElement>("[data-hs-connector]", root.current);
      const tiles = gsap.utils.toArray<HTMLElement>("[data-hs-step]", root.current);
      lines.forEach((p) => {
        const len = p.getTotalLength();
        p.style.strokeDasharray = `${len}`;
        p.style.strokeDashoffset = reducedMotion ? "0" : `${len}`;
      });
      if (reducedMotion) {
        gsap.set(tiles, { opacity: 1, y: 0 });
        return;
      }
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.fromTo(tiles, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.28 }, 0);
      lines.forEach((p, i) => {
        tl.to(p, { strokeDashoffset: 0, duration: 0.5 }, 0.22 + i * 0.28);
      });
    },
    { scope: root, dependencies: [mode, reducedMotion] },
  );

  return (
    <div ref={root} className={`flex w-full max-w-3xl items-start ${className}`}>
      {steps.map((s, i) => (
        <div key={`${mode}-${i}`} className="contents">
          <div data-hs-step className="flex flex-1 flex-col items-center gap-3 text-center" style={{ opacity: 0 }}>
            <div className="relative grid size-24 place-items-center rounded-[26px] border border-hs-line bg-hs-surface">
              {/* Tiny webp, above the fold on the landing page: eager + high priority so it is in the first paint. */}
              <Image
                src={`/assets/icons/shared-icon-${s.icon}-256.webp`}
                alt=""
                width={64}
                height={64}
                loading="eager"
                fetchPriority="high"
                draggable={false}
                className="size-16 select-none"
                style={{ filter: "drop-shadow(0 2px 2px rgba(27,26,23,0.10)) drop-shadow(0 8px 12px rgba(27,26,23,0.14))" }}
              />
              <span className="hs-display hs-tabular absolute -top-2 -left-2 grid size-7 place-items-center rounded-full bg-hs-accent text-[13px] font-semibold text-hs-on-accent">
                {i + 1}
              </span>
            </div>
            <div>
              <div className="hs-display text-[15px] font-semibold text-hs-ink">{s.title}</div>
              <div className="mt-0.5 max-w-[11rem] text-[12.5px] leading-snug text-hs-muted">{s.text}</div>
            </div>
          </div>
          {i < steps.length - 1 ? (
            <svg viewBox="0 0 80 96" className="mt-0 h-24 w-12 shrink-0 md:w-20" aria-hidden="true" preserveAspectRatio="none">
              <path
                data-hs-connector
                d="M2 48 C 30 48, 50 48, 78 48"
                fill="none"
                stroke="var(--hs-line)"
                strokeWidth={2}
                strokeLinecap="round"
                strokeDasharray="0.01 6"
                vectorEffect="non-scaling-stroke"
              />
              <path
                data-hs-connector
                d="M2 48 C 30 48, 50 48, 78 48"
                fill="none"
                stroke="var(--hs-accent)"
                strokeWidth={2}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          ) : null}
        </div>
      ))}
    </div>
  );
}

/** Gallery stage: follows the active mode. */
export function HowItWorksStepsDemo() {
  return <HowItWorksSteps />;
}
