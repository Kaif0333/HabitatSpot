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
 * How it is held in place, and why it is done this way. The object is pinned
 * beside the reading column while the three lengths scroll past it, using the
 * browser's own "stick to the top" behaviour rather than a second animation
 * tool. Two reasons: the object already owns its own scroll animation, and one
 * element is only ever driven by one tool; and the browser's own sticking is
 * far cheaper on a phone than lifting the section out of the page and holding
 * it there in code. Below the large breakpoint nothing sticks — the object sits
 * above the words and plays through once as it comes into view.
 *
 * The three lengths are given real room to scroll through, so the object is
 * held beside them for about a screen and a half. That is the pin.
 */
export function StayDuration() {
  const headingId = "stay-duration";

  return (
    <section aria-labelledby={headingId}>
      <SectionHead
        overline={DURATION.overline}
        heading={DURATION.heading}
        lead={DURATION.lead}
        headingId={headingId}
      />

      <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-16">
        {/* The object. It sticks below the header while the lengths pass it.
            The marker is there so the browser test can prove it is genuinely
            held in place, rather than us saying that it is. */}
        <div
          data-duration-pin
          className="lg:sticky lg:top-[calc(var(--hs-bar-top)+3rem)] lg:self-start"
        >
          <DurationObject />
        </div>

        {/* The three lengths, each given enough of the screen that the object
            beside them is genuinely held in place while they pass. */}
        <ul className="flex flex-col gap-10 lg:gap-0">
          {DURATION.lengths.map((length) => (
            <li
              key={length.term}
              className="flex flex-col justify-center gap-3 border-s border-hs-line ps-6 lg:min-h-[46svh]"
            >
              <h3 className="hs-display text-[22px] leading-[1.2] font-semibold text-hs-ink md:text-[28px]">
                {length.term}
              </h3>
              <p className="max-w-hs-prose text-base leading-[1.6] text-hs-ink-2 md:text-lg">
                {length.body}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default StayDuration;
