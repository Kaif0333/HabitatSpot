import Link from "next/link";

import { Button } from "@/components/ui/button";
import { OWNER_COPY } from "@/components/sections/copy";
import { EmployerPostIllustration } from "@/components/visuals/jobs/EmployerPostIllustration";
import { modePath, modeRegistry, type Mode } from "@/features/mode-registry";
import { href } from "@/lib/href";

import { EMPLOYER_COPY } from "./copy";

/**
 * The last section: the other side of the market.
 *
 * Everything above this on the page is written for the person looking for
 * work. This one block is written for the person with the work, and it is the
 * only place on the page that asks for anything — so it is shaped like nothing
 * else here: a filled band, the ask at the start, the drawing at the end, and
 * the three plain facts running along the bottom of it.
 *
 * The heading, the paragraph and those three facts come from the shared
 * employer words used on the Stay and Buy pages too, so a change to what we
 * promise an owner lands on all three pages at once. The button's label comes
 * from the mode's own registry — "Post a job" — so the button here and the
 * button in the header can never disagree.
 */

/**
 * How the drawing is sized. Left to itself it takes a share of the screen's
 * width, which is wider than the inside of this card on a phone — the
 * briefcase used to run off the card's edge. So the drawing is told to fill
 * exactly the room it is given and no more: the card's content width on a
 * phone and a tablet, its own column from the large breakpoint, and never
 * wider than the size it was composed at. Its inner box, which carries that
 * share-of-the-screen width, is made to follow this one.
 */
const DRAWING_FIT = "w-full max-w-[560px] lg:ms-auto [&>div]:w-full";

export function ForEmployers({ mode, className = "" }: { mode: Mode; className?: string }) {
  const entry = modeRegistry(mode);
  const copy = OWNER_COPY[mode];

  return (
    <section aria-labelledby="jobs-employers" className={className}>
      <div className="rounded-hs-card bg-hs-accent-soft p-6 md:p-12">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.75fr)] lg:items-center lg:gap-16">
          <div className="flex flex-col gap-4">
            <p className="text-xs leading-[1.3] font-medium tracking-[0.08em] text-hs-accent-ink uppercase">
              {EMPLOYER_COPY.overline}
            </p>
            <h2
              id="jobs-employers"
              className="hs-display max-w-[18ch] text-[30px] leading-[1.08] font-semibold text-hs-ink md:text-[44px]"
            >
              {copy.heading}
            </h2>
            <p className="max-w-hs-prose text-lg leading-[1.5] text-hs-ink-2 md:text-xl">{copy.lead}</p>
            <p className="max-w-hs-prose text-base leading-[1.6] text-hs-ink-2">{EMPLOYER_COPY.aside}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button nativeButton={false} render={<Link href={modePath.post(mode)} />} size="touch">
                {entry.postLabel}
              </Button>
              <Button
                nativeButton={false}
                render={<Link href={href("/pricing")} />}
                variant="ghost"
                size="touch"
              >
                {copy.secondaryLabel}
              </Button>
            </div>
          </div>

          {/* The drawing starts the line under the words on a phone and a
              tablet, like everything else on the page, and sits at the end
              beside them once there is room for the two side by side. It is
              held to the room it is given (see DRAWING_FIT), so no part of it
              is ever cut by the card's edge or runs into the words. */}
          <div className="min-w-0">
            <EmployerPostIllustration demo={false} layout="16x9" className={DRAWING_FIT} />
          </div>
        </div>

        <ul className="mt-10 grid gap-6 border-t border-hs-line pt-8 md:grid-cols-3 md:gap-10">
          {copy.facts.map((fact) => (
            <li key={fact} className="text-base leading-[1.6] text-hs-ink">
              {fact}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default ForEmployers;
