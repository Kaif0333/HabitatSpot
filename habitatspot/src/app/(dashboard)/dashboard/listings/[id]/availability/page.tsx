import type { Metadata } from "next";
import { ConsolePageShell } from "../../../../_shell";

/**
 * The availability calendar, Stay only. Ticket HS-065 writes it.
 */
export const metadata: Metadata = {
  title: "Availability",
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

export default async function Page({ params }: PageProps<"/dashboard/listings/[id]/availability">) {
  // The changing piece of the address is what this page is about, and the
  // ticket named above is the one that reads it. Awaiting it here is what
  // tells the framework that this address has a changing piece in it.
  await params;
  return (
    <ConsolePageShell
      overline={"Dashboard"}
      title={"Availability"}
      lead={"Which dates a stay is free, and how many of each room type are left. Keeping this honest is what the availability stamp on the listing is based on."}
      sections={[
        "Availability calendar",
        "Room-type counts for a PG",
        "Save, and the stamp updates",
      ]}
      checkpoint={"80 %"}
    />
  );
}
