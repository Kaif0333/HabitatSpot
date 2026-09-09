import { Reveal } from "@/components/sections/Reveal";
import { SectionHead } from "@/components/sections/SectionHead";

import { DURATION } from "./copy";
import { DurationObject } from "./DurationObject";

/**
 * "One night, or one year."
 *
 * Plain English: the one idea here is that the same room can be taken for a
 * night, a month or a year, and the object beside the words says it without a
 * sentence — a crescent moon becomes a calendar tile, then a fanned stack of
 * twelve months.
 *
 * The shape of the section, and why. Under the heading there is one row: the
 * object at the start, and the three lengths beside it as three equal columns,
 * each opening with a hairline and its own small heading. Nothing is held in
 * place and nothing is given more of the screen than it needs, so the whole
 * section fits on one laptop screen and reads in one look. On a phone the
 * object is smaller and the three lengths stack under it. On a tablet the
 * object is left out altogether: there it would sit alone, centred, above
 * the three columns — an orphan row that belongs to neither the heading nor
 * the list — so the three lengths take the row on their own.
 */
export function StayDuration() {
  const headingId = "stay-duration";

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-10 lg:gap-12">
      <SectionHead
        overline={DURATION.overline}
        heading={DURATION.heading}
        lead={DURATION.lead}
        headingId={headingId}
      />

      <div className="grid gap-10 lg:grid-cols-[16.25rem_minmax(0,1fr)] lg:items-start lg:gap-16">
        <DurationObject />

        {/* The three lengths. A real list, so a screen reader says there are
            three; they arrive one after another as the row comes up the screen. */}
        <Reveal as="ul" className="grid gap-8 md:grid-cols-3 md:gap-6 lg:gap-8">
          {DURATION.lengths.map((length) => (
            <li key={length.term} className="flex flex-col gap-3 border-t border-hs-line pt-5">
              <h3 className="hs-display text-[22px] leading-[1.2] font-semibold text-hs-ink lg:text-[28px]">
                {length.term}
              </h3>
              <p className="max-w-hs-prose text-base leading-[1.6] text-hs-ink-2">{length.body}</p>
            </li>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

export default StayDuration;
