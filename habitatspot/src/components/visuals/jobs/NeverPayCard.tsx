"use client";

import { useId, useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { motion } from "motion/react";
import { useMode } from "@/components/mode/ModeProvider";
import type { Mode } from "@/lib/mode";

gsap.registerPlugin(ScrollTrigger);

/**
 * "Never pay to get a job" (Jobs) / "Never pay before visiting" (Stay, Buy).
 *
 * One shared shield file for every mode, recoloured in code: an SVG filter keys
 * on the tick's own colour and floods just that shape with the secondary accent,
 * so nothing bleeds onto the cream body and no second image is generated. The
 * universal briefcase stands beside it with the same treatment on its clasp, in
 * the mode accent, and a dotted "visit first" path is drawn between them on
 * scroll. Reduced motion shows the path already drawn.
 *
 * The shield is the plain shared shield, not the safety shield: the safety file
 * has a pebble path and a lit doorway baked into it, which no rectangular crop
 * can remove without cutting the shield, and the card asks for exactly one path.
 * The briefcase and the path belong to the Jobs story, so Stay and Buy show the
 * shield on its own.
 */

const SHIELD = "/assets/icons/shared-icon-shield-512.webp";
const BRIEFCASE = "/assets/icons/shared-icon-briefcase-512.webp";

// The dotted path, in the composition's own 320 x 180 coordinates.
const PATH_D = "M 132 128 C 152 152, 178 152, 210 132";

type Copy = { title: string; body: string; action: string };

const COPY: Record<Mode, Copy> = {
  jobs: {
    title: "Never pay to get a job.",
    body: "Real employers never ask for a fee, a deposit or a training charge. If one does, that is your signal to walk away.",
    action: "Report a job that asks for money",
  },
  stay: {
    title: "Never pay before visiting.",
    body: "No token, no advance, no booking fee until you have seen the room and met the owner in person.",
    action: "Report a listing that asks for money",
  },
  buy: {
    title: "Never pay before visiting.",
    body: "Walk the plot and check the papers first. No owner on HabitatSpot should ask for money to arrange a visit.",
    action: "Report a listing that asks for money",
  },
};

const spring = { type: "spring", stiffness: 400, damping: 30 } as const;

export type NeverPayCardProps = {
  /**
   * Standing on its own (the gallery, or a page section that has not painted a
   * ground): the block brings its own ground and padding. A section that owns
   * its background passes demo={false}.
   */
  demo?: boolean;
  mode?: Mode;
  className?: string;
  onReport?: () => void;
  /** wide = the 16:9 section slot, copy left; card = the stacked 4:5 block. */
  layout?: "wide" | "card";
  /** Heading level, so the real trust and safety section keeps its outline. */
  as?: "h2" | "h3" | "h4";
};

export function NeverPayCard({ demo = true, mode: modeProp, className = "", onReport, layout = "wide", as = "h3" }: NeverPayCardProps) {
  const { mode: ctxMode, reducedMotion } = useMode();
  const mode = modeProp ?? ctxMode;
  const copy = COPY[mode];
  const jobs = mode === "jobs";
  const uid = useId().replace(/:/g, "");
  const scene = useRef<HTMLDivElement>(null);
  const reveal = useRef<SVGPathElement>(null);
  const Title = as;

  // The dotted path draws itself in when the section arrives, once.
  useGSAP(
    () => {
      const el = reveal.current;
      if (!el || !jobs) return;
      if (reducedMotion) {
        gsap.set(el, { strokeDashoffset: 0 });
        return;
      }
      gsap.set(el, { strokeDashoffset: 100 });
      const st = ScrollTrigger.create({
        trigger: scene.current,
        start: "top 85%",
        once: true,
        onEnter: () => gsap.to(el, { strokeDashoffset: 0, duration: 0.9, ease: "power2.out" }),
      });
      return () => st.kill();
    },
    { dependencies: [reducedMotion, jobs] },
  );

  const composition = (
    <div ref={scene} className="relative w-full max-w-[420px]" style={{ aspectRatio: "320 / 180" }} aria-hidden="true">
      {/* Colour keys: one flood per object, both from the tokens. */}
      <svg className="absolute size-0" aria-hidden="true" focusable="false">
        <defs>
          <filter id={`${uid}-tick`} colorInterpolationFilters="sRGB">
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  4 -4 0 1 -1.6"
              result="key"
            />
            <feFlood style={{ floodColor: "var(--hs-accent-2)" }} result="tint" />
            <feComposite in="tint" in2="key" operator="in" result="mark" />
            <feComposite in="mark" in2="SourceGraphic" operator="over" />
          </filter>
          <filter id={`${uid}-clasp`} colorInterpolationFilters="sRGB">
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  4 -4 0 1 -1.6"
              result="key"
            />
            <feFlood style={{ floodColor: "var(--hs-accent)" }} result="tint" />
            <feComposite in="tint" in2="key" operator="in" result="mark" />
            <feComposite in="mark" in2="SourceGraphic" operator="over" />
          </filter>
        </defs>
      </svg>

      <Image
        src={SHIELD}
        alt=""
        width={512}
        height={512}
        sizes="(min-width: 768px) 200px, 45vw"
        draggable={false}
        className={`absolute top-[6%] h-auto select-none ${jobs ? "left-[2%] w-[42%]" : "left-1/2 w-[46%] -translate-x-1/2"}`}
        style={{
          filter: `url(#${uid}-tick) drop-shadow(0 2px 2px rgba(27,26,23,0.10)) drop-shadow(0 10px 14px rgba(27,26,23,0.16))`,
        }}
      />

      {jobs && (
        <>
          <Image
            src={BRIEFCASE}
            alt=""
            width={512}
            height={512}
            sizes="(min-width: 768px) 140px, 32vw"
            draggable={false}
            className="absolute left-[66%] top-[28%] h-auto w-[30%] select-none"
            style={{
              filter: `url(#${uid}-clasp) drop-shadow(0 2px 2px rgba(27,26,23,0.10)) drop-shadow(0 10px 14px rgba(27,26,23,0.16))`,
            }}
          />
          <svg viewBox="0 0 320 180" className="absolute inset-0 size-full" aria-hidden="true" focusable="false">
            <defs>
              <mask id={`${uid}-draw`}>
                <path
                  ref={reveal}
                  d={PATH_D}
                  fill="none"
                  stroke="#fff"
                  strokeWidth="18"
                  strokeLinecap="round"
                  pathLength={100}
                  strokeDasharray="100"
                  strokeDashoffset={reducedMotion ? 0 : 100}
                />
              </mask>
            </defs>
            <path
              d={PATH_D}
              fill="none"
              stroke="var(--hs-accent-2)"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray="0.01 15"
              mask={`url(#${uid}-draw)`}
            />
          </svg>
        </>
      )}
    </div>
  );

  const words = (
    <div className="flex min-w-0 flex-col gap-2">
      <Title className="hs-display text-xl font-semibold leading-tight text-hs-ink sm:text-2xl">{copy.title}</Title>
      <p className="text-sm leading-relaxed text-hs-ink-2">{copy.body}</p>
      <motion.button
        type="button"
        onClick={onReport}
        whileTap={reducedMotion ? undefined : { scale: 0.98 }}
        transition={spring}
        className="group mt-1 inline-flex w-fit items-center gap-1.5 rounded-md text-sm font-medium text-hs-accent-ink underline decoration-transparent underline-offset-4 outline-none transition-[text-decoration-color] duration-[var(--hs-dur-fast)] hover:decoration-current focus-visible:ring-2 focus-visible:ring-hs-accent-2 focus-visible:ring-offset-2 focus-visible:ring-offset-hs-ground"
      >
        {copy.action}
        <span
          aria-hidden="true"
          className="inline-block transition-transform duration-[var(--hs-dur-fast)] ease-[var(--hs-ease-out)] group-hover:translate-x-0.5"
        >
          &rarr;
        </span>
      </motion.button>
    </div>
  );

  // The visual carries its own ground, so it never depends on the surface it lands on.
  const shell = demo ? "rounded-[var(--hs-radius-card)] bg-hs-ground p-6 sm:p-8" : "";

  if (layout === "card") {
    return (
      <div className={`flex w-full max-w-sm flex-col items-center gap-6 ${shell} ${className}`}>
        {composition}
        {words}
      </div>
    );
  }

  return (
    <div className={`grid w-full items-center gap-8 ${shell} md:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] ${className}`}>
      {words}
      <div className="flex justify-center md:justify-end">{composition}</div>
    </div>
  );
}

export default NeverPayCard;
