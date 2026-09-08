import { assertMode, assertModeHas, modeRegistry } from "@/features/mode-registry";
import { ModePageShell } from "../../../_shell";

/**
 * One stay or one property, in full.
 *
 * Plain English: Jobs does not have listings, it has jobs, so `/jobs/listing/…`
 * is a page that does not exist and says so. Ticket HS-042 builds the Stay
 * detail page and HS-046 the Buy one.
 */
// See the note in the mode shell one folder up: the mode guard answers "page
// not found" for anything that is not stay, buy or jobs, which is exactly its
// job but looks like a failure to the framework's dry run. Do not dry-run this
// page.
export const instant = false;

export default async function ListingPage({ params }: PageProps<"/[mode]/listing/[slugId]">) {
  const entry = modeRegistry(assertMode((await params).mode));
  assertModeHas(entry, "listing");

  return (
    <ModePageShell
      overline={entry.short}
      title={`One ${entry.itemNoun}, in full`}
      lead={`Everything the ${entry.counterparty} has declared about it, with our own wording around what is checked and what is simply what they told us. You message them here; nothing is paid through this site.`}
      sections={[
        "Photo gallery",
        entry.mode === "stay"
          ? "The all-in first-month cost, with nothing left out"
          : "Price, price per unit, and the plot drawn on a satellite map",
        entry.mode === "stay" ? "Availability stamp and room types" : "The documents the owner declares they hold",
        "Approximate map pin, never the exact address",
        "Owner badge, and what it does and does not mean",
        "Message the owner, save, share, report",
        "The safety line",
      ]}
      checkpoint="50 %"
    />
  );
}
