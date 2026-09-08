import { assertMode, assertModeHas, modeRegistry } from "@/features/mode-registry";
import { ModePageShell } from "../../../_shell";

/**
 * One job, in full. Jobs only — `/stay/job/…` is a page that does not exist.
 *
 * Ticket HS-049 builds it.
 */
// See the note in the mode shell one folder up: the mode guard answers "page
// not found" for anything that is not stay, buy or jobs, which is exactly its
// job but looks like a failure to the framework's dry run. Do not dry-run this
// page.
export const instant = false;

export default async function JobPage({ params }: PageProps<"/[mode]/job/[slugId]">) {
  const entry = modeRegistry(assertMode((await params).mode));
  assertModeHas(entry, "job");

  return (
    <ModePageShell
      overline={entry.short}
      title="One job, in full"
      lead="What the work is, what it pays, when it is, and who is offering it. You apply here and talk to the employer here. Nobody ever pays to get a job, and this page says so."
      sections={[
        "Title, pay, hours and work mode",
        "The full description",
        "The employer card",
        "Whether this employer replies to applicants",
        "Apply, save, share, report",
        "The never-pay safety line",
      ]}
      checkpoint="50 %"
    />
  );
}
