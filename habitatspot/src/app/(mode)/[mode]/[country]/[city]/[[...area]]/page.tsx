import { assertMode, assertModeHas, modeRegistry } from "@/features/mode-registry";
import { ModePageShell } from "../../../../_shell";

/**
 * The place pages: a country, a city, and — in Stay and Buy — a neighbourhood
 * under it. Jobs stops at the city, because nobody looks for work by
 * neighbourhood, so an extra piece of address there is a page that does not
 * exist.
 *
 * Note for whoever reads this next: this folder is a dynamic one sitting beside
 * literal ones (`search`, `listing`, `post`...). The literal names always win.
 * That is subtle enough to be worth a test, and `tests/routes.spec.ts` proves it
 * for all 69 addresses at every checkpoint.
 *
 * Tickets HS-039 (Stay), HS-045 (Buy) and HS-048 (Jobs) build them. A place page
 * only exists at all once five listings are live in it.
 */
// See the note in the mode shell one folder up: the mode guard answers "page
// not found" for anything that is not stay, buy or jobs, which is exactly its
// job but looks like a failure to the framework's dry run. Do not dry-run this
// page.
export const instant = false;

export default async function PlacePage({ params }: PageProps<"/[mode]/[country]/[city]/[[...area]]">) {
  const { mode, area } = await params;
  const entry = modeRegistry(assertMode(mode));
  if (area && area.length > 0) assertModeHas(entry, "area");

  return (
    <ModePageShell
      overline={entry.short}
      title={entry.placeDepth === "city" ? "A city" : "An area"}
      lead={`What is actually available here, what it typically costs, and the areas next door. The page only exists once five ${entry.itemNounPlural} are live in it, so an empty page is never published.`}
      sections={[
        "The place, and how many are live in it right now",
        entry.mode === "jobs" ? "The mix of work on offer, and typical pay" : "What things typically cost here",
        entry.mode === "stay" ? "Nearby landmarks" : "How the listings here break down",
        "The listings themselves",
        "The places next door",
      ]}
      checkpoint="50 %"
    />
  );
}
