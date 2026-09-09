import { Suspense } from "react";

import { SearchBar, readSearchValues, searchShape } from "@/components/forms/SearchBar";
import type { Mode } from "@/features/mode-registry";

import { SEARCH_COPY } from "./copy";

/**
 * The search, the second thing on the page.
 *
 * Plain English:
 *
 *  - The bar itself is the one shared search component, in its full-size
 *    shape. Jobs asks three questions — role or keyword, where, and the kind
 *    of contract — and the component reads that from the shared list of
 *    shapes, so this page cannot invent a fourth box.
 *  - **The boxes open with whatever was in the address.** Somebody arriving on
 *    `/jobs?role=electrician` sees "electrician" already typed in. Reading the
 *    address is the one thing on this page that has to happen per visit, so it
 *    happens inside its own boundary: the rest of the page is built ahead of
 *    time and served instantly, and the filled-in bar arrives underneath a
 *    shape of exactly its own height, so nothing on the page jumps.
 *  - The bar is a real form with a real submit button. It works while the page
 *    is still loading and with scripting switched off entirely.
 */

type Search = Record<string, string | string[] | undefined>;

export type JobsSearchSectionProps = {
  mode: Mode;
  /** The address the visitor arrived on, still unopened. */
  searchParams?: Promise<Search>;
  className?: string;
};

export function JobsSearchSection({ mode, searchParams, className = "" }: JobsSearchSectionProps) {
  return (
    <section aria-labelledby="jobs-search" className={`flex flex-col gap-6 ${className}`}>
      <div className="flex flex-col gap-3">
        <h2
          id="jobs-search"
          className="hs-display max-w-[20ch] text-[22px] leading-[1.2] font-semibold text-hs-ink md:text-[28px]"
        >
          {SEARCH_COPY.heading}
        </h2>
        <p className="max-w-hs-prose text-base leading-[1.6] text-hs-ink-2">{SEARCH_COPY.lead}</p>
      </div>

      <Suspense fallback={<SearchBarSkeleton mode={mode} />}>
        <FilledSearchBar mode={mode} searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

/** The bar, with the answers the address already carries. */
async function FilledSearchBar({
  mode,
  searchParams,
}: {
  mode: Mode;
  searchParams?: Promise<Search>;
}) {
  const search = searchParams ? await searchParams : {};
  return <SearchBar mode={mode} values={readSearchValues(mode, search)} />;
}

/**
 * A shape the height of the bar, so the page does not move when the real one
 * arrives.
 *
 * It is built from the same list of questions the bar itself is built from —
 * three for Jobs — so if a question is ever added or removed the shape follows
 * it without anybody remembering to come back here. Same borders, same padding,
 * same promise line underneath. It pulses rather than sweeps for anyone who
 * asked for less motion, which is what `.hs-skeleton` already does.
 */
function SearchBarSkeleton({ mode }: { mode: Mode }) {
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

export default JobsSearchSection;
