import type { Route } from "next";

import { href } from "@/lib/href";
import type { Mode } from "@/lib/mode";

/**
 * "Gone for good" — the one place the site decides what to say, and what to
 * answer, when something a visitor asked for used to exist and no longer does.
 *
 * Plain English: a listing that expired, a plot that sold, a job that was
 * filled and an area page that dropped below five live listings are all the
 * same situation. The address was real, and it is not any more. That is not
 * "page not found" — it is "gone", and it has its own answer, 410, which tells
 * a search engine to drop the page rather than keep checking back (product
 * spec §52, build plan Part 6.1 and rows 13 and 52 of the test table).
 *
 * A visitor must never be left staring at that on its own, so this file also
 * builds the screen that goes with it: the Spot scene, one honest sentence
 * about what happened, one useful button, and up to three live items to look
 * at instead.
 *
 * ── One thing to know about the answer code ──────────────────────────────
 * In this framework version a page cannot choose its own answer code once it
 * has started sending, and with the newer caching model every changing address
 * starts sending its shell immediately. So `gone()` carries the code and the
 * words, and the two places that can genuinely put 410 on the wire use
 * `goneResponse()`: our own route handlers, and `src/proxy.ts`, which is the
 * only code that runs before a single byte is sent. That is exactly how the
 * site's real 404 already works today.
 */

/** The answer code for something that existed and is gone. */
export const GONE_STATUS = 410;

/**
 * Which of the eight Spot scenes this is. Nobody invents a ninth
 * (`02-design-system.md`, row "Empty states with Spot"). The tipped stake and
 * the "oops" face are the right pair for a thing that is no longer there.
 */
export const GONE_SCENE = "not-found" as const;

/**
 * What search engines are told. "noindex" drops the page; "follow" still lets
 * them walk the three similar live items, which is the whole point of showing
 * them.
 */
export const GONE_ROBOTS = "noindex, follow";

/** How many live items we offer instead. Three: enough to help, not a list. */
export const SIMILAR_COUNT = 3;

/** The kinds of address that can go away. */
export type GoneKind = "listing" | "job" | "place";

/** Why it went. Each one gets its own sentence, because each is a different fact. */
export type GoneReason = "expired" | "rented" | "sold" | "filled" | "removed" | "too-few";

/** What the page knows about the thing that is gone. */
export type GoneRequest = {
  mode: Mode;
  kind: GoneKind;
  reason: GoneReason;
  /**
   * The word this mode uses for one item — "stay", "property", "job". Left
   * out, a sensible default is used; a mode page should pass its registry's
   * `itemNoun` so Buy says "property" and not "listing".
   */
  itemNoun?: string;
  /** Where it was, in words: "Kothrud, Pune". Used in the sentence when known. */
  where?: string;
};

/** One live thing we can offer instead. */
export type SimilarItem = {
  /** The database id, used as the list key. */
  id: string;
  /** What the visitor reads. */
  title: string;
  /** Where it goes, always built through `href()`. */
  to: Route;
  /** The place line under the title: "Kothrud, Pune". */
  where: string;
  /** The price or pay line, already formatted on the server. Optional. */
  price?: string;
};

/**
 * The shape the data layer fills in.
 *
 * Plain English: finding three similar live listings needs the listings tables,
 * which arrive with migration 003 at the 50 % checkpoint. So this file names
 * the job and does not do it. When the real lookup exists it is passed in from
 * the data layer, and nothing in here changes.
 */
export type SimilarLiveLookup = (
  request: GoneRequest,
  count: number,
) => Promise<readonly SimilarItem[]>;

/**
 * The stand-in until the listings tables exist. It answers honestly — nothing —
 * rather than inventing three items, and the screen simply leaves that row out.
 */
export const noSimilarLiveYet: SimilarLiveLookup = async () => [];

/** Everything a page needs to draw the "gone for good" screen. */
export type GoneScreen = {
  /** Always 410. See the note at the top of this file about who puts it on the wire. */
  status: typeof GONE_STATUS;
  /** Which Spot scene to draw. */
  scene: typeof GONE_SCENE;
  /** The headline. */
  title: string;
  /** One honest sentence about what happened. */
  body: string;
  /** The one useful button. */
  action: { label: string; to: Route };
  /** Up to three live items to look at instead. Never more, sometimes none. */
  similar: SimilarItem[];
  /** What to put in the page's robots setting. */
  robots: typeof GONE_ROBOTS;
};

/** The default word for one item, when the mode's own noun was not passed in. */
const DEFAULT_NOUN: Record<GoneKind, string> = {
  listing: "listing",
  job: "job",
  place: "page",
};

/** One sentence per reason. `{noun}` and `{where}` are filled in below. */
const REASONS: Record<GoneReason, { title: string; body: string }> = {
  expired: {
    title: "This one has expired",
    body: "Every {noun} runs for thirty days, and this one was not renewed. It is gone for good, so here is what is live {where} right now.",
  },
  rented: {
    title: "This one is taken",
    body: "The owner has let it, so it is gone for good. Here is what is still free {where}.",
  },
  sold: {
    title: "This one has sold",
    body: "The owner has sold it, so it is gone for good. Here is what is still on the market {where}.",
  },
  filled: {
    title: "This job has been filled",
    body: "The employer has hired, so this post is gone for good. Here is who else is hiring {where}.",
  },
  removed: {
    title: "This one was taken down",
    body: "The {noun} was removed and it is not coming back. Here is what is live {where} instead.",
  },
  "too-few": {
    title: "This area is too quiet to have a page",
    body: "We only keep an area page while at least five {noun}s are live in it, so nobody lands on an empty list. This one dropped below that.",
  },
};

/** "in Kothrud, Pune", or "nearby" when we do not know where it was. */
function wherePhrase(where: string | undefined): string {
  return where && where.trim().length > 0 ? `in ${where.trim()}` : "nearby";
}

/** The one button: back to the live results for this mode. */
function actionFor(request: GoneRequest): { label: string; to: Route } {
  const noun = request.itemNoun ?? DEFAULT_NOUN[request.kind];
  return {
    label: request.kind === "job" ? "See jobs that are open" : `See ${noun}s that are live`,
    to: href(`/${request.mode}/search`),
  };
}

/**
 * Build the "gone for good" screen.
 *
 * It never throws. If the similar-items lookup fails — the database is having a
 * moment, say — the screen still comes back, just without the extra row. A
 * visitor who asked for something that is gone must not then be shown a bare
 * browser error on top of it.
 */
export async function gone(
  request: GoneRequest,
  lookup: SimilarLiveLookup = noSimilarLiveYet,
): Promise<GoneScreen> {
  const noun = request.itemNoun ?? DEFAULT_NOUN[request.kind];
  const words = REASONS[request.reason];

  let similar: SimilarItem[] = [];
  try {
    const found = await lookup(request, SIMILAR_COUNT);
    // Three at most, whatever the lookup hands back.
    similar = found.slice(0, SIMILAR_COUNT);
  } catch {
    similar = [];
  }

  return {
    status: GONE_STATUS,
    scene: GONE_SCENE,
    title: words.title,
    body: words.body.replace(/\{noun\}/g, noun).replace(/\{where\}/g, wherePhrase(request.where)),
    action: actionFor(request),
    similar,
    robots: GONE_ROBOTS,
  };
}

/**
 * The headers that go with a 410, wherever one is sent from.
 *
 * `x-robots-tag` is the header form of the noindex rule, so it works even when
 * the answer has no HTML in it at all — which is the case for a route handler
 * and for the proxy.
 */
export function goneHeaders(): Record<string, string> {
  return {
    "x-robots-tag": GONE_ROBOTS,
    // A gone address stays gone, but not for so long that a mistake is
    // un-fixable. One hour at the visitor, revalidated after that.
    "cache-control": "public, max-age=3600, must-revalidate",
  };
}

/**
 * A genuine 410 on the wire, for the two places that can send one: our own
 * route handlers, and `src/proxy.ts`.
 *
 * Give it a body when the caller has one to send (JSON from a route handler,
 * say). With no body it is a bare, correct 410, which is all a search engine
 * needs to drop the address.
 */
export function goneResponse(screen: GoneScreen, body: BodyInit | null = null): Response {
  return new Response(body, { status: screen.status, headers: goneHeaders() });
}
