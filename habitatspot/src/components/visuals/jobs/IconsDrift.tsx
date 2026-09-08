"use client";

import { useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useMode } from "@/components/mode/ModeProvider";

gsap.registerPlugin(ScrollTrigger);

/**
 * Jobs hero: six clay icons floating around an empty headline slot.
 * Two nested layers per icon, so the motions never fight:
 *   outer = pointer parallax (GSAP quickTo, lerped, 6-12 px by depth)
 *   inner = scroll scrub     (ScrollTrigger, 4% of the viewport height and a
 *                             10 degree turn across the hero, half above and
 *                             half below the resting position)
 * There is no idle bobbing: scroll and pointer are the whole vocabulary.
 * The gallery demo wraps the scene in a small internal scroller so the scroll
 * layer can be seen without leaving the stage. Reduced motion = the mid layout,
 * which is exactly where the untransformed icons sit.
 */

type Icon = {
  /** The file in /assets/icons; see the stand-in note below. */
  name: string;
  /** What this icon will be once the Jobs icon set exists. */
  standsFor: string;
  left: number;
  top: number;
  depth: number;
  size: number;
  /** Which way this icon travels and turns on scroll. */
  dir: 1 | -1;
  /** One icon passes behind the headline on purpose. */
  behind?: boolean;
};

/**
 * STAND-INS. The Jobs icon set (headset, delivery box, laptop, wrench, chef hat,
 * shop bag) has not been generated yet, so the shared clay icons hold the
 * arrangement until those six files land. The positions, depths and sizes below
 * are the final reference arrangement from the Blueprint card — only the image
 * files change when the set arrives.
 */
const ICONS: Icon[] = [
  { name: "briefcase", standsFor: "headset", left: 20, top: 30, depth: 1.0, size: 96, dir: -1 },
  { name: "chat-bubble", standsFor: "delivery box", left: 28, top: 70, depth: 0.55, size: 72, dir: 1 },
  { name: "star", standsFor: "laptop", left: 40, top: 45, depth: 0.35, size: 56, dir: -1, behind: true },
  { name: "shield", standsFor: "wrench", left: 60, top: 60, depth: 0.8, size: 84, dir: 1 },
  { name: "bell", standsFor: "chef hat", left: 72, top: 30, depth: 0.5, size: 64, dir: -1 },
  { name: "key", standsFor: "shop bag", left: 85, top: 55, depth: 0.7, size: 76, dir: 1 },
];

/** Pointer parallax: 6 px for the flattest layer, 12 px for the nearest. */
const POINTER_BASE = 6;
const POINTER_RANGE = 6;
/** Scroll scrub: 4% of the viewport height, and 10 degrees, across the hero. */
const SCROLL_VH = 0.04;
const SCROLL_TURN = 10;

export function IconsDrift({
  demo = true,
  className = "",
  scroller,
}: {
  demo?: boolean;
  className?: string;
  /** Scroll container for the parallax layer; defaults to the window (or the demo scroller). */
  scroller?: HTMLElement | null;
}) {
  const { reducedMotion } = useMode();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = scene.current;
      if (!el || reducedMotion) return;

      const outers = gsap.utils.toArray<HTMLElement>("[data-hs-pointer]", el);
      const inners = gsap.utils.toArray<HTMLElement>("[data-hs-scroll]", el);

      // Pointer parallax: lerped via quickTo, deeper icons travel further.
      const movers = outers.map((node, i) => ({
        x: gsap.quickTo(node, "x", { duration: 0.7, ease: "power3.out" }),
        y: gsap.quickTo(node, "y", { duration: 0.7, ease: "power3.out" }),
        reach: POINTER_BASE + ICONS[i].depth * POINTER_RANGE,
      }));
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        const r = el.getBoundingClientRect();
        const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
        const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
        movers.forEach((m) => {
          m.x(nx * m.reach);
          m.y(ny * m.reach);
        });
      };
      const onLeave = () => {
        movers.forEach((m) => {
          m.x(0);
          m.y(0);
        });
      };
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerleave", onLeave);

      // Scroll scrub: half the travel above the resting spot and half below, so
      // the still layout (reduced motion, or the middle of the hero) is the mid
      // position the card asks for. Recomputed whenever ScrollTrigger refreshes,
      // because the travel is a share of the viewport height.
      const scrollEl = scroller ?? (demo ? scrollerRef.current : null) ?? undefined;
      const travel = (icon: Icon) => window.innerHeight * SCROLL_VH * icon.dir * (0.5 + icon.depth * 0.5);
      inners.forEach((node, i) => {
        const icon = ICONS[i];
        gsap.fromTo(
          node,
          { y: () => -travel(icon) / 2, rotation: (-SCROLL_TURN / 2) * icon.dir },
          {
            y: () => travel(icon) / 2,
            rotation: (SCROLL_TURN / 2) * icon.dir,
            ease: "none",
            scrollTrigger: {
              trigger: el,
              scroller: scrollEl,
              start: "top top",
              end: "bottom top",
              scrub: 0.6,
              invalidateOnRefresh: true,
            },
          },
        );
      });

      return () => {
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerleave", onLeave);
      };
    },
    { scope: scene, dependencies: [reducedMotion, demo, scroller] },
  );

  const sceneNode = (
    <div
      ref={scene}
      className="relative h-[min(60vw,420px)] w-full overflow-hidden [--hs-icon-shadow-near:color-mix(in_srgb,var(--hs-charcoal)_9%,transparent)] [--hs-icon-shadow-far:color-mix(in_srgb,var(--hs-charcoal)_16%,transparent)] dark:[--hs-icon-shadow-near:color-mix(in_srgb,var(--hs-charcoal)_28%,transparent)] dark:[--hs-icon-shadow-far:color-mix(in_srgb,var(--hs-charcoal)_18%,transparent)]"
    >
      {/* Empty headline slot: the real hero drops its <h1> here. One icon passes behind it. */}
      <div
        className="absolute left-1/2 top-1/2 z-[1] flex h-[34%] w-[46%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[22px] border border-dashed border-hs-line"
        aria-hidden="true"
      >
        <span className="text-xs font-medium uppercase tracking-[0.14em] text-hs-muted">Headline</span>
      </div>

      {ICONS.map((icon) => (
        <div
          key={icon.name}
          data-hs-pointer
          className={`absolute -translate-x-1/2 -translate-y-1/2 will-change-transform ${icon.behind ? "z-0" : "z-[2]"}`}
          style={{ left: `${icon.left}%`, top: `${icon.top}%`, width: icon.size }}
        >
          <div data-hs-scroll className="will-change-transform">
            <Image
              src={`/assets/icons/shared-icon-${icon.name}-512.webp`}
              alt=""
              width={icon.size}
              height={icon.size}
              sizes={`${icon.size}px`}
              draggable={false}
              className="size-full select-none"
              style={{
                filter: `drop-shadow(0 2px 2px var(--hs-icon-shadow-near)) drop-shadow(0 ${8 + icon.depth * 10}px ${10 + icon.depth * 10}px var(--hs-icon-shadow-far))`,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );

  if (!demo) return <div className={className}>{sceneNode}</div>;

  return (
    <div className={`flex w-full max-w-3xl flex-col gap-2 ${className}`}>
      <div
        ref={scrollerRef}
        tabIndex={0}
        aria-label="Job icons scroll demo; use the arrow keys to scroll"
        className="h-[min(60vw,420px)] w-full overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hs-accent-2 focus-visible:ring-offset-2 focus-visible:ring-offset-hs-ground overscroll-contain rounded-[var(--hs-radius-card)] [scrollbar-width:thin]"
        style={{ scrollbarColor: "var(--hs-line) transparent" }}
      >
        {sceneNode}
        <div className="grid h-[70%] place-items-center">
          <p className="text-xs text-hs-muted">Scroll inside this box to see the icons drift with the page.</p>
        </div>
      </div>
      <p className="text-center text-xs text-hs-muted">Move the mouse over the icons for the depth parallax.</p>
      <p className="text-center text-xs text-hs-muted">
        Stand-in icons: the six Jobs icons (headset, delivery box, laptop, wrench, chef hat, shop bag) are not generated yet.
      </p>
    </div>
  );
}

export default IconsDrift;
