/**
 * The information shell — pricing, how it works, help, about, contact, the
 * region sheet, the five legal pages and the whole Trust & Safety Centre.
 *
 * Plain English: these are the pages the company itself is judged on, so they
 * are the quietest frame on the site: one column, ordinary content width, and
 * the reading measure capped inside each page.
 */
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

export default function InfoLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="mx-auto w-full max-w-hs-content flex-1 px-hs-gutter py-hs-section">{children}</main>
  );
}
