"use client";

import { useId, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { motion } from "motion/react";
import { useMode } from "@/components/mode/ModeProvider";

/**
 * "Post a job in 60 seconds" stopwatch.
 * Inline SVG in the clay language: a plump disc with a thick accent rim, a small crown,
 * a plain dial, one long hand and an empty ring track. On mount (and on Replay) the ring
 * fills clockwise while the hand sweeps once from 12 back to 12 over 2.4 s, the number
 * counts 60 -> 0 as real text, and the whole watch settles with a 2 % scale-up.
 * Reduced motion shows the finished state.
 *
 * The hand is drawn around (0,0) inside a group translated to the dial centre, so the
 * rotation pivot is the SVG origin of that group — no bounding-box maths, no drift on replay.
 */

const SWEEP_SECONDS = 2.4;
const CX = 256;
const CY = 284;
const TRACK_R = 148;
const TRACK_LEN = 2 * Math.PI * TRACK_R;

const spring = { type: "spring", stiffness: 400, damping: 30 } as const;

export function StopwatchFill({ demo = true, className = "" }: { demo?: boolean; className?: string }) {
  const { reducedMotion } = useMode();
  const root = useRef<HTMLDivElement>(null);
  const numberRef = useRef<HTMLSpanElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const [run, setRun] = useState(0);
  const [running, setRunning] = useState(false);
  const uid = useId().replace(/:/g, "");

  useGSAP(
    () => {
      const track = root.current?.querySelector<SVGCircleElement>("[data-hs-track]");
      const hand = root.current?.querySelector<SVGGElement>("[data-hs-hand]");
      const watch = root.current?.querySelector<SVGGElement>("[data-hs-watch]");
      const num = numberRef.current;
      if (!track || !hand || !watch || !num) return;

      // Always start from a clean slate: kill any sweep still in flight and clear
      // the transforms it left behind before building the next one.
      tlRef.current?.kill();
      tlRef.current = null;
      gsap.set(track, { strokeDasharray: TRACK_LEN });
      gsap.set(hand, { clearProps: "transform" });
      gsap.set(watch, { clearProps: "transform" });

      if (reducedMotion) {
        gsap.set(track, { strokeDashoffset: 0 });
        gsap.set(watch, { scale: 1.02, svgOrigin: `${CX} ${CY}` });
        num.textContent = "0";
        setRunning(false);
        return;
      }

      const counter = { v: 60 };
      num.textContent = "60";
      setRunning(true);
      const tl = gsap.timeline({
        defaults: { duration: SWEEP_SECONDS, ease: "power1.inOut" },
        onComplete: () => setRunning(false),
      });
      tl.fromTo(track, { strokeDashoffset: TRACK_LEN }, { strokeDashoffset: 0 }, 0)
        // The hand group's local origin is the dial centre (parent is translated there),
        // so rotating around "0 0" of that group keeps the pivot glued to the dial centre.
        .fromTo(hand, { rotation: 0, svgOrigin: "0 0" }, { rotation: 360, svgOrigin: "0 0" }, 0)
        .to(
          counter,
          {
            v: 0,
            onUpdate: () => {
              num.textContent = String(Math.ceil(counter.v));
            },
          },
          0,
        )
        .fromTo(
          watch,
          { scale: 1, svgOrigin: `${CX} ${CY}` },
          { scale: 1.02, svgOrigin: `${CX} ${CY}`, duration: 0.55, ease: "back.out(2.2)" },
          SWEEP_SECONDS - 0.08,
        );
      tlRef.current = tl;

      return () => {
        tl.kill();
        if (tlRef.current === tl) tlRef.current = null;
      };
    },
    { scope: root, dependencies: [run, reducedMotion] },
  );

  return (
    <div ref={root} className={`flex flex-col items-center gap-5 ${className}`}>
      <div className="relative w-[min(72vw,300px)]">
        <svg viewBox="0 0 512 512" className="block h-auto w-full" aria-hidden="true">
          <defs>
            <filter id={`${uid}-shadow`} x="-20%" y="-20%" width="140%" height="150%">
              <feDropShadow dx="0" dy="14" stdDeviation="14" floodColor="var(--hs-charcoal)" floodOpacity="0.16" />
              <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="var(--hs-charcoal)" floodOpacity="0.08" />
            </filter>
            <radialGradient id={`${uid}-sheen`} cx="35%" cy="28%" r="70%">
              <stop offset="0%" stopColor="var(--hs-cream)" stopOpacity="0.55" />
              <stop offset="60%" stopColor="var(--hs-cream)" stopOpacity="0" />
            </radialGradient>
          </defs>

          <g data-hs-watch>
            {/* crown + shoulder */}
            <rect x="228" y="34" width="56" height="52" rx="18" fill="var(--hs-accent-2)" />
            <rect x="244" y="62" width="24" height="40" rx="8" fill="var(--hs-accent)" />
            <rect x="348" y="70" width="52" height="24" rx="12" transform="rotate(40 374 82)" fill="var(--hs-accent)" />

            {/* body */}
            <g filter={`url(#${uid}-shadow)`}>
              <circle cx={CX} cy={CY} r="204" fill="var(--hs-accent)" />
            </g>
            <circle cx={CX} cy={CY} r="176" fill="var(--hs-surface)" />
            <circle cx={CX} cy={CY} r="176" fill={`url(#${uid}-sheen)`} />

            {/* empty track + secondary-accent fill */}
            <circle cx={CX} cy={CY} r={TRACK_R} fill="none" stroke="var(--hs-line)" strokeWidth="14" />
            <circle
              data-hs-track
              cx={CX}
              cy={CY}
              r={TRACK_R}
              fill="none"
              stroke="var(--hs-accent-2)"
              strokeWidth="14"
              strokeLinecap="round"
              transform={`rotate(-90 ${CX} ${CY})`}
            />

            {/* single long hand — pivot group sits at the dial centre, hand drawn around (0,0) */}
            <g transform={`translate(${CX} ${CY})`}>
              <g data-hs-hand>
                <rect x="-7" y="-124" width="14" height="140" rx="7" fill="var(--hs-accent)" />
                <circle cx="0" cy="0" r="16" fill="var(--hs-accent)" />
                <circle cx="0" cy="0" r="6" fill="var(--hs-surface)" />
              </g>
            </g>
          </g>
        </svg>

        {/* countdown lives in real text, sitting low on the dial */}
        <div className="pointer-events-none absolute inset-x-0 top-[71%] flex justify-center">
          <span className="hs-display hs-tabular text-3xl font-semibold text-hs-ink" style={{ letterSpacing: "-0.02em" }}>
            <span ref={numberRef}>{reducedMotion ? "0" : "60"}</span>
            <span className="ml-1 text-sm font-medium text-hs-muted">sec</span>
          </span>
        </div>
      </div>

      {demo && (
        <motion.button
          type="button"
          disabled={running}
          aria-disabled={running}
          onClick={() => setRun((n) => n + 1)}
          whileHover={reducedMotion || running ? undefined : { y: -1 }}
          whileTap={reducedMotion || running ? undefined : { scale: 0.96 }}
          transition={spring}
          className="rounded-full border border-hs-line bg-hs-surface px-4 py-1.5 text-sm font-medium text-hs-ink-2 outline-none hover:text-hs-ink focus-visible:ring-2 focus-visible:ring-hs-accent-2 disabled:cursor-default disabled:opacity-50 disabled:hover:text-hs-ink-2"
        >
          {running ? "Playing…" : "Replay"}
        </motion.button>
      )}
    </div>
  );
}

export default StopwatchFill;
