import type { Metadata } from "next";
import { InfoPageShell } from "../../_shell";

/**
 * The legal pages: terms, privacy, community rules, cookies, refunds and the
 * accessibility statement. One page shape, six documents, each versioned in the
 * repository with a visible history of what changed and when.
 *
 * Ticket HS-028 writes them.
 */
export const metadata: Metadata = {
  title: "Legal",
};

export function generateStaticParams() {
  return [
    { doc: "terms" },
    { doc: "privacy" },
    { doc: "community-rules" },
    { doc: "cookies" },
    { doc: "refunds" },
    { doc: "accessibility" },
  ];
}

// See the note in this group's shell: an address with a changing piece cannot
// be prepared ahead of time yet, so it is allowed to take a moment.
export const instant = false;

export default async function Page({ params }: PageProps<"/legal/[doc]">) {
  // The changing piece of the address is what this page is about, and the
  // ticket named above is the one that reads it. Awaiting it here is what
  // tells the framework that this address has a changing piece in it.
  await params;
  return (
    <InfoPageShell
      overline={"Legal"}
      title={"Legal documents"}
      lead={"Six documents: terms of use, privacy, community rules, cookies, refunds and cancellation, and the accessibility statement. Every one of them is readable without an account, and every change is dated."}
      sections={[
        "The document itself, capped at the reading width",
        "Last updated, and what changed",
        "Version history",
        "The other five documents",
      ]}
      checkpoint={"20 %"}
    />
  );
}
