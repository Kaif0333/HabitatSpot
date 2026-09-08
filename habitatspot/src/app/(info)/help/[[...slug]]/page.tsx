import type { Metadata } from "next";
import { InfoPageShell } from "../../_shell";

/**
 * The help centre. One address for the index and every article underneath it,
 * so `/help` and `/help/stay/deposits` are the same page shape.
 *
 * Ticket HS-030 writes it.
 */
export const metadata: Metadata = {
  title: "Help centre",
};

/**
 * The help centre index and its three per-mode sections, built up front. The
 * articles under them arrive with ticket HS-030 and are added to this list then.
 */
export function generateStaticParams() {
  return [{ slug: [] }, { slug: ["stay"] }, { slug: ["buy"] }, { slug: ["jobs"] }];
}

// See the note in this group's shell: an address with a changing piece cannot
// be prepared ahead of time yet, so it is allowed to take a moment.
export const instant = false;

export default async function Page({ params }: PageProps<"/help/[[...slug]]">) {
  // The changing piece of the address is what this page is about, and the
  // ticket named above is the one that reads it. Awaiting it here is what
  // tells the framework that this address has a changing piece in it.
  await params;
  return (
    <InfoPageShell
      overline={"Help"}
      title={"Help centre"}
      lead={"Answers to the questions people actually ask, grouped by mode, with a search box and a way to reach a person when the answer is not here."}
      sections={[
        "Search the help centre",
        "Frequently asked questions, per mode",
        "The most-read answers",
        "Contact form, when the answer is not here",
      ]}
      checkpoint={"20 %"}
    />
  );
}
