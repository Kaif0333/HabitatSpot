import type { Metadata } from "next";

import { FrontDoor, ModeDoors, ReturningVisitor } from "@/components/chooser";
import { Footer } from "@/components/layout/Footer";
import { ZeroBrokeragePromise } from "@/components/sections";
import { JsonLd, searchActionSchema } from "@/lib/schema";
import { pageMetadata } from "@/server/seo";

/**
 * The front door — the only page where all three modes appear at once.
 *
 * How it reads, top to bottom:
 *
 *  1. One screen: the wordmark and Spot, the one headline and the one
 *     paragraph saying what this place is, and the three doors — Stay, Buy and
 *     Jobs — as three equal framed pictures, each a real link. The light of
 *     the screen follows whichever door the visitor rests on.
 *  2. The same three choices again as plain rows — for somebody reading
 *     rather than looking, for a keyboard, for a browser with scripting
 *     switched off, and for a search engine.
 *  3. The promise the whole business rests on: no brokerage, no money between
 *     two people through us, you talk to the owner yourself.
 *  4. The quiet end: the six legal documents, the country and currency control,
 *     and the company's own line.
 *
 * Nothing on this page reads the database, a cookie or who is signed in, so it
 * is built once at deployment and served from the edge — the first recipe in
 * the build plan's caching table, and the reason the front door is as fast as a
 * page can be. The one thing that differs per visitor, the "last time you were
 * in…" line, is added by the browser after the page has painted; the page the
 * server sends is identical for everybody, crawler included.
 *
 * There is deliberately no header here. A header carries the mode toggle, and
 * on this page no mode has been chosen yet — the whole screen is the toggle.
 */
export const metadata: Metadata = pageMetadata({
  title: "Rooms, land and jobs, direct from owners",
  description:
    "One account for three things: somewhere to live, land or a home to buy, and work. Every listing is posted by the owner or the employer, you talk to them here, and there is no brokerage.",
  path: "/",
});

export default function ChooserPage() {
  return (
    <>
      <main id="main" className="flex flex-1 flex-col">
        <FrontDoor />

        {/* The stage above ends with its own breathing room, so on a phone this
            starts closer under it than a full section step would; the step
            between the rows and the promise, and under the promise, is the
            ordinary one. */}
        <div className="mx-auto flex w-full max-w-hs-content flex-col gap-hs-section px-hs-gutter pt-8 pb-hs-section md:pt-hs-section">
          {/* The plain doors, and the line a returning visitor gets under them.
              Both start at the start of the line; nothing here is centred. */}
          <div className="flex flex-col gap-4 md:gap-5">
            <ModeDoors />
            <ReturningVisitor />
          </div>

          {/*
            The promise strip, in the Stay wording — which is the wording the
            Blueprint uses on the front door itself, word for word. Each mode
            home repeats it in its own words ("employer" rather than "owner" in
            Jobs); here, where no mode has been chosen, it is said once.
          */}
          <ZeroBrokeragePromise mode="stay" />
        </div>
      </main>

      {/* No mode has been chosen on this page, so the footer's mode column
          lists all three doors rather than one mode's own pages. */}
      <Footer width="content" modeColumn="all" />

      {/*
        "Search this site", for machines. It carries the same identity as the
        WebSite block the root layout already printed on every page, so a search
        engine reads the two as one site rather than as two — and this action is
        on the front door alone, which is where the vocabulary expects it.
      */}
      <JsonLd id="hs-search-action" data={searchActionSchema()} />
    </>
  );
}
