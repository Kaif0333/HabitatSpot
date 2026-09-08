import type { Metadata } from "next";
import { InfoPageShell } from "../../../_shell";

/**
 * Appealing a decision we made. Ticket HS-036 writes it.
 */
export const metadata: Metadata = {
  title: "Appeal",
  robots: { index: false, follow: false },
};

/**
 * The newer caching model will not build an address with a changing piece
 * unless it is given at least one example to build, so it can check the page
 * comes out with something on it. Real appeal numbers only exist once
 * somebody has appealed, so the example below is a stand-in.
 * Every other value is still served; it is prepared when somebody first asks.
 */
export function generateStaticParams() {
  return [{ id: "example" }];
}

// See the note in this group's shell: an address with a changing piece cannot
// be prepared ahead of time yet, so it is allowed to take a moment.
export const instant = false;

export default async function Page({ params }: PageProps<"/trust/appeal/[id]">) {
  // The changing piece of the address is what this page is about, and the
  // ticket named above is the one that reads it. Awaiting it here is what
  // tells the framework that this address has a changing piece in it.
  await params;
  return (
    <InfoPageShell
      overline={"Trust and safety"}
      title={"Appeal a decision"}
      lead={"If we hid or removed something of yours, this page says exactly what was hidden and why, and gives you one place to argue the case."}
      sections={[
        "What was hidden, and why",
        "Your appeal",
        "What happens next",
        "Track this appeal",
      ]}
      checkpoint={"20 %"}
    />
  );
}
