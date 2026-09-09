/**
 * The parts of the site a search engine must never list — written once.
 *
 * Plain English: there are two separate ways to keep a page out of search, and
 * the build plan (Part 6.1) says we use both, because each one covers the
 * other's blind spot:
 *
 *  1. a line in `robots.txt` asking crawlers not to fetch the address at all;
 *  2. a `noindex` instruction inside the page itself, which is what actually
 *     removes it if it was somehow fetched anyway (from a link, say).
 *
 * Belt and braces only works if the two lists agree, so there is one list and
 * both read from it. A unit test proves that every entry here is disallowed in
 * `robots.txt` and that `privatePageMetadata()` marks it `noindex`.
 *
 * `follow` is deliberately left on: we do not want these pages listed, but a
 * crawler that lands on one should still be allowed to walk back out through
 * the footer to the public pages.
 */

/** One area of the site that stays out of the search results, and why. */
export type PrivateArea = {
  /**
   * The address prefix, as `robots.txt` writes it. A trailing slash means
   * "everything below here, but not the page itself" — that is how
   * `/trust/grievance` stays indexed while a single person's ticket at
   * `/trust/grievance/{ticket}` does not.
   */
  readonly prefix: string;
  /** Why it is private, in words the founder can read. */
  readonly why: string;
};

export const PRIVATE_AREAS = [
  // --- signing in and signing up -------------------------------------------
  { prefix: "/signup", why: "an account form: nothing to read, and a listed sign-up page attracts bots" },
  { prefix: "/login", why: "an account form" },
  { prefix: "/verify-email", why: "reached only from a link in an email" },
  { prefix: "/forgot-password", why: "an account form" },
  { prefix: "/reset-password", why: "reached only from a link in an email, and the link is single-use" },

  // --- a person's own pages -------------------------------------------------
  { prefix: "/me", why: "somebody's own profile, saved items, enquiries and settings" },
  { prefix: "/notifications", why: "somebody's own alerts" },
  { prefix: "/chat", why: "private conversations between two people. Never crawled, never cached" },
  { prefix: "/dashboard", why: "what somebody has posted, and their money" },

  // --- the console ----------------------------------------------------------
  {
    prefix: "/admin",
    why: "the console. It also answers 404 rather than 403 to anyone who is not an administrator, because a 403 confirms it exists",
  },

  // --- forms and one-person pages inside the public Trust centre -----------
  { prefix: "/trust/report", why: "a form, and a listed report form is a magnet for nuisance reports" },
  { prefix: "/trust/grievance/", why: "one person's ticket. The grievance desk itself, /trust/grievance, stays indexed" },
  { prefix: "/trust/takedown", why: "the route for courts and police, reached from the trust centre, not from a search" },
  { prefix: "/trust/appeal/", why: "one owner's appeal about their own listing" },

  // --- results, wizards and settings ---------------------------------------
  {
    prefix: "/stay/search",
    why: "a results page. The area, landmark and category pages are the ones written to be found",
  },
  { prefix: "/buy/search", why: "a results page" },
  { prefix: "/jobs/search", why: "a results page" },
  { prefix: "/stay/post", why: "a posting wizard: several steps, nothing to read" },
  { prefix: "/buy/post", why: "a posting wizard" },
  { prefix: "/jobs/post", why: "a posting wizard" },
  { prefix: "/region", why: "a settings sheet for country, currency and units" },

  // --- machinery ------------------------------------------------------------
  { prefix: "/api/", why: "our own service addresses. Nothing here is a page" },
  { prefix: "/offline", why: "the screen shown when the phone has no connection" },

  // --- the review workbench -------------------------------------------------
  // These seven addresses are cut out of a live build entirely (see the page
  // endings rule in next.config.ts). The lines are here anyway, because a
  // request costs nothing and a build mistake should not become an indexed page.
  { prefix: "/gallery", why: "the founder's review workbench, which is not part of a live build" },
  { prefix: "/tokens", why: "the review workbench" },
  { prefix: "/motion", why: "the review workbench" },
  { prefix: "/primitives", why: "the review workbench" },
  { prefix: "/icon-export", why: "the review workbench" },
  { prefix: "/og-export", why: "the review workbench" },
  { prefix: "/spot-export", why: "the review workbench" },
] as const satisfies readonly PrivateArea[];

/**
 * True when an address falls inside one of the private areas.
 *
 * A prefix that ends in a slash matches only what is below it; anything else
 * matches the page itself and everything below it.
 */
export function isPrivatePath(path: string): boolean {
  const clean = path.split("?")[0]?.split("#")[0] ?? path;
  return PRIVATE_AREAS.some(({ prefix }) =>
    prefix.endsWith("/") ? clean.startsWith(prefix) : clean === prefix || clean.startsWith(`${prefix}/`),
  );
}
