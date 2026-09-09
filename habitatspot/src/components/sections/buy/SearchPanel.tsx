import { SearchBar, readSearchValues, searchShape } from "@/components/forms/SearchBar";
import { SectionHead } from "@/components/sections/SectionHead";
import type { Mode } from "@/features/mode-registry";
import { defaultAreaUnit } from "@/lib/units";

import { readLocale, readRegion } from "./region";
import { SEARCH } from "./copy";

/**
 * Section 2 — the search panel on the Buy home page.
 *
 * Plain English: the search bar has to know three things before it can draw
 * itself honestly — which currency to put in the price box, how to group the
 * digits, and whether land is measured in acres or hectares. All three come
 * from the visitor's region, and the region is a "who is asking, right now?"
 * question, which is why this small piece of the page is worked out per request
 * while the rest of the page is built once, in advance.
 *
 * Everything it needs is read HERE, on the server, and handed down:
 *
 *  - the answers already in the web address, so a search that was shared opens
 *    with its boxes filled in;
 *  - the currency and the formatting tag, so a page that was cached never
 *    flashes the wrong money symbol at somebody;
 *  - the area unit, from the same region — land, so acres or hectares.
 *
 * The bar itself is a real form with a real action, so it works with the page
 * still loading and with scripting switched off entirely.
 *
 * It is mounted exactly as the Stay panel is: read the region, hand the bar
 * everything it needs, and stand it behind one boundary with a placeholder of
 * its own height.
 */

export type BuySearchPanelProps = {
  mode: Mode;
  /** The web address's query, exactly as the page received it. */
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function BuySearchPanel({ mode, searchParams }: BuySearchPanelProps) {
  const region = await readRegion();
  const locale = readLocale(region);

  return (
    <SearchBar
      mode={mode}
      values={readSearchValues(mode, await searchParams)}
      currency={region.currency}
      locale={locale}
      areaUnit={defaultAreaUnit(region.units, "land")}
    />
  );
}

/**
 * What stands in the panel's place for the instant before it arrives.
 *
 * It is the same shape, with the same number of boxes and the same padding, so
 * the real bar lands exactly where the placeholder was and nothing on the page
 * moves.
 */
export function BuySearchPanelSkeleton({ mode }: { mode: Mode }) {
  const shape = searchShape(mode);

  return (
    <div aria-hidden="true" className="flex w-full flex-col gap-3">
      <div className="flex flex-col rounded-hs-card border border-hs-line bg-hs-surface shadow-hs-rest md:flex-row md:items-stretch">
        {shape.fields.map((field, index) => (
          <div
            key={field.key}
            className={`flex min-w-0 flex-1 flex-col gap-2 p-4 md:p-5 ${
              index > 0 ? "border-t border-hs-line md:border-t-0 md:border-s" : ""
            }`}
          >
            <span className="block h-3.5 w-24 rounded-hs-bar bg-hs-skeleton" />
            <span className="block h-hs-tap w-full rounded-hs-control bg-hs-skeleton" />
            <span className="block h-3 w-4/5 rounded-hs-bar bg-hs-skeleton" />
          </div>
        ))}
        <div className="flex items-end border-t border-hs-line p-4 md:items-center md:border-t-0 md:border-s md:p-5">
          <span className="block h-13 w-full rounded-hs-control bg-hs-skeleton md:w-40" />
        </div>
      </div>
      <span className="block h-4 w-3/4 max-w-hs-prose rounded-hs-bar bg-hs-skeleton" />
    </div>
  );
}

/** The heading block above the boxes. It never waits for anything. */
export function BuySearchHead({ headingId }: { headingId: string }) {
  return (
    <SectionHead
      overline={SEARCH.overline}
      heading={SEARCH.heading}
      lead={SEARCH.lead}
      headingId={headingId}
    />
  );
}
