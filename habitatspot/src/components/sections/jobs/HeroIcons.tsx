"use client";

import Image from "next/image";
import { useRef } from "react";
import { gsap, gsapTargetsIn, useSceneGSAP } from "@/lib/gsap";

/**
 * The nine Jobs objects that sit above and below the hero headline.
 *
 * Plain English, because this is a piece of decoration and decoration has to
 * justify itself:
 *
 *  - Nine clay objects, one for each kind of work the page is about — a
 *    headset, a delivery box, a laptop, a wrench, a chef's hat, a shop bag, a
 *    handshake, an identity card and the no-fee coin. They are the same files
 *    the rest of the Jobs pages use, drawn between 48 and 64 px across, at
 *    full strength, with air between them. Nothing is laid over them and
 *    nothing fades them: an object you can barely see is noise, not
 *    decoration.
 *  - **They never touch a word.** The objects live in two thin strips, one
 *    along the top edge of the hero card and one along the bottom, and the
 *    words are given more room from those edges than the strips take up. The
 *    strips are measured in pixels from the edge, not as a share of the
 *    card's height, so the same rule holds at every width: however tall the
 *    hero turns out, the text starts below the top strip and stops above the
 *    bottom one. The numbers are in `STRIP` below, next to the padding they
 *    are paired with.
 *  - Their outer edges line up on one rail, a few pixels in from the card's
 *    edge. The objects differ in size, so their centres differ, but the rail
 *    is one line — which is what makes nine different things read as one
 *    arrangement rather than a scatter.
 *  - They lean toward the mouse and nothing else. There is no idle bobbing,
 *    no floating and no glow. An object that moves on its own is asking to be
 *    looked at; an object that leans when you move is answering you. The lean
 *    is small enough that even at full stretch an object stays inside its
 *    strip and clear of the card's edge.
 *  - **The lean is worked out at most once a frame.** A pointer can fire
 *    dozens of events between two frames, and doing the arithmetic for nine
 *    objects on every one of them is how a page starts to feel heavy. The
 *    handler only remembers where the pointer is; one animation frame later
 *    the nine leans are set, and the browser draws once.
 *  - **It is switched off completely on a touch device.** There is no pointer
 *    to lean toward, and a finger dragging the page should not be spending
 *    battery on it. The layer is also only drawn from the large breakpoint
 *    up: on a phone and a tablet the hero is one picture beside a short
 *    column of words, and nine objects over it would be clutter.
 *  - Under reduced motion nothing is wired up at all and the objects rest
 *    exactly where the server drew them. Nothing is missing — the arrangement
 *    is the picture; the lean was only ever a reply.
 *
 * Where the layer sits in the pile. The hero backdrop brings a sheet of frost
 * with it, and that sheet has a stacking order of its own. This layer is
 * placed above it on purpose (and the stage boxes the backdrop's order in),
 * so the objects are drawn on the frost, never under it; the words are placed
 * above this layer in turn, so a word always wins over an object.
 */

/**
 * The strips, in pixels from the card's edge. Every object's outer edge rests
 * `air` px in from the edge; the biggest object is `maxSize` across; and the
 * furthest any object can lean is `maxLean`. So the deepest any object can
 * ever reach is air + maxSize + maxLean = 76 px, and at full lean toward the
 * edge the biggest object just meets it, never crossing it. The hero stage
 * gives its words 80 px of padding from the large breakpoint up (the size
 * this layer is drawn from), which is what keeps the two apart.
 */
const STRIP = { air: 6, maxSize: 64, maxLean: 6 } as const;

type FloatingIcon = {
  /** The file under /assets/icons, without the size or the extension. */
  name: string;
  /** Said out loud only in this file: the objects are decorative on the page. */
  standsFor: string;
  /** Which strip it sits in. */
  edge: "top" | "bottom";
  /** Where it sits along the strip, as a share of the card's width. */
  x: number;
  /** How near the front it is: the far ones lean 3 px, the near ones 6 px. */
  depth: number;
  /** Drawn size in pixels. Between 48 and STRIP.maxSize. */
  size: number;
};

const ICONS: readonly FloatingIcon[] = [
  // The top strip: four objects, over the small line and the headline.
  { name: "headset", standsFor: "telecalling and support", edge: "top", x: 6, depth: 1, size: 64 },
  { name: "wrench", standsFor: "skilled trades", edge: "top", x: 18, depth: 0.6, size: 52 },
  { name: "laptop", standsFor: "tech and office", edge: "top", x: 31, depth: 0.35, size: 48 },
  { name: "id-card", standsFor: "internships and first jobs", edge: "top", x: 45, depth: 0.45, size: 52 },
  // The bottom strip: five objects, under the paragraph and the link.
  { name: "shop-bag", standsFor: "retail", edge: "bottom", x: 6, depth: 0.75, size: 60 },
  { name: "delivery-box", standsFor: "delivery", edge: "bottom", x: 17, depth: 0.55, size: 56 },
  { name: "chef-hat", standsFor: "hospitality", edge: "bottom", x: 29, depth: 0.85, size: 64 },
  { name: "handshake", standsFor: "warehouse and labour", edge: "bottom", x: 41, depth: 0.5, size: 56 },
  { name: "no-fee-coin", standsFor: "the promise that a candidate never pays", edge: "bottom", x: 53, depth: 0.35, size: 48 },
];

/** How far the flattest object leans, and how much more the nearest one does. */
const LEAN_BASE = 3;
const LEAN_RANGE = STRIP.maxLean - LEAN_BASE;

/** Where an object's centre sits, measured from its edge of the card: on the rail, plus half of itself. */
const centreOf = (icon: FloatingIcon) => STRIP.air + icon.size / 2;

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
      data-hs-icons-layer
      className={`pointer-events-none absolute inset-0 z-[1] hidden lg:block ${className}`}
    >
      {ICONS.map((icon) => (
        // Two boxes, one job each. The outer one PLACES the object: centred on
        // its own centre line, pulled up by half its height from the top edge
        // or pushed down by half from the bottom one. The inner one is the
        // only thing the lean ever moves. They must stay separate: the
        // stylesheet's centring and the lean are both transforms, and one
        // element cannot carry both without the second wiping out the first —
        // which once threw every object thirty pixels off its spot on the
        // first movement of the pointer.
        <div
          key={icon.name}
          className={`absolute -translate-x-1/2 ${icon.edge === "top" ? "-translate-y-1/2" : "translate-y-1/2"}`}
          style={{
            insetInlineStart: `${icon.x}%`,
            ...(icon.edge === "top" ? { insetBlockStart: centreOf(icon) } : { insetBlockEnd: centreOf(icon) }),
            // Drawn at its full size, and only from the large breakpoint, so
            // there is no smaller version of it anywhere.
            width: icon.size,
          }}
        >
          <div
            data-hs-lean
            className="will-change-transform"
            style={{
              // The object's own shadows, deepening with how near it is, so the
              // clay stays crisp instead of being blurred into the background.
              filter: `drop-shadow(0 1px 1px color-mix(in srgb, var(--hs-charcoal) 9%, transparent)) drop-shadow(0 ${6 + icon.depth * 6}px ${8 + icon.depth * 8}px color-mix(in srgb, var(--hs-charcoal) 15%, transparent))`,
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
        </div>
      ))}
    </div>
  );
}

export default HeroIcons;
