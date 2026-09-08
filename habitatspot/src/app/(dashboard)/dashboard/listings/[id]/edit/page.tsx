import type { Metadata } from "next";
import { ConsolePageShell } from "../../../../_shell";

/**
 * Editing one listing or job. Ticket HS-065 writes it.
 */
export const metadata: Metadata = {
  title: "Edit",
};

/**
 * The newer caching model will not build an address with a changing piece
 * unless it is given at least one example to build, so it can check the page
 * comes out with something on it. Real listing numbers only exist once
 * somebody has posted something, so the example below is a stand-in.
 * Every other value is still served; it is prepared when somebody first asks.
 */
export function generateStaticParams() {
  return [{ id: "example" }];
}

// See the note in this group's shell: an address with a changing piece cannot
// be prepared ahead of time yet, so it is allowed to take a moment.
export const instant = false;

export default async function Page({ params }: PageProps<"/dashboard/listings/[id]/edit">) {
  // The changing piece of the address is what this page is about, and the
  // ticket named above is the one that reads it. Awaiting it here is what
  // tells the framework that this address has a changing piece in it.
  await params;
  return (
    <ConsolePageShell
      overline={"Dashboard"}
      title={"Edit"}
      lead={"Change anything about a listing or job. A material change sends it back through review, and the page says so before you save."}
      sections={[
        "The edit form",
        "Preview before saving",
        "Why this may go back for review",
      ]}
      checkpoint={"80 %"}
    />
  );
}
