"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";

import { SectionHead } from "@/components/sections/SectionHead";
import { gsap, gsapTargets, useSceneGSAP } from "@/lib/gsap";
import { LazyOnApproach } from "./LazyOnApproach";
import { COMPARE } from "./copy";

/**
 * Section 6 — "three plots side by side, at their real sizes".
 *
 * The three slabs are sized from real areas by the square-root rule: a plot
 * with four times the land is drawn exactly twice as wide and twice as deep,
 * which is what makes the picture worth trusting. The three areas used here —
 * 1,200, 2,400 and 4,800 square feet — are an example, and the page says so;
 * on a shortlist they are the plots the reader actually ticked.
 *
 * The one piece of movement: the row grows up out of the ground line as it
 * arrives, once, and then it is still. It grows from the ground rather than
 * fading in from nowhere because these are pieces of land, and land comes up
 * out of the ground. Reduced motion: the row is simply there, full size.
 */

const ComparePlotSlabs = dynamic(
  () => import("@/components/visuals/buy/ComparePlotSlabs").then((m) => m.ComparePlotSlabs),
  { ssr: false },
);

/** Three example plots, in the unit every Buy figure is stored in. */
const EXAMPLE_PLOTS = [
  { id: "a", name: "Plot A", sqft: 1200 },
  { id: "b", name: "Plot B", sqft: 2400 },
  { id: "c", name: "Plot C", sqft: 4800 },
];

/** How small the row starts before it grows into place. */
const GROW_FROM = 0.82;

export function BuyCompareSlabs({ headingId }: { headingId: string }) {
  const host = useRef<HTMLElement>(null);

  useSceneGSAP(
    ({ tokens, still }) => {
      const stage = host.current?.querySelector<HTMLElement>("[data-hs-grow]");
      if (!stage || still) return;

      const [target] = gsapTargets(stage);
      if (!target) return;

      gsap.fromTo(
        target,
        { opacity: 0, scale: GROW_FROM },
        {
          opacity: 1,
          scale: 1,
          duration: tokens.slow,
          ease: "power3.out",
          scrollTrigger: { trigger: host.current, start: "top 82%", once: true },
        },
      );
    },
    { scope: host },
  );

  return (
    <section aria-labelledby={headingId} ref={host} className="flex flex-col gap-8 md:gap-10">
      <SectionHead
        overline={COMPARE.overline}
        heading={COMPARE.heading}
        lead={COMPARE.lead}
        headingId={headingId}
      />

      <div className="flex flex-col gap-4">
        {/* The row grows out of the ground line, so the origin is the bottom. */}
        <div data-hs-grow className="origin-bottom">
          <LazyOnApproach minHeight={320}>
            <ComparePlotSlabs plots={EXAMPLE_PLOTS} />
          </LazyOnApproach>
        </div>
        <p className="text-[13px] leading-[1.45] text-hs-muted">{COMPARE.exampleNote}</p>
      </div>
    </section>
  );
}
