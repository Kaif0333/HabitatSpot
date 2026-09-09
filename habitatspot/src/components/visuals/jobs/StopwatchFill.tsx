"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { motion } from "motion/react";
import { useMode } from "@/components/mode/ModeProvider";
import { ClayDefs, useClayIds } from "@/components/visuals/svg/ClayDefs";

gsap.registerPlugin(ScrollTrigger);

/**
 * "Post a job in 60 seconds" stopwatch.
 * Inline SVG in the clay language: a cool-white disc inside a thick accent rim,
 * a small crown, a plain dial with no markers, one long hand and an empty ring
 * track. On the page the ring fill, the single 360 degree turn of the hand and
 * the 2 % settle play once, over 2.4 s, the moment the watch comes into view,
 * and then hold; it is never dragged by the scroll bar, so a reader who stops
 * with it mid-screen sees the whole sixty seconds run to the end rather than a
 * watch frozen part way round. In the gallery the same timeline runs on mount
 * and again on Replay. The number counts 60 -> 0 as real text. Reduced motion
 * shows the finished state.
 *
 * The hand is drawn around (0,0) inside a group translated to the dial centre, so the
 * rotation pivot is the SVG origin of that group — no bounding-box maths, no drift on replay.
 *
 * The shadow and the sheen come from the shared clay source, so this watch, the
 * hired badge and the employer illustration are lit the same way.
 */

const SWEEP_SECONDS = 2.4;
const CX = 256;
const CY = 284;
const TRACK_R = 148;
const DIAL_R = 132;
const TRACK_LEN = 2 * Math.PI * TRACK_R;

const spring = { type: "spring", stiffness: 400, damping: 30 } as const;

export function StopwatchFill({ demo = true, className = "" }: { demo?: boolean; className?: string }) {
  const { reducedMotion } = useMode();
  const root = useRef<HTMLDivElement>(null);
  const numberRef = useRef<HTMLSpanElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const [run, setRun] = useState(0);
  const [running, setRunning] = useState(false);
  const clay = useClayIds();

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

      // In the gallery it runs once on mount and again on Replay. On the page it
      // waits, wound back to sixty, until the watch is on the screen — then it
      // runs once to the end and holds. The trigger fires at once if the reader
      // has already scrolled past it.
      if (demo) {
        setRunning(true);
        return () => {
          tl.kill();
          if (tlRef.current === tl) tlRef.current = null;
        };
      }

      tl.pause(0);
      const st = ScrollTrigger.create({
        trigger: root.current,
        start: "top 80%",
        once: true,
        onEnter: () => {
          setRunning(true);
          tl.play();
        },
      });

      return () => {
        st.kill();
        tl.kill();
        if (tlRef.current === tl) tlRef.current = null;
      };
    },
    { scope: root, dependencies: [run, reducedMotion, demo] },
  );

  return (
    <div ref={root} className={`flex flex-col items-center gap-5 ${className}`}>
      {/* One label for the whole picture, so nothing reads out a bare "0 sec". */}
      <div
        role="img"
        aria-label="Stopwatch: posting a job takes about 60 seconds"
        className="relative w-[clamp(240px,72vw,420px)] [--hs-sheen:1] dark:[--hs-sheen:0.33]"
      >
        <svg viewBox="0 0 512 512" className="block h-auto w-full" aria-hidden="true">
          {/* Clay shading, from the one shared source: the same drop shadow and
              the same cream sheen the hired badge and the employer illustration
              use. The viewBox is 512, which is what those values are quoted for. */}
          <ClayDefs ids={clay} />

          <g data-hs-watch>
            {/* crown + shoulder */}
            <rect x="228" y="34" width="56" height="52" rx="18" fill="var(--hs-accent-2)" />
            <rect x="244" y="62" width="24" height="40" rx="8" fill="var(--hs-accent)" />
            <rect x="348" y="70" width="52" height="24" rx="12" transform="rotate(40 374 82)" fill="var(--hs-accent)" />

            {/* body: accent rim, cool-white disc, then the plain dial face */}
            <g filter={clay.url("shadow")}>
              <circle cx={CX} cy={CY} r="204" fill="var(--hs-accent)" />
            </g>
            <circle cx={CX} cy={CY} r="176" fill="var(--hs-ground)" />
            <circle cx={CX} cy={CY} r={DIAL_R} fill="var(--hs-ground-2)" />
            {/* The shared sheen at full strength on the light disc, pulled right
                back in dark so the highlight stays soft instead of glowing. */}
            <circle cx={CX} cy={CY} r="176" fill={clay.url("sheen")} style={{ opacity: "var(--hs-sheen)" }} />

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
        <div className="pointer-events-none absolute inset-x-0 top-[71%] flex justify-center" aria-hidden="true">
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
