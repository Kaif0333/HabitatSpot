"use client";

import { useState } from "react";

import { ApplyPhone } from "@/components/visuals/jobs/ApplyPhone";
import { SectionHead } from "@/components/sections/SectionHead";

import { APPLY_COPY } from "./copy";

/**
 * "Apply in three taps" — the section where the phone holds still and the
 * story moves.
 *
 * Plain English:
 *
 *  - The whole section is pinned: it stops in the middle of the screen and
 *    stays there while you scroll on, and your scrolling is what steps the
 *    phone from the job card, to the confirm sheet, to the chat. Roughly two
 *    screens of scrolling covers the three steps, and then the page carries on
 *    normally. The pin is created by the approved phone drawing itself; this
 *    section only tells it which block to hold still.
 *  - **Everything inside the phone is the real thing.** The card, the confirm
 *    sheet, the chat bubble and the masked contact chip are the same pieces of
 *    the site a candidate meets when they tap Apply — drawn in the same code,
 *    with the same colours and the same rules. There is no picture of an
 *    interface anywhere on this page, because a picture of an interface is a
 *    promise nobody has to keep.
 *  - The three steps are written out beside the phone as ordinary text, so the
 *    section is complete for somebody who never scrolls through it, somebody
 *    reading it aloud, and somebody with scripting switched off.
 *  - Under reduced motion nothing is pinned and nothing steps by itself: the
 *    phone rests on the apply sheet, and the words beside it say the rest.
 */

export function ApplyInThreeTaps({ className = "" }: { className?: string }) {
  // The phone pins this block, so it needs the element itself rather than a
  // ref that is still empty on the first drawing.
  const [stage, setStage] = useState<HTMLElement | null>(null);

  return (
    <section
      ref={setStage}
      aria-labelledby="jobs-apply"
      className={`flex min-h-[100svh] flex-col justify-center py-8 ${className}`}
    >
      <div className="grid items-center gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] md:gap-16">
        <div className="flex flex-col gap-8">
          <SectionHead
            overline={APPLY_COPY.overline}
            heading={APPLY_COPY.heading}
            lead={APPLY_COPY.lead}
            headingId="jobs-apply"
          />

          <ol className="flex flex-col">
            {APPLY_COPY.steps.map((step, index) => (
              <li
                key={step.title}
                className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-4 border-t border-hs-line py-5 first:border-t-0 first:pt-0"
              >
                <span className="hs-tabular pt-0.5 font-mono text-sm text-hs-accent-ink">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="flex flex-col gap-1">
                  <span className="text-base leading-[1.5] font-semibold text-hs-ink">{step.title}</span>
                  <span className="text-base leading-[1.6] text-hs-ink-2">{step.body}</span>
                </span>
              </li>
            ))}
          </ol>

          <p className="max-w-hs-prose border-t border-hs-line pt-5 text-sm leading-[1.5] text-hs-muted">
            {APPLY_COPY.foot}
          </p>
        </div>

        <div className="flex justify-center">
          <ApplyPhone demo={false} pinTarget={stage} height="min(62svh, 620px)" />
        </div>
      </div>
    </section>
  );
}

export default ApplyInThreeTaps;
