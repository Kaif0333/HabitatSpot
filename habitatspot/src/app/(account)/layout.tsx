import type { Metadata } from "next";

/**
 * The account shell — signing up, signing in, the profile, saved things,
 * enquiries, applications, settings, notifications and chat.
 *
 * Plain English: one narrow column, because everything here is either a short
 * form or a list you read top to bottom. Ticket HS-017 adds the header and
 * footer around it.
 *
 * None of these pages belongs in a search result — not even signing up, which
 * people reach from the site rather than from a search — so the whole group is
 * kept out of the index here, in one place, rather than page by page.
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
 * not already known — one conversation, for instance. Ticket HS-017 moves that
 * read down to the one small part of the page that needs it; delete these lines
 * the day it does.
 */
export const instant = false;

export default function AccountLayout({ children }: LayoutProps<"/">) {
  return (
    <main id="main" className="mx-auto w-full max-w-hs-content flex-1 px-hs-gutter py-hs-section">{children}</main>
  );
}
