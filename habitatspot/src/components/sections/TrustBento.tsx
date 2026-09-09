import { Badge } from "@/components/visuals/svg/Badges";
import type { Mode } from "@/features/mode-registry";
import { TRUST_COPY } from "./copy";
import { Reveal } from "./Reveal";
import { SectionHead } from "./SectionHead";

/**
 * The trust bento — four unequal panels saying what we check, what we do not,
 * and what we will never do.
 *
 * Plain English: this is the section that has to survive being read by
 * somebody who has been let down by a marketplace before. So it carries no
 * review scores, no counts we cannot prove and no stock badge. It carries the
 * two badges the site actually prints, the exact promise about contact
 * details, the exact promise about money, and a list of four things we never
 * do — written as plain refusals rather than as small print.
 *
 * The panels are deliberately different sizes. A trust section made of three
 * identical cards with a circle icon on top is the shape every template ships,
 * and it reads as decoration rather than as a position.
 */

export type TrustBentoProps = {
  mode: Mode;
  className?: string;
};

/** One panel. The border and the corner are the same on all four; the size is not. */
const PANEL =
  "flex h-full flex-col gap-3 rounded-hs-card border border-hs-line bg-hs-surface p-5 shadow-hs-rest md:p-8";

const PANEL_TITLE = "hs-display text-[20px] leading-[1.2] font-semibold text-hs-ink md:text-[22px]";
const PANEL_BODY = "text-base leading-[1.6] text-hs-ink-2";

export function TrustBento({ mode, className = "" }: TrustBentoProps) {
  const copy = TRUST_COPY[mode];
  const headingId = `trust-${mode}`;

  return (
    <section aria-labelledby={headingId} className={className}>
      <SectionHead overline={copy.overline} heading={copy.heading} headingId={headingId} />

      <Reveal as="ul" className="mt-8 grid gap-4 md:mt-10 md:gap-6 lg:grid-cols-3">
        <li className="lg:col-span-2">
          <div className={PANEL}>
            <h3 className={PANEL_TITLE}>{copy.declared.title}</h3>
            <p className={PANEL_BODY}>{copy.declared.body}</p>
            <p className="mt-auto flex flex-wrap items-center gap-3 pt-2">
              {copy.badges.map((kind) => (
                <Badge key={kind} kind={kind} />
              ))}
            </p>
          </div>
        </li>

        <li className="lg:row-span-2">
          <div className={PANEL}>
            <h3 className={PANEL_TITLE}>{copy.never.title}</h3>
            <ul className="flex flex-col gap-3">
              {copy.never.items.map((item) => (
                <li
                  key={item}
                  className="border-t border-hs-line pt-3 text-base leading-[1.6] text-hs-ink-2 first:border-t-0 first:pt-0"
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </li>

        <li>
          <div className={PANEL}>
            <h3 className={PANEL_TITLE}>{copy.masking.title}</h3>
            <p className={PANEL_BODY}>{copy.masking.body}</p>
          </div>
        </li>

        <li>
          <div className={PANEL}>
            <h3 className={PANEL_TITLE}>{copy.money.title}</h3>
            <p className={PANEL_BODY}>{copy.money.body}</p>
          </div>
        </li>
      </Reveal>
    </section>
  );
}
