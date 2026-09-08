import { assertMode, modeRegistry } from "@/features/mode-registry";
import { ModePageShell } from "../_shell";

/**
 * The mode home — `/stay`, `/buy`, `/jobs`.
 *
 * The finished page is one hero loop, the search box, the mode's own proof
 * sections and its category tiles. Ticket HS-018 (Stay), HS-022 (Buy) and
 * HS-025 (Jobs) build them; this is the frame they land in.
 */
// See the note in the mode shell one folder up: the mode guard answers "page
// not found" for anything that is not stay, buy or jobs, which is exactly its
// job but looks like a failure to the framework's dry run. Do not dry-run this
// page.
export const instant = false;
export default async function ModeHomePage({ params }: PageProps<"/[mode]">) {
  const entry = modeRegistry(assertMode((await params).mode));

  return (
    <ModePageShell
      overline={entry.short}
      title={entry.label}
      lead={`${entry.tagline} Every ${entry.itemNoun} here is posted by the ${entry.counterparty} who owns it, and you talk to them yourself — there is no broker in between and no money passes through us.`}
      sections={[
        "Hero story video with its poster still",
        "Search, with this mode's own filters",
        "The three proof sections this mode is judged on",
        "How it works, in three steps",
        `Category tiles: ${entry.categories.map((c) => c.label).join(", ")}`,
        "Guides teaser and the footer",
      ]}
      checkpoint="20 %"
    />
  );
}
