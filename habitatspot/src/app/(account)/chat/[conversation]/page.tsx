import type { Metadata } from "next";
import { AccountPageShell } from "../../_shell";

/**
 * One conversation. Ticket HS-062 writes it.
 */
export const metadata: Metadata = {
  title: "Conversation",
};

/**
 * The newer caching model will not build an address with a changing piece
 * unless it is given at least one example to build, so it can check the page
 * comes out with something on it. Real conversations only exist once two
 * people are talking, so the example below is a stand-in.
 * Every other value is still served; it is prepared when somebody first asks.
 */
export function generateStaticParams() {
  return [{ conversation: "example" }];
}

// See the note in this group's shell: an address with a changing piece cannot
// be prepared ahead of time yet, so it is allowed to take a moment.
export const instant = false;

export default async function Page({ params }: PageProps<"/chat/[conversation]">) {
  // The changing piece of the address is what this page is about, and the
  // ticket named above is the one that reads it. Awaiting it here is what
  // tells the framework that this address has a changing piece in it.
  await params;
  return (
    <AccountPageShell
      overline={"Chat"}
      title={"Conversation"}
      lead={"The listing or job pinned at the top, the messages underneath, and contact details hidden behind a chip until both sides unhide them."}
      sections={[
        "The pinned listing or job",
        "The safety line",
        "Messages",
        "Hidden-contact chips",
        "Unhide contact details",
        "Block and report",
      ]}
      checkpoint={"80 %"}
    />
  );
}
