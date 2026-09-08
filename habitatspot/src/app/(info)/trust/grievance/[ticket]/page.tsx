import type { Metadata } from "next";
import { InfoPageShell } from "../../../_shell";

/**
 * Following one complaint. Ticket HS-034 writes it.
 */
export const metadata: Metadata = {
  title: "Ticket",
  robots: { index: false, follow: false },
};

/**
 * The newer caching model will not build an address with a changing piece
 * unless it is given at least one example to build, so it can check the page
 * comes out with something on it. Real ticket numbers only exist once
 * somebody has complained, so the example below is a stand-in.
 * Every other value is still served; it is prepared when somebody first asks.
 */
export function generateStaticParams() {
  return [{ ticket: "example" }];
}

// See the note in this group's shell: an address with a changing piece cannot
// be prepared ahead of time yet, so it is allowed to take a moment.
export const instant = false;

export default async function Page({ params }: PageProps<"/trust/grievance/[ticket]">) {
  // The changing piece of the address is what this page is about, and the
  // ticket named above is the one that reads it. Awaiting it here is what
  // tells the framework that this address has a changing piece in it.
  await params;
  return (
    <InfoPageShell
      overline={"Trust and safety"}
      title={"Track your complaint"}
      lead={"Every complaint gets a number. This page shows where it has got to, what was decided, and how to add something or appeal."}
      sections={[
        "Status timeline",
        "What was decided, and why",
        "Appeal this decision",
        "Add information",
      ]}
      checkpoint={"20 %"}
    />
  );
}
