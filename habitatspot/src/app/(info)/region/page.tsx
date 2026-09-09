import type { Metadata } from "next";
import { Suspense } from "react";

import { privatePageMetadata } from "@/server/seo";
import { RegionForm } from "@/features/region/RegionForm";
import { REGION_LEAD, REGION_TITLE } from "@/features/region/copy";
import { idleRegionState } from "@/features/region/formState";
import { readVisitorRegion } from "@/features/region/visitor.server";

/**
 * The region sheet, as a page anybody can be sent straight to.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * Three things worth knowing about this address.
 *
 *  1. **It exists so support can end an argument in one link.** "Your prices
 *     are in the wrong currency" is answered with one address — the same four
 *     questions the globe in the header opens — rather than with "tap the icon
 *     at the top right, then…". It is also where the header control goes for
 *     anybody whose browser is not running our scripts.
 *  2. **It is not for search engines.** It is a control panel, not a page with
 *     anything to say, so it asks not to be listed — from the same one place
 *     every other page asks, which is what keeps `robots.txt` and the page
 *     itself from ever disagreeing.
 *  3. **The frame is drawn before anything is looked up.** The heading and the
 *     explanation are the same for everybody, so they are prepared ahead of
 *     time and appear at once. Only the four filled-in boxes wait on this one
 *     visitor's cookies, and they arrive under a shape of exactly their own
 *     height, so nothing on the page moves when they land.
 * ─────────────────────────────────────────────────────────────────────────────
 */
export const metadata: Metadata = privatePageMetadata({
  title: "Country, currency and units",
  description:
    "Set the country, the currency prices are shown in, whether land is measured in square feet or square metres, and the language.",
  path: "/region",
});

export default function Page() {
  return (
    <article className="flex max-w-hs-prose flex-col gap-10">
      <header className="flex flex-col gap-4">
        <p className="text-xs font-medium tracking-[0.08em] text-hs-accent-ink uppercase">Region</p>
        <h1 className="hs-display text-[30px] leading-[1.08] font-semibold text-balance md:text-[44px]">
          {REGION_TITLE}
        </h1>
        <p className="text-lg leading-relaxed text-hs-ink-2 md:text-xl">{REGION_LEAD}</p>
      </header>

      <Suspense fallback={<FormSkeleton />}>
        <RegionSettingsPanel />
      </Suspense>
    </article>
  );
}

/** A shape the height of the four boxes and the button, so nothing jumps. */
function FormSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6">
      {[0, 1, 2, 3].map((row) => (
        <div key={row} className="flex flex-col gap-2">
          <div className="h-4 w-32 rounded-hs-bar bg-hs-skeleton" />
          <div className="h-hs-tap rounded-hs-control bg-hs-skeleton" />
          <div className="h-3 w-3/4 rounded-hs-bar bg-hs-skeleton" />
        </div>
      ))}
      <div className="h-hs-tap w-48 rounded-hs-control bg-hs-skeleton" />
    </div>
  );
}

/**
 * The part that depends on this one visitor: what they have already chosen,
 * what the hosting platform guessed, and whether their country happens to be
 * switched off at the moment. All three come from the one reader the rest of
 * the site uses, so this page can never disagree with the header sheet.
 */
async function RegionSettingsPanel() {
  const visitor = await readVisitorRegion();

  return (
    <RegionForm
      initial={idleRegionState(visitor.settings, visitor.paused)}
      guessed={visitor.guessed}
    />
  );
}
