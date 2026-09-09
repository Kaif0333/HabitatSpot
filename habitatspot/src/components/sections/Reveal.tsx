"use client";

import { useRef, type ReactNode } from "react";
import { gsap, gsapTargets, useSceneGSAP } from "@/lib/gsap";
import { MOTION_DISTANCE } from "@/lib/motion";

/**
 * The one piece of movement the shared marketing sections are allowed.
 *
 * Plain English, because this is the file where a founder would ask "why does
 * this bit move?":
 *
 *  - Each direct child of this wrapper rises a short distance and fades in as
 *    it comes up the screen, one shortly after the other. That is the "fade
 *    up" and "stagger" movement from the motion sheet, and the distance and
 *    the speed are read from the design tokens — there is not a number typed
 *    into this file.
 *  - Anything ALREADY on the screen when the page settles is not animated at
 *    all. It is simply there. Making the top of a page fade in after it has
 *    already been painted is the tell of a template, and it makes the page
 *    feel slower than it is.
 *  - The words are in the page the server sent. This wrapper only changes how
 *    they arrive, so the page reads perfectly with scripting switched off, and
 *    a search engine sees every sentence.
 *  - With "reduce motion" switched on, nothing moves. Nothing is missing
 *    either: the section is drawn in its finished position from the start.
 *
 * It is deliberately not used for the safety strip or the promise strip. A
 * promise that fades in is a promise somebody can scroll past before it
 * arrives, so those two are always simply on the page.
 */

/**
 * How far up the screen a block has to be before it is treated as "already
 * read". The same fraction is used for the scroll trigger, so a block is
 * either animated on the way in or not animated at all — never both.
 */
const ENTER_AT = 85;

export type RevealProps = {
  children: ReactNode;
  /** Classes for the wrapper. It is a plain box: give it the layout you want. */
  className?: string;
  /**
   * Let the children arrive one after another rather than together. Off for a
   * group where an order would imply a ranking that does not exist.
   */
  stagger?: boolean;
  /**
   * The wrapper's tag. Use `ul` when the children are a real list, so a screen
   * reader announces how many there are; the list items are then the things
   * that move.
   */
  as?: "div" | "ul";
};

export function Reveal({ children, className = "", stagger = true, as = "div" }: RevealProps) {
  // One ref that works for either tag, so the scene can be scoped to it.
  const root = useRef<HTMLElement | null>(null);
  const Tag = as;

  useSceneGSAP(
    ({ tokens, still }) => {
      const host = root.current;
      if (!host || still) return;

      // Already on the screen? Then it has been read. Leave it exactly as the
      // server drew it.
      const top = host.getBoundingClientRect().top;
      if (top <= window.innerHeight * (ENTER_AT / 100)) return;

      const items = gsapTargets(Array.from(host.children) as HTMLElement[]);
      if (!items.length) return;

      gsap.fromTo(
        items,
        { opacity: 0, y: MOTION_DISTANCE.md },
        {
          opacity: 1,
          y: 0,
          duration: tokens.slow,
          ease: "power3.out",
          stagger: stagger ? tokens.stagger : 0,
          scrollTrigger: { trigger: host, start: `top ${ENTER_AT}%`, once: true },
        },
      );
    },
    { scope: root, dependencies: [stagger] },
  );

  return (
    <Tag
      ref={(element: HTMLElement | null) => {
        root.current = element;
      }}
      className={className}
    >
      {children}
    </Tag>
  );
}
