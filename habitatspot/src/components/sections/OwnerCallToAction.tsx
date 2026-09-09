import Link from "next/link";
import { Button } from "@/components/ui/button";
import { modePath, modeRegistry, type Mode } from "@/features/mode-registry";
import { href } from "@/lib/href";
import { OWNER_COPY } from "./copy";
import { Reveal } from "./Reveal";

/**
 * The band for the other side of the market — the owner, the seller, the
 * employer.
 *
 * Plain English: everything above this on a home page is written for the
 * person looking. This one section is written for the person with the room,
 * the land or the work, and it is the only place on the page that asks for
 * something. So it is shaped differently from every other section: a filled
 * band with the ask on one side and three plain facts on the other, rather
 * than another grid of cards.
 *
 * The words on the loud button are the mode's own — "Post a stay", "Post a
 * property", "Post a job" — read straight from the mode registry, so the
 * button on this band and the button in the header can never disagree.
 */

export type OwnerCallToActionProps = {
  mode: Mode;
  className?: string;
};

export function OwnerCallToAction({ mode, className = "" }: OwnerCallToActionProps) {
  const entry = modeRegistry(mode);
  const copy = OWNER_COPY[mode];
  const headingId = `post-${mode}`;

  return (
    <section aria-labelledby={headingId} className={className}>
      <Reveal stagger={false} className="rounded-hs-card border border-hs-line bg-hs-ground-2 p-6 md:p-12">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] lg:items-end lg:gap-16">
          <div className="flex flex-col gap-4">
            <h2
              id={headingId}
              className="hs-display max-w-[18ch] text-[30px] leading-[1.08] font-semibold text-hs-ink md:text-[44px]"
            >
              {copy.heading}
            </h2>
            <p className="max-w-hs-prose text-lg leading-[1.5] text-hs-ink-2 md:text-xl">{copy.lead}</p>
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

          <ul className="flex flex-col gap-4 border-t border-hs-line pt-6 lg:border-t-0 lg:border-s lg:pt-0 lg:ps-12">
            {copy.facts.map((fact) => (
              <li key={fact} className="text-base leading-[1.6] text-hs-ink-2">
                {fact}
              </li>
            ))}
          </ul>
        </div>
      </Reveal>
    </section>
  );
}
