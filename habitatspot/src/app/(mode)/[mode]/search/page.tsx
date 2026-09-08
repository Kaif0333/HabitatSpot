import type { Metadata } from "next";
import { assertMode, modeRegistry } from "@/features/mode-registry";
import { ModePageShell } from "../../_shell";

/**
 * The results page — the busiest page on the site.
 *
 * Plain English: a list and a map side by side, where the map is itself a
 * filter. Ticket HS-040 builds Stay, HS-044 Buy and HS-047 Jobs; all three are
 * the same page with this mode's own filter set.
 */
export const metadata: Metadata = {
  // Filter values live in the address, which would otherwise make thousands of
  // near-identical pages for a search engine to wade through.
  robots: { index: false, follow: false },
};

// See the note in the mode shell one folder up: the mode guard answers "page
// not found" for anything that is not stay, buy or jobs, which is exactly its
// job but looks like a failure to the framework's dry run. Do not dry-run this
// page.
export const instant = false;

export default async function SearchPage({ params }: PageProps<"/[mode]/search">) {
  const entry = modeRegistry(assertMode((await params).mode));

  return (
    <ModePageShell
      overline={entry.short}
      title={`Search ${entry.itemNounPlural}`}
      lead="Results and a map, side by side. The map is a filter in its own right: move it and a 'Search this area' button appears. Forty results a page, with real page-two links rather than a list that never ends."
      sections={[
        `Filter bar: ${entry.filters.map((filter) => filter.label).join(", ")}`,
        "Spotlight rail: at most three cards, each stamped 'Featured \u00b7 Paid placement', never mixed into the list",
        "The results themselves",
        "Map panel, which is also a filter",
        "Save this search, and be told when something new matches it",
      ]}
      checkpoint="50 %"
    />
  );
}
