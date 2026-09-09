import { SiteShell } from "@/components/layout/SiteShell";

/**
 * The information shell — pricing, how it works, help, about, contact, the
 * region sheet, the six legal pages and the whole Trust & Safety Centre.
 *
 * Plain English: these are the pages the company itself is judged on, so they
 * share exactly the same header and footer as the marketplace — the same
 * wordmark, the same mode toggle, the same legal strip at the bottom. Somebody
 * who lands on the privacy notice from a search result must be able to see at
 * a glance that it belongs to the site they were on.
 *
 * The only difference is width: one ordinary column rather than the wide
 * marketplace layout, with the reading measure capped inside each page.
 */
/**
 * Pages in here whose address has a changing piece are allowed to take a moment
 * before they appear.
 *
 * Plain English: the mode provider in the root layout reads the address itself,
 * which stops the framework preparing, ahead of time, any page whose address is
 * not already known — a legal document, a ticket number, one conversation.
 */
export const instant = false;

export default function InfoLayout({ children }: LayoutProps<"/">) {
  return <SiteShell width="content">{children}</SiteShell>;
}
