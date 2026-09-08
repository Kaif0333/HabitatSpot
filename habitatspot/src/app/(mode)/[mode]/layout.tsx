import { MODES, assertMode } from "@/features/mode-registry";

/**
 * The mode guard.
 *
 * Plain English: the site has one set of pages shared by three modes, and the
 * mode is the first piece of the address — `/stay`, `/buy`, `/jobs`. This file
 * is the hard gate in front of all of them: those three values pass, and
 * anything else in that position is a page that does not exist. Without it,
 * `/stayy` or `/holidays` would quietly render an empty Stay page wearing the
 * wrong words.
 *
 * The other half of the same promise — that nothing from one mode ever appears
 * inside another — is `assertModeHas()` on the pages only some modes have, plus
 * a style rule on the `src/features/<mode>/` folders. See the build plan,
 * Part 3, decision 2.
 *
 * One thing this file cannot do on its own: with the newer caching model every
 * changing address sends the top of the page before the guard has run, so the
 * visitor is shown the "page not found" screen (and search engines are told not
 * to index it) but the response itself still says 200. A true 404 has to be
 * decided before anything is sent, which means in `src/proxy.ts`. That is
 * ticket HS-005's file, and the check it needs is: if the first piece of the
 * address is not stay, buy or jobs and is not one of the site's own fixed page
 * names, answer 404 there.
 */

/**
 * The only three values this folder ever accepts, so all three are built up
 * front rather than on a visitor's first request. The newer caching model does
 * not allow the older "reject anything not on this list" switch, so the
 * rejecting is done by `assertMode()` below, on every request.
 */
export function generateStaticParams() {
  return MODES.map((mode) => ({ mode }));
}

export default async function ModeLayout({ children, params }: LayoutProps<"/[mode]">) {
  assertMode((await params).mode);
  return children;
}
