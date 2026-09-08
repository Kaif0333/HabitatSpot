import { assertMode, modeRegistry } from "@/features/mode-registry";
import { ModePageShell } from "../../_shell";

/**
 * What a featured slot is, explained in public, per mode.
 *
 * Ticket HS-083 writes it. Everything paid for is labelled as paid, everywhere
 * it appears.
 */
// See the note in the mode shell one folder up: the mode guard answers "page
// not found" for anything that is not stay, buy or jobs, which is exactly its
// job but looks like a failure to the framework's dry run. Do not dry-run this
// page.
export const instant = false;

export default async function SpotlightPage({ params }: PageProps<"/[mode]/spotlight">) {
  const entry = modeRegistry(assertMode((await params).mode));

  return (
    <ModePageShell
      overline={entry.short}
      title="Spotlight"
      lead={`A featured slot puts one ${entry.itemNoun} at the top of its area for a fixed run. It is always labelled as paid placement, it never changes the ordinary ranking, and it only ever shows to someone whose filters it already matches.`}
      sections={[
        "What a featured slot is, and what it is not",
        "What is featured right now, by area",
        "Prices",
        "Buy one from your dashboard",
      ]}
      checkpoint="100 %"
    />
  );
}
