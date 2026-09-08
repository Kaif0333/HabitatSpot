import { assertMode, modeRegistry } from "@/features/mode-registry";
import { ModePageShell } from "../../../_shell";

/**
 * The guides for one mode: one pillar page and the pieces under it.
 *
 * One address covers both, so `/stay/guides` and `/stay/guides/deposits` are the
 * same page shape. Ticket HS-050 writes them, and the rule there is two good
 * pieces beat ten thin ones.
 */
// See the note in the mode shell one folder up: the mode guard answers "page
// not found" for anything that is not stay, buy or jobs, which is exactly its
// job but looks like a failure to the framework's dry run. Do not dry-run this
// page.
export const instant = false;

export default async function GuidesPage({ params }: PageProps<"/[mode]/guides/[[...slug]]">) {
  const entry = modeRegistry(assertMode((await params).mode));

  return (
    <ModePageShell
      overline={entry.short}
      title={`${entry.label} guides`}
      lead="Short, specific pieces about the things that actually go wrong, each with a named author, a date, and at least one real number from our own listings or a named outside source."
      sections={[
        "The guide index for this mode",
        "The pillar piece everything links back to",
        "Questions as headings, with a short answer under each",
        "Last updated, and who wrote it",
        "Back to search",
      ]}
      checkpoint="50 %"
    />
  );
}
