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
 * above it is a tall column of steps beside a pinned phone, and this one is a
 * wide band with a single row running the full width. No page of ours uses one
 * section shape twice.
 *
 * Under reduced motion the stopwatch is simply shown finished.
 */

export function PostInSixtySeconds({ className = "" }: { className?: string }) {
  return (
    <section aria-labelledby="jobs-post-speed" className={`flex flex-col gap-10 md:gap-12 ${className}`}>
      {/* The claim, with the watch that measures it beside the words. */}
      <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:gap-16">
        <SectionHead
          overline={POST_COPY.overline}
          heading={POST_COPY.heading}
          lead={POST_COPY.lead}
          headingId="jobs-post-speed"
        />
        <div className="justify-self-start md:justify-self-end">
          <StopwatchFill demo={false} />
        </div>
      </div>

      {/* The five questions, one stride across the page. */}
      <ol className="grid gap-x-8 gap-y-0 md:grid-cols-5 md:gap-y-8">
        {POST_COPY.steps.map((step, index) => (
          <li
            key={step}
            className="flex flex-col gap-2 border-t border-hs-line py-5 md:py-0 md:pt-5"
          >
            <span className="hs-tabular font-mono text-sm text-hs-accent-ink">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="text-base leading-[1.5] text-balance text-hs-ink">{step}</span>
          </li>
        ))}
      </ol>

      <p className="max-w-hs-prose text-sm leading-[1.5] text-hs-muted">{POST_COPY.foot}</p>
    </section>
  );
}

export default PostInSixtySeconds;
