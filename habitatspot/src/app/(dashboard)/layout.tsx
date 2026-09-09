import type { Metadata } from "next";

/**
 * The owner and employer console.
 *
 * Plain English: the pages someone who has posted something uses to run it.
 * Nothing in here is for the public, so the whole group is kept out of search
 * results in one place rather than page by page.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/**
 * Pages in here whose address has a changing piece are allowed to take a moment
 * before they appear.
 *
 * Plain English: the mode provider in the root layout reads the address itself,
 * which stops the framework preparing, ahead of time, any page whose address is
 * not already known — a legal document, a ticket number, one conversation.
 * Ticket HS-017 moves that read down to the one small part of the page that
 * needs it; delete these lines the day it does.
 */
export const instant = false;

export default function DashboardLayout({ children }: LayoutProps<"/">) {
  return (
    <main id="main" className="mx-auto w-full max-w-hs-wide flex-1 px-hs-gutter py-hs-section">{children}</main>
  );
}
