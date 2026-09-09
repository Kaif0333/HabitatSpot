import { Reveal } from "@/components/sections/Reveal";
import { SectionHead } from "@/components/sections/SectionHead";

import { NEARBY } from "./copy";
import { NearbyMap } from "./NearbyMap";

/**
 * "Rooms near your campus, or near your work."
 *
 * Plain English: the one idea in this section is that distance on HabitatSpot
 * is measured to a place you actually go to, rather than described with the
 * words "prime location". The map is the picture of that idea; the three notes
 * beside it are the three facts a person should know before they trust a pin.
 *
 * The shape of this section is on purpose. The heading runs across the top,
 * and under it the three notes and the map sit side by side at about the same
 * height, so neither column is left with a screen of empty ground under it.
 * It is the only place on the page where a live picture sits beside a short
 * numbered argument, so it cannot be mistaken for the trust panels, the
 * category grid or the promise strip. On a phone the notes come first and the
 * map follows them, with its caption.
 */
export function StayNearby() {
  const headingId = "stay-nearby";

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-10 lg:gap-12">
      <SectionHead
        overline={NEARBY.overline}
        heading={NEARBY.heading}
        lead={NEARBY.lead}
        headingId={headingId}
      />

      <div className="grid gap-10 lg:grid-cols-2 lg:items-start lg:gap-16">
        <Reveal as="ul" className="flex flex-col gap-6">
          {NEARBY.points.map((point) => (
            <li key={point.title} className="flex flex-col gap-2 border-t border-hs-line pt-5">
              <h3 className="hs-display text-[19px] leading-[1.25] font-semibold text-hs-ink">
                {point.title}
              </h3>
              <p className="max-w-hs-prose text-base leading-[1.6] text-hs-ink-2">{point.body}</p>
            </li>
          ))}
        </Reveal>

        <div className="flex flex-col gap-3">
          <NearbyMap />
          <p className="text-[13px] leading-[1.45] tracking-[0.01em] text-hs-muted">{NEARBY.mapNote}</p>
        </div>
      </div>
    </section>
  );
}

export default StayNearby;
