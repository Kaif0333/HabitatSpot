"use client";

import Image from "next/image";
import { useRef } from "react";
import { gsap, gsapTargetsIn, useSceneGSAP } from "@/lib/gsap";

/**
 * The nine Jobs objects that float around the hero headline.
 *
 * Plain English, because this is a piece of decoration and decoration has to
 * justify itself:
 *
 *  - Nine clay objects, one for each kind of work the page is about — a
 *    headset, a delivery box, a laptop, a wrench, a chef's hat, a shop bag, a
 *    handshake, an identity card and the no-fee coin. They are the same files
 *    the rest of the Jobs pages use, at their large size.
 *  - They lean toward the mouse and nothing else. There is no idle bobbing, no
 *    floating and no glow. An object that moves on its own is asking to be
 *    looked at; an object that leans when you move is answering you.
 *  - **The lean is worked out at most once a frame.** A pointer can fire
 *    dozens of events between two frames, and doing the arithmetic for nine
 *    objects on every one of them is how a page starts to feel heavy. The
 *    handler only remembers where the pointer is; one animation frame later
 *    the nine leans are set, and the browser draws once.
 *  - **It is switched off completely on a touch device.** There is no pointer
 *    to lean toward, and a finger dragging the page should not be spending
 *    battery on it. The layer is also only drawn from the medium breakpoint
 *    up: on a phone the hero is one tall still photograph and nine objects
 *    scattered over it would be noise.
 *  - Under reduced motion nothing is wired up at all and the objects rest
 *    exactly where the server drew them. Nothing is missing — the arrangement
 *    is the picture; the lean was only ever a reply.
 *
 * The objects sit in the top and bottom strips of the copy column, never
 * across the headline itself, so the words are legible at every width without
 * anything being faded out to make room.
 */

type FloatingIcon = {
  /** The file under /assets/icons, without the size or the extension. */
  name: string;
  /** Said out loud only in this file: the objects are decorative on the page. */
  standsFor: string;
  /** Where it sits in the layer, as a share of the layer's width and height. */
  x: number;
  y: number;
  /** How near the front it is: the far ones lean 6 px, the near ones 12 px. */
  depth: number;
  /** Drawn size in pixels at the large breakpoint. */
  size: number;
};

const ICONS: readonly FloatingIcon[] = [
  { name: "headset", standsFor: "telecalling and support", x: 4, y: 11, depth: 1, size: 84 },
  { name: "wrench", standsFor: "skilled trades", x: 17, y: 4, depth: 0.6, size: 56 },
  { name: "laptop", standsFor: "tech and office", x: 30, y: 12, depth: 0.35, size: 52 },
  { name: "id-card", standsFor: "internships and first jobs", x: 42, y: 5, depth: 0.45, size: 54 },
  { name: "shop-bag", standsFor: "retail", x: 2, y: 84, depth: 0.75, size: 68 },
  { name: "delivery-box", standsFor: "delivery", x: 15, y: 93, depth: 0.55, size: 60 },
  { name: "chef-hat", standsFor: "hospitality", x: 28, y: 86, depth: 0.85, size: 74 },
  { name: "handshake", standsFor: "warehouse and labour", x: 41, y: 94, depth: 0.5, size: 58 },
  { name: "no-fee-coin", standsFor: "the promise that a candidate never pays", x: 49, y: 78, depth: 0.35, size: 46 },
];

/** How far the flattest object leans, and how much more the nearest one does. */
const LEAN_BASE = 6;
const LEAN_RANGE = 6;

export function HeroIcons({ className = "" }: { className?: string }) {
  const layer = useRef<HTMLDivElement>(null);

  useSceneGSAP(
    ({ still }) => {
      const host = layer.current;
      if (!host || still) return;

      // A device with no fine pointer has nothing to lean toward. Nothing is
      // attached at all — not a listener, not a tween, not a frame.
      if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

      // Claimed for GSAP, which is how the house rule "one tool per element"
      // is enforced: if anything else were already animating these, this
      // would say so out loud while the page is being built.
      const nodes = gsapTargetsIn<HTMLElement>(host, "[data-hs-lean]");
      if (nodes.length === 0) return;

      // quickTo reuses one tween per property instead of making a new one on
      // every pointer event, which is what keeps this cheap with nine objects.
      const movers = nodes.map((node, index) => ({
        x: gsap.quickTo(node, "x", { duration: 0.7, ease: "power3.out" }),
        y: gsap.quickTo(node, "y", { duration: 0.7, ease: "power3.out" }),
        reach: LEAN_BASE + (ICONS[index]?.depth ?? 0.5) * LEAN_RANGE,
      }));

      // The pointer handler does no arithmetic and touches no element: it only
      // writes down where the pointer was. One frame later, one pass, one draw.
      let pointerX = 0;
      let pointerY = 0;
      let frame = 0;

      const apply = () => {
        frame = 0;
        const box = host.getBoundingClientRect();
        if (box.width === 0 || box.height === 0) return;
        const nx = ((pointerX - box.left) / box.width - 0.5) * 2;
        const ny = ((pointerY - box.top) / box.height - 0.5) * 2;
        for (const mover of movers) {
          mover.x(nx * mover.reach);
          mover.y(ny * mover.reach);
        }
      };

      const onMove = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        pointerX = event.clientX;
        pointerY = event.clientY;
        if (frame === 0) frame = requestAnimationFrame(apply);
      };

      const onLeave = () => {
        if (frame !== 0) {
          cancelAnimationFrame(frame);
          frame = 0;
        }
        for (const mover of movers) {
          mover.x(0);
          mover.y(0);
        }
      };

      // The whole hero is the surface, not each object: an object leans when
      // the pointer crosses the section, which is what makes it feel like one
      // scene rather than nine hover targets.
      const surface = host.parentElement ?? host;
      surface.addEventListener("pointermove", onMove);
      surface.addEventListener("pointerleave", onLeave);

      return () => {
        surface.removeEventListener("pointermove", onMove);
        surface.removeEventListener("pointerleave", onLeave);
        if (frame !== 0) cancelAnimationFrame(frame);
      };
    },
    { scope: layer },
  );

  return (
    <div
      ref={layer}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 hidden md:block ${className}`}
    >
      {ICONS.map((icon) => (
        <div
          key={icon.name}
          data-hs-lean
          className="absolute -translate-x-1/2 -translate-y-1/2 will-change-transform"
          style={{
            insetInlineStart: `${icon.x}%`,
            top: `${icon.y}%`,
            width: `clamp(${Math.round(icon.size * 0.62)}px, ${(icon.size / 14).toFixed(1)}vw, ${icon.size}px)`,
            // Drawn shadows, deepening with how near the object is, so the
            // clay stays crisp instead of being blurred into the background.
            filter: `drop-shadow(0 2px 2px color-mix(in srgb, var(--hs-charcoal) 9%, transparent)) drop-shadow(0 ${8 + icon.depth * 10}px ${10 + icon.depth * 10}px color-mix(in srgb, var(--hs-charcoal) 15%, transparent))`,
          }}
        >
          <Image
            src={`/assets/icons/jobs-icon-${icon.name}-512.webp`}
            alt=""
            width={icon.size}
            height={icon.size}
            sizes={`${icon.size}px`}
            draggable={false}
            className="h-auto w-full select-none"
          />
        </div>
      ))}
    </div>
  );
}

export default HeroIcons;
