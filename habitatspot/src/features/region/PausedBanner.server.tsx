import { Suspense } from "react";

import { PausedNotice } from "./PausedNotice";
import { pausedNoticeForVisitor } from "./visitor.server";

/**
 * "We are not open in your country yet", ready to be dropped into a page.
 *
 * Plain English: when the founder switches a country off in the settings
 * table, somebody visiting from that country should meet one short, honest
 * sentence instead of an empty marketplace that looks broken. That sentence
 * belongs at the top of the pages where the emptiness would show — a mode's
 * home page, a results page — and those pages belong to other tickets.
 *
 * So this is the whole thing in one tag. A page adds:
 *
 *     <RegionPausedBanner />
 *
 * and nothing else: no import of the reader, no `<Suspense>` to remember, no
 * decision about what to show while it is being worked out.
 *
 * Two things it takes care of so a page does not have to.
 *
 *  1. **It brings its own waiting boundary.** Working out whether this
 *     visitor's country is closed means reading their cookies and the settings
 *     table, and reading either of those in the middle of a page would stop
 *     the whole page from being prepared ahead of time. Wrapped like this, the
 *     page around it still goes out instantly and only this one strip waits.
 *  2. **Nothing is shown while it waits, and nothing is shown for almost
 *     everybody.** Every country is open in the ordinary case, so the honest
 *     shape to hold is no shape at all: an empty strip that reserved height
 *     for a notice nobody is going to see would put a gap at the top of every
 *     page on the site. The notice arrives a moment later, above the fold, for
 *     the few people it is actually about.
 */
export function RegionPausedBanner() {
  return (
    <Suspense fallback={null}>
      <PausedBannerContent />
    </Suspense>
  );
}

/** The part that has to look this one visitor up. Renders nothing when open. */
async function PausedBannerContent() {
  const notice = await pausedNoticeForVisitor();
  if (!notice) return null;
  return <PausedNotice notice={notice} withWayOut />;
}
