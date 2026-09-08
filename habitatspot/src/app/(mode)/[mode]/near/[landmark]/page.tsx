import { assertMode, assertModeHas, modeRegistry } from "@/features/mode-registry";
import { ModePageShell } from "../../../_shell";

/**
 * Rooms near a named place — a university, a tech park, a hospital, a station.
 * Stay only.
 *
 * Ticket HS-043 builds it.
 */
// See the note in the mode shell one folder up: the mode guard answers "page
// not found" for anything that is not stay, buy or jobs, which is exactly its
// job but looks like a failure to the framework's dry run. Do not dry-run this
// page.
export const instant = false;

export default async function NearLandmarkPage({ params }: PageProps<"/[mode]/near/[landmark]">) {
  const entry = modeRegistry(assertMode((await params).mode));
  assertModeHas(entry, "landmark");

  return (
    <ModePageShell
      overline={entry.short}
      title="Near a landmark"
      lead="Most people do not search by neighbourhood, they search by the place they have to get to every morning. This page lists rooms by how far they are from one named landmark."
      sections={[
        "The landmark, and why people search from it",
        "Distance bands: walking, a short ride, further out",
        "Listings, band by band",
        "The guide for this area",
      ]}
      checkpoint="50 %"
    />
  );
}
