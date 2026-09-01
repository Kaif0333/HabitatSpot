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
 * Three nested layers per icon so the motions never fight:
 *   outer  = pointer parallax (GSAP quickTo, lerped, per-icon depth, max 14 px)
 *   middle = scroll parallax   (ScrollTrigger scrub, +/-20 px, direction alternates)
 *   inner  = idle drift        (yoyo, 6-9 s, staggered start)
 * The gallery demo wraps the scene in a small internal scroller so the scroll layer
 * can be seen without leaving the stage. Reduced motion = static layout.
 */

type Icon = { name: string; left: number; top: number; depth: number; size: number; dur: number; rot: number };

const ICONS: Icon[] = [
  { name: "briefcase", left: 16, top: 26, depth: 1.0, size: 96, dur: 7.2, rot: -4 },
  { name: "chat-bubble", left: 24, top: 68, depth: 0.55, size: 72, dur: 8.6, rot: 3 },
  { name: "star", left: 40, top: 16, depth: 0.35, size: 56, dur: 6.4, rot: 6 },
  { name: "shield", left: 61, top: 72, depth: 0.8, size: 84, dur: 8.0, rot: -3 },
  { name: "bell", left: 74, top: 22, depth: 0.5, size: 64, dur: 6.9, rot: 5 },
  { name: "key", left: 84, top: 56, depth: 0.7, size: 76, dur: 7.6, rot: -6 },
];

const MAX_POINTER = 14;
const MAX_SCROLL = 20;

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
      const mids = gsap.utils.toArray<HTMLElement>("[data-hs-scroll]", el);
      const inners = gsap.utils.toArray<HTMLElement>("[data-hs-drift]", el);

      // Idle drift: each icon breathes on its own clock.
      inners.forEach((node, i) => {
        const icon = ICONS[i];
        gsap.to(node, {
          y: 10 + icon.depth * 6,
          rotation: icon.rot,
          duration: icon.dur,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
          delay: -i * 1.3,
        });
      });

      // Pointer parallax: lerped via quickTo, deeper icons travel further.
      const movers = outers.map((node, i) => ({
        x: gsap.quickTo(node, "x", { duration: 0.7, ease: "power3.out" }),
        y: gsap.quickTo(node, "y", { duration: 0.7, ease: "power3.out" }),
        depth: ICONS[i].depth,
      }));
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        const r = el.getBoundingClientRect();
        const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
        const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
        movers.forEach((m) => {
          m.x(nx * MAX_POINTER * m.depth);
          m.y(ny * MAX_POINTER * m.depth);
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

      // Scroll parallax: +/-20 px, scrubbed against the hero's own scroll.
      const scrollEl = scroller ?? (demo ? scrollerRef.current : null) ?? undefined;
      mids.forEach((node, i) => {
        const sign = i % 2 === 0 ? -1 : 1;
        gsap.fromTo(
          node,
          { y: 0 },
          {
            y: sign * MAX_SCROLL * (0.4 + ICONS[i].depth * 0.6),
            ease: "none",
            scrollTrigger: {
              trigger: el,
              scroller: scrollEl,
              start: "top top",
              end: "bottom top",
              scrub: 0.6,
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
    <div ref={scene} className="relative h-[min(60vw,420px)] w-full overflow-hidden">
      {/* Empty headline slot: the real hero drops its <h1> here. */}
      <div
        className="absolute left-1/2 top-1/2 flex h-[34%] w-[46%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[22px] border border-dashed border-hs-line"
        aria-hidden="true"
      >
        <span className="text-xs font-medium uppercase tracking-[0.14em] text-hs-muted">Headline</span>
      </div>

      {ICONS.map((icon) => (
        <div
          key={icon.name}
          data-hs-pointer
          className="absolute -translate-x-1/2 -translate-y-1/2 will-change-transform"
          style={{ left: `${icon.left}%`, top: `${icon.top}%`, width: icon.size }}
        >
          <div data-hs-scroll className="will-change-transform">
            <div data-hs-drift className="will-change-transform">
              <Image
                src={`/assets/icons/shared-icon-${icon.name}-256.webp`}
                alt=""
                width={icon.size}
                height={icon.size}
                draggable={false}
                className="size-full select-none"
                style={{
                  filter: `drop-shadow(0 2px 2px rgba(27,26,23,0.08)) drop-shadow(0 ${8 + icon.depth * 10}px ${10 + icon.depth * 10}px rgba(27,26,23,${0.12 + icon.depth * 0.08}))`,
                }}
              />
            </div>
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
        className="h-[min(60vw,420px)] w-full overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hs-accent-2 focus-visible:ring-offset-2 focus-visible:ring-offset-hs-ground overscroll-contain rounded-[24px] [scrollbar-width:thin]"
        style={{ scrollbarColor: "var(--hs-line) transparent" }}
      >
        {sceneNode}
        <div className="grid h-[70%] place-items-center">
          <p className="text-xs text-hs-muted">Scroll inside this box to see the icons drift with the page.</p>
        </div>
      </div>
      <p className="text-center text-xs text-hs-muted">Move the mouse over the icons for the depth parallax.</p>
    </div>
  );
}

export default IconsDrift;
