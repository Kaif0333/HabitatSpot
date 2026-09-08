import type { Metadata } from "next";
import { assertMode, modeRegistry } from "@/features/mode-registry";
import { ModePageShell } from "../../_shell";

/**
 * The posting wizard for this mode.
 *
 * Tickets HS-068 (a stay), HS-069 (a property) and HS-070 (a job) build them.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

// See the note in the mode shell one folder up: the mode guard answers "page
// not found" for anything that is not stay, buy or jobs, which is exactly its
// job but looks like a failure to the framework's dry run. Do not dry-run this
// page.
export const instant = false;

export default async function PostPage({ params }: PageProps<"/[mode]/post">) {
  const entry = modeRegistry(assertMode((await params).mode));

  return (
    <ModePageShell
      overline={entry.short}
      title={entry.postLabel}
      lead={`The shortest honest path from "I have something" to "it is live". Nothing is asked for twice, nothing optional is required, and your phone number is never shown to anyone until you say so.`}
      sections={[
        "Step by step, with the fewest questions we can get away with",
        "Photos",
        "Preview exactly what a stranger will see",
        "Publish, and what happens if it is held for review",
      ]}
      checkpoint="80 %"
    />
  );
}
