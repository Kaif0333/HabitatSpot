"use client";

import Link from "next/link";
import { useRef } from "react";

import { SectionHead } from "@/components/sections/SectionHead";
import { DocumentsFolder } from "@/components/visuals/svg/DocumentsFolder";
import { modePath, type Mode } from "@/features/mode-registry";
import { gsap, gsapTargetsIn, useSceneGSAP } from "@/lib/gsap";
import { MOTION_DISTANCE } from "@/lib/motion";
import { DOCUMENTS } from "./copy";

/**
 * Section 7 — "the papers, as the owner declares them".
 *
 * The folder is a Buy object with three raised tabs, and beside it the three
 * tabs are written out as real, readable text. They fan open one after another
 * as the section arrives — the folder being opened — and then they are still.
 *
 * Every tab carries the same three words: **owner-declared**. Not one of them
 * is a tick, a shield or a green circle, because a tick reads as "we checked
 * this" and we did not check it. Nothing is uploaded to us and nothing is held
 * by us; the seller says these papers exist, and we print that they said so.
 *
 * On a phone the folder is drawn smaller and sits close above the list, so
 * the section is the list with its object, not an object with a long gap
 * under it. From the tablet width up the folder takes a column of its own.
 */

/**
 * The gap between one tab and the next as they fan, in seconds.
 *
 * Sixty milliseconds is quicker than the everyday list rhythm the shared
 * sections use, and it is chosen rather than inherited: three tabs opening
 * should read as one gesture — a folder being opened — not as three separate
 * arrivals. It is a number of seconds handed to the animation library, which
 * is the one form of timing that does not belong in the stylesheet.
 */
const FAN_STAGGER = 0.06;

/** The stone edge each tab carries, in the folder's own locked palette. */
const TAB_EDGE = ["bg-hs-buy-olive", "bg-hs-buy-terracotta", "bg-hs-sage"] as const;

export function BuyDocumentsFan({ mode, headingId }: { mode: Mode; headingId: string }) {
  const host = useRef<HTMLElement>(null);

  useSceneGSAP(
    ({ tokens, still }) => {
      if (still) return;
      const tabs = gsapTargetsIn<HTMLElement>(host.current, "[data-hs-tab]");
      if (!tabs.length) return;

      gsap.fromTo(
        tabs,
        // Each tab starts a little below and a little behind the one in front,
        // turned a degree the way paper sits in a folder.
        { opacity: 0, y: MOTION_DISTANCE.md, rotate: -1.2 },
        {
          opacity: 1,
          y: 0,
          rotate: 0,
          duration: tokens.slow,
          ease: "power3.out",
          stagger: FAN_STAGGER,
          scrollTrigger: { trigger: host.current, start: "top 82%", once: true },
        },
      );
    },
    { scope: host },
  );

  return (
    <section aria-labelledby={headingId} ref={host} className="flex flex-col gap-8 md:gap-10">
      <SectionHead
        overline={DOCUMENTS.overline}
        heading={DOCUMENTS.heading}
        lead={DOCUMENTS.lead}
        headingId={headingId}
      />

      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-12">
        {/* The folder's artwork sits in the middle of its own square, so the
            square is kept small on a phone: a hand-sized object above the
            list, not a picture frame with a small thing in it. */}
        <div className="w-36 justify-self-start sm:w-44 md:w-full md:max-w-[15rem]">
          {/* Every tab on this folder is declared, which is the whole point of
              the picture: three tabs up, and not one tick among them. */}
          <DocumentsFolder declared={[true, true, true]} label={DOCUMENTS.heading} />
        </div>

        <ul className="flex flex-col gap-3">
          {DOCUMENTS.tabs.map((tab, i) => (
            <li
              key={tab.name}
              data-hs-tab
              className="flex items-stretch gap-4 overflow-hidden rounded-hs-card border border-hs-line bg-hs-surface shadow-hs-rest"
            >
              <span aria-hidden="true" className={`w-1.5 shrink-0 ${TAB_EDGE[i]}`} />
              <div className="flex flex-col gap-1.5 py-4 pe-5 md:py-5">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h3 className="hs-display text-[17px] leading-[1.3] font-semibold text-hs-ink md:text-[18px]">
                    {tab.name}
                  </h3>
                  <span className="text-[13px] leading-[1.45] tracking-[0.01em] text-hs-muted">
                    {DOCUMENTS.declared}
                  </span>
                </div>
                <p className="max-w-hs-prose text-[15px] leading-[1.6] text-hs-ink-2">{tab.note}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <p className="max-w-hs-prose text-base leading-[1.6] text-hs-muted">
        {DOCUMENTS.guideBefore}{" "}
        <Link
          href={modePath.guides(mode)}
          className="rounded-hs-bar font-medium text-hs-accent-ink underline underline-offset-4 focus-visible:hs-focus-ring"
        >
          {DOCUMENTS.guideLink}
        </Link>{" "}
        {DOCUMENTS.guideAfter}
      </p>
    </section>
  );
}
