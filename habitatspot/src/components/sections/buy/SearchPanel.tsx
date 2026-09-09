import { SearchBar, readSearchValues, searchShape } from "@/components/forms/SearchBar";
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
 * Where the lines between the boxes go, box by box — the same rule the real
 * bar follows, so the placeholder's lines land where the bar's will.
 *
 * Stacked, every box but the first has a line above it. Two to a row, the
 * second box moves up beside the first and every box in the second column
 * gets a line before it instead. On one row nothing has a line above it and
 * every box but the first has a line before it. The measurements are the
 * bar's own width, never the window's, exactly as they are in the bar.
 */
function cellLines(index: number, count: number): string {
  const takesTheWholeRow = index === count - 1 && count % 2 === 1;
  return [
    "border-hs-line",
    index > 0 && "border-t",
    index === 1 && "@min-[600px]:border-t-0",
    index % 2 === 1 && "@min-[600px]:border-s",
    takesTheWholeRow && "@min-[600px]:col-span-2",
    index > 1 && "@min-[960px]:border-t-0",
    index > 0 && "@min-[960px]:border-s",
    takesTheWholeRow && "@min-[960px]:col-span-1",
  ]
    .filter(Boolean)
    .join(" ");
}

/**
 * What stands in the panel's place for the instant before it arrives.
 *
 * It is the same shape, with the same number of boxes, the same padding and
 * the same rows — one box to a row on a phone, two to a row once two fit,
 * all of them on one row with the button on the end once they all fit — so
 * the real bar lands exactly where the placeholder was and nothing on the
 * page moves. Each bar inside a box is as tall as the line of text it stands
 * in for.
 */
export function BuySearchPanelSkeleton({ mode }: { mode: Mode }) {
  const shape = searchShape(mode);
  const columns =
    shape.fields.length === 3
      ? "@min-[960px]:grid-cols-[repeat(3,minmax(0,1fr))_auto]"
      : "@min-[960px]:grid-cols-[repeat(4,minmax(0,1fr))_auto]";

  return (
    <div aria-hidden="true" className="@container flex w-full flex-col gap-3">
      <div
        className={`grid grid-cols-1 rounded-hs-card border border-hs-line bg-hs-surface shadow-hs-rest @min-[600px]:grid-cols-2 ${columns}`}
      >
        {shape.fields.map((field, index) => (
          <div
            key={field.key}
            className={`flex min-w-0 flex-col gap-2 p-4 @min-[960px]:p-5 ${cellLines(index, shape.fields.length)}`}
          >
            <span className="flex h-5 items-center">
              <span className="block h-3.5 w-24 rounded-hs-bar bg-hs-skeleton" />
            </span>
            <span className="block h-hs-tap w-full rounded-hs-control bg-hs-skeleton" />
            <span className="flex h-5 items-center">
              <span className="block h-3 w-4/5 rounded-hs-bar bg-hs-skeleton" />
            </span>
          </div>
        ))}
        <div className="flex items-end border-t border-hs-line p-4 @min-[600px]:col-span-2 @min-[960px]:col-span-1 @min-[960px]:items-center @min-[960px]:border-t-0 @min-[960px]:border-s @min-[960px]:p-5">
          <span className="block h-13 w-full rounded-hs-control bg-hs-skeleton @min-[960px]:w-40" />
        </div>
      </div>
      <span className="block h-4 w-3/4 max-w-hs-prose rounded-hs-bar bg-hs-skeleton" />
    </div>
  );
}

/**
 * The heading block above the boxes. It never waits for anything.
 *
 * It is set at the subsection size rather than a section's, on purpose: the
 * search sits inside the hero's own composition — under the words and the
 * film, on the same screen — and a second full-size heading there would shout
 * over the headline and push the boxes off the first screen. From a laptop up
 * the heading and its one sentence share a row, on the hero's own two
 * columns, so the lines above the search bar line up with the lines above
 * the film.
 */
export function BuySearchHead({ headingId }: { headingId: string }) {
  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-end lg:gap-x-10">
      <div className="flex flex-col gap-2">
        <p className="text-xs leading-[1.3] font-medium tracking-[0.08em] text-hs-accent-ink uppercase">
          {SEARCH.overline}
        </p>
        <h2
          id={headingId}
          className="hs-display text-[22px] leading-[1.2] font-semibold tracking-[-0.01em] text-hs-ink md:text-[28px]"
        >
          {SEARCH.heading}
        </h2>
      </div>
      <p className="max-w-hs-prose text-base leading-[1.6] text-pretty text-hs-ink-2">{SEARCH.lead}</p>
    </div>
  );
}
