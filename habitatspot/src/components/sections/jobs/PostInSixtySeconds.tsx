import { StopwatchFill } from "@/components/visuals/jobs/StopwatchFill";
import { SectionHead } from "@/components/sections/SectionHead";

import { POST_COPY } from "./copy";

/**
 * "Post a job in 60 seconds" — the promise, and the five questions that make
 * it true.
 *
 * Plain English: the stopwatch is drawn in code and its ring fills from empty
 * to full as this section passes up the screen, while the number counts sixty
 * down to nought. Scroll back up and it empties again — it follows the
 * scrollbar rather than playing a little film of its own.
 *
 * The important part is not the drawing, it is the row underneath it. A claim
 * about time is worth nothing unless somebody can check it, so the five things
 * the posting flow actually asks are printed here, in the order it asks them,
 * laid out as one stride across the page: five stops, five hairlines, no
 * hierarchy between them. If the flow ever grows a sixth question this row
 * grows with it and the headline has to change — which is the point of writing
 * it down.
 *
 * The shape is deliberately unlike anything else on this page: the section
 * above it is a column of steps beside a phone, and this one is a wide band
 * with a single row running the full width. No page of ours uses one section
 * shape twice.
 *
 * The overline is the first thing this section shows, at every width. The
 * words sit at the top of their row with the watch beside them, rather than
 * being centred against it: the watch is taller than the three lines it sits
 * next to, and centring them would open a blank block above the overline.
 *
 * Narrower screens get the same thing in less room. A tablet has the stride
 * as three stops and then two, because five across a tablet wraps every
 * question into a tall little column. A phone has a short list — number and
 * question on one line each — and the watch held to the one small size every
 * section illustration on this site takes on a phone, so the section says the
 * same thing in about half the height.
 *
 * Under reduced motion the stopwatch is simply shown finished.
 */

/**
 * The watch draws itself at a size taken from the screen's width, which is
 * right for a wide screen and too big beside a phone-width column. This is the
 * one thing the section overrides: a ceiling on the drawing's width — 160 px
 * on a phone (the one phone size for every section illustration on the site),
 * 280 px on a tablet and 320 px from the large breakpoint.
 */
const WATCH_SIZE =
  "[&_[role=img]]:max-w-[160px] sm:[&_[role=img]]:max-w-[280px] lg:[&_[role=img]]:max-w-[320px]";

export function PostInSixtySeconds({ className = "" }: { className?: string }) {
  return (
    <section aria-labelledby="jobs-post-speed" className={`flex flex-col gap-8 md:gap-12 ${className}`}>
      {/* The claim, with the watch that measures it beside the words. The
          words are pinned to the top of the row, so the overline is the
          first thing on the screen and nothing blank sits above it. */}
      <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-start md:gap-16">
        <SectionHead
          overline={POST_COPY.overline}
          heading={POST_COPY.heading}
          lead={POST_COPY.lead}
          headingId="jobs-post-speed"
        />
        <div className={`justify-self-start md:justify-self-end ${WATCH_SIZE}`}>
          <StopwatchFill demo={false} />
        </div>
      </div>

      {/* The five questions: a short list on a phone, three and then two on a
          tablet, and one stride across the page from the large breakpoint. */}
      <ol className="grid gap-x-8 gap-y-0 md:grid-cols-3 md:gap-y-8 lg:grid-cols-5">
        {POST_COPY.steps.map((step, index) => (
          <li
            key={step}
            className="grid grid-cols-[2.25rem_minmax(0,1fr)] items-baseline gap-x-4 border-t border-hs-line py-4 md:flex md:flex-col md:items-start md:gap-2 md:py-0 md:pt-5"
          >
            <span className="hs-tabular font-mono text-sm text-hs-accent-ink">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="text-base leading-[1.5] text-hs-ink md:text-balance">{step}</span>
          </li>
        ))}
      </ol>

      <p className="max-w-hs-prose text-sm leading-[1.5] text-hs-muted">{POST_COPY.foot}</p>
    </section>
  );
}

export default PostInSixtySeconds;
