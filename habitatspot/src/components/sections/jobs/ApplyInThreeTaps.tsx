import { ApplyPhone } from "@/components/visuals/jobs/ApplyPhone";
import { SectionHead } from "@/components/sections/SectionHead";

import { APPLY_COPY } from "./copy";

/**
 * "Apply in three taps" — the three steps, and the phone that shows them.
 *
 * Plain English:
 *
 *  - This is an ordinary block of the page. It is as tall as what is in it,
 *    it scrolls past like everything else, and nothing about it holds the
 *    screen still. (An earlier version pinned the phone in the middle of the
 *    screen and let the scrollbar step it through the story. That left a
 *    screen of empty page on a laptop, and a block that takes over the
 *    scrolling is something this site does not do anywhere.)
 *  - The phone moves its story on by itself, on a clock, never from the
 *    scrollbar: the job card, then the confirm sheet, then the chat, each held
 *    for a couple of seconds. The three small labels under it — Apply, Send,
 *    Open chat — step it by hand and stop the clock, and the buttons drawn on
 *    the screen do the same.
 *  - **Everything inside the phone is the real thing.** The card, the confirm
 *    sheet, the chat bubble and the masked contact chip are the same pieces of
 *    the site a candidate meets when they tap Apply — drawn in the same code,
 *    with the same colours and the same rules. There is no picture of an
 *    interface anywhere on this page, because a picture of an interface is a
 *    promise nobody has to keep.
 *  - The three steps are written out beside the phone as ordinary text, so the
 *    section is complete for somebody who never waits for the phone, somebody
 *    reading it aloud, and somebody with scripting switched off.
 *  - Under reduced motion nothing plays by itself: the phone rests on the
 *    apply sheet, the labels still step it, and the words beside it say the
 *    rest.
 *
 * How the phone is sized. The drawing takes one height and works out its own
 * width from it (a true 9:16 screen inside the frame). Two things pull against
 * each other here: the buttons drawn on the screen must come out at least
 * 44 px tall, so they are honest tap targets, which wants the phone tall; and
 * the drawing pads its own sides for the pointer lean, which wants it narrow
 * enough for a phone-width column. So the height has a floor that keeps the
 * buttons tappable, a ceiling per screen size, and the column clips the
 * invisible side padding at its edge — never the phone itself.
 */

/**
 * The phone's height at each screen size. The 460 px floor is what makes a
 * screen button at least 44 px tall; the ceilings keep the drawing inside its
 * column beside the steps (tablet) and under about half the screen (desktop).
 */
const PHONE_HEIGHT =
  "[--apply-phone-height:clamp(460px,56svh,500px)] md:[--apply-phone-height:clamp(460px,52svh,480px)] lg:[--apply-phone-height:clamp(460px,56svh,560px)]";

export function ApplyInThreeTaps({ className = "" }: { className?: string }) {
  return (
    <section aria-labelledby="jobs-apply" className={className}>
      <div className="grid items-center gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] md:gap-12 lg:gap-16">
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
                className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-4 border-t border-hs-line py-4 first:border-t-0 first:pt-0"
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

          <p className="max-w-hs-prose border-t border-hs-line pt-4 text-sm leading-[1.5] text-hs-muted">
            {APPLY_COPY.foot}
          </p>
        </div>

        {/*
          The phone, on its own clock. The column clips sideways only: the
          drawing's pointer-lean padding may run past a narrow column, and
          that padding is invisible, but the page must never scroll sideways.
          The step labels the drawing puts under the phone are made a full
          44 px tall here, so they meet the tap-target rule on a phone.
        */}
        <div className={`overflow-x-clip ${PHONE_HEIGHT} [&_[role=tab]]:min-h-hs-tap`}>
          <ApplyPhone once height="var(--apply-phone-height)" />
        </div>
      </div>
    </section>
  );
}

export default ApplyInThreeTaps;
