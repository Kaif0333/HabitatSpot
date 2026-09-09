import { Badge, RoundBadge } from "@/components/visuals/svg/Badges";
import { SectionHead } from "@/components/sections/SectionHead";

import { HIRED_COPY } from "./copy";

/**
 * "Hired here" — the one badge on this site that is earned.
 *
 * Plain English, because this section is a promise about honesty and it would
 * be the easiest one on the page to cheat:
 *
 *  - There is **no number anywhere in this section**. Not an example count,
 *    not a "1,200 hires" line, not a fake employer. The badge appears on a
 *    real employer only once a real candidate has confirmed a real hire, and
 *    until that has happened there is nothing here to count. Printing an
 *    invented figure to make the section look fuller would break the exact
 *    promise the section is making.
 *  - The badge shown is the real component, in both the shapes it ships in —
 *    the disc that sits on an employer's page and the small pill that sits on
 *    a job card — so what you see here is what you will see there.
 *  - The three lines underneath say what earns it, what it does not mean, and
 *    where it turns up. The middle one matters most: it is the sentence that
 *    stops a badge being read as a background check.
 */

export function HiredHere({ className = "" }: { className?: string }) {
  return (
    <section aria-labelledby="jobs-hired" className={className}>
      <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,0.7fr)] md:gap-16">
        <div className="flex flex-col gap-8">
          <SectionHead
            overline={HIRED_COPY.overline}
            heading={HIRED_COPY.heading}
            lead={HIRED_COPY.lead}
            headingId="jobs-hired"
          />

          <dl className="flex flex-col">
            {HIRED_COPY.lines.map((line) => (
              <div key={line.title} className="border-t border-hs-line py-5 last:pb-0">
                <dt className="text-sm leading-[1.5] font-medium tracking-[0.08em] text-hs-muted uppercase">
                  {line.title}
                </dt>
                <dd className="mt-2 max-w-hs-prose text-base leading-[1.6] text-hs-ink-2">{line.body}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* The badge itself, at the two sizes it is really used at. On a phone
            the disc and the words sit side by side, so the card is a short
            row rather than a tall box; from the medium breakpoint the card
            stands beside the text as a column, held to a modest width and
            set at the end of the row — it holds a disc, one sentence and a
            pill, and a card the full width of its column was mostly empty. */}
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-5 self-center rounded-hs-card border border-hs-line bg-hs-surface p-6 md:flex md:w-full md:max-w-md md:flex-col md:items-start md:justify-self-end md:gap-6 md:p-8">
          <RoundBadge kind="hired" size={96} label={HIRED_COPY.badgeAlt} />
          <div className="flex flex-col items-start gap-3">
            <p className="text-sm leading-[1.5] text-hs-muted">
              On an employer&rsquo;s page it is a disc. On a job card it is this:
            </p>
            <Badge kind="hired" />
          </div>
        </div>
      </div>
    </section>
  );
}

export default HiredHere;
