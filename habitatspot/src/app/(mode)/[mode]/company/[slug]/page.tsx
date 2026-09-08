import { assertMode, assertModeHas, modeRegistry } from "@/features/mode-registry";
import { ModePageShell } from "../../../_shell";

/**
 * An employer's own page. Jobs only.
 *
 * Ticket HS-051 builds it.
 */
// See the note in the mode shell one folder up: the mode guard answers "page
// not found" for anything that is not stay, buy or jobs, which is exactly its
// job but looks like a failure to the framework's dry run. Do not dry-run this
// page.
export const instant = false;

export default async function CompanyPage({ params }: PageProps<"/[mode]/company/[slug]">) {
  const entry = modeRegistry(assertMode((await params).mode));
  assertModeHas(entry, "company");

  return (
    <ModePageShell
      overline={entry.short}
      title="The employer"
      lead="Who is behind the job posts: the business details they have given, how far up the trust ladder they have climbed, how many people they have hired here, and everything they have open now."
      sections={[
        "Employer header",
        "Trust ladder, and what each step required",
        "How many people were hired here",
        "Open jobs",
        "Report this employer",
      ]}
      checkpoint="50 %"
    />
  );
}
