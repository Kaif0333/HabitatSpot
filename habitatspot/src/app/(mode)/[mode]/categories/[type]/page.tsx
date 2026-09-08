import { assertMode, modeRegistry } from "@/features/mode-registry";
import { ModePageShell } from "../../../_shell";

/**
 * One category — a single room, a plot of agricultural land, delivery work.
 *
 * Tickets HS-041, HS-045 and HS-048 build them, one per mode.
 */
// See the note in the mode shell one folder up: the mode guard answers "page
// not found" for anything that is not stay, buy or jobs, which is exactly its
// job but looks like a failure to the framework's dry run. Do not dry-run this
// page.
export const instant = false;

export default async function CategoryPage({ params }: PageProps<"/[mode]/categories/[type]">) {
  const entry = modeRegistry(assertMode((await params).mode));

  return (
    <ModePageShell
      overline={entry.short}
      title="Category"
      lead={`One kind of ${entry.itemNoun}, with the things worth checking before you commit to it. This mode has ${entry.categories.length} categories, and each is a page of its own.`}
      sections={[
        `The categories in ${entry.label}: ${entry.categories.map((category) => category.label).join(", ")}`,
        "What to check before committing to this kind",
        "The listings themselves",
        "Links across to the areas where most of them are",
      ]}
      checkpoint="50 %"
    />
  );
}
