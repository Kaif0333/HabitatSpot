import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { Mode } from "@/features/mode-registry";
import { href } from "@/lib/href";
import { SAFETY_COPY } from "./copy";

/**
 * The safety strip — "never pay before visiting", "never pay to get a job".
 *
 * Three deliberate decisions live in this file, and all three are the reason
 * it looks different from every other section on the page:
 *
 *  1. **It never moves.** No fade, no rise, no reveal on scroll. A warning
 *     that arrives late is a warning that was missed, so it is drawn in its
 *     finished state and stays there.
 *  2. **It is in the page the server sends.** No part of it waits for
 *     scripting, so it is readable with scripting switched off and it is the
 *     first thing a search engine or an answer engine reads about paying.
 *  3. **Its colour does not follow the mode.** Stay is warm, Buy is earth and
 *     Jobs is electric — but safety is the same blue in all three, because a
 *     warning that changes colour with the section teaches people to read the
 *     colour rather than the words.
 *
 * The scam scripts are named on purpose. A general "beware of fraud" line is
 * forgettable; the sentence somebody is about to be sent is not.
 */

export type SafetyStripProps = {
  mode: Mode;
  className?: string;
};

export function SafetyStrip({ mode, className = "" }: SafetyStripProps) {
  const copy = SAFETY_COPY[mode];
  const headingId = `safety-${mode}`;

  return (
    <section
      aria-labelledby={headingId}
      className={`rounded-hs-card bg-hs-info-soft p-6 md:p-10 ${className}`}
    >
      <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] md:gap-12">
        <div className="flex flex-col gap-4">
          <h2
            id={headingId}
            className="hs-display max-w-[16ch] text-[30px] leading-[1.08] font-semibold text-hs-info-ink md:text-[38px]"
          >
            {copy.heading}
          </h2>
          <p className="max-w-hs-prose text-lg leading-[1.5] text-hs-ink md:text-xl">{copy.body}</p>
          <div className="mt-2">
            <Button
              nativeButton={false}
              render={<Link href={href("/trust/report")} />}
              variant="outline"
              size="touch"
            >
              {copy.reportLabel}
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <h3 className="text-sm leading-[1.5] font-medium tracking-[0.08em] text-hs-info-ink uppercase">
            {copy.scriptsTitle}
          </h3>
          <ul className="flex flex-col gap-4">
            {copy.scripts.map((script) => (
              <li
                key={script}
                className="border-t border-hs-line pt-4 text-base leading-[1.6] text-hs-ink first:border-t-0 first:pt-0"
              >
                {script}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
