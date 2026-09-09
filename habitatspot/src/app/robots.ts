import type { MetadataRoute } from "next";

import { PRIVATE_AREAS } from "@/server/seo/privateAreas";
import { SITEMAP_INDEX_PATH } from "@/server/seo/sitemaps";
import { SITE_URL, absoluteUrl } from "@/server/seo/site";

/**
 * `robots.txt` — what we ask crawlers to leave alone.
 *
 * Plain English: this file is a request, not a lock. It tells well-behaved
 * crawlers which addresses are worth their time and which are somebody's own
 * private pages. The real protection on those pages is the session check in the
 * data layer, on every read; this file only keeps them out of search results.
 *
 * Two decisions are written into it, and both are deliberate.
 *
 * ── 1. We allow every reputable crawler, training bots included ──────────────
 * Founder decision, 2 September 2026, recorded in `docs/decisions.md`.
 * OpenAI's, Anthropic's, Perplexity's, Google's and Apple's crawlers may all
 * read us. A new marketplace with no brand is found by being quoted, and a
 * crawler we block is an answer engine that cannot cite us. Abusive crawlers
 * are blocked at the hosting firewall, where a block is a fact rather than a
 * polite request.
 *
 * They are named below rather than left to the "everyone" rule, because naming
 * them is what makes the decision visible: nobody can quietly add a block later
 * without deleting a line that says, in words, why it is there.
 *
 * ── 2. We do NOT ship an `llms.txt` file ─────────────────────────────────────
 * Build plan, Part 6.1. `llms.txt` is a proposed file listing a site's content
 * for large language models. It is not used: Google has said publicly that it
 * does not read one, and a measurement across roughly 137,000 sites found 97 %
 * of them received no request for the file at all. Writing one would be a
 * second, hand-maintained copy of the sitemap that nothing reads and that
 * quietly falls out of date.
 *
 * This note is here so that the decision is found by the next person who
 * wonders. If that changes — if a search or answer engine states that it reads
 * the file — the decision changes with it, and this comment is what gets
 * updated first.
 *
 * ── The trap this file cannot see ───────────────────────────────────────────
 * The hosting platform has its own "block AI bots" switch, and it overrides
 * everything written here without saying so. It must stay OFF. That is checked
 * by hand at every deployment and is listed as an acceptance check on HS-098.
 */

/**
 * The reputable crawlers we name and allow.
 *
 * Search crawlers first, then the ones that read for answer engines and for
 * training. Every one of them is here because we want to be read by it.
 */
const NAMED_CRAWLERS = [
  // Search
  "Googlebot",
  "Googlebot-Image",
  "Bingbot",
  "Applebot",
  "DuckDuckBot",
  "YandexBot",
  "Baiduspider",
  // Answer engines and training. Allowed on purpose — see the note above.
  "Google-Extended",
  "GPTBot",
  "ChatGPT-User",
  "OAI-SearchBot",
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "Applebot-Extended",
  "PerplexityBot",
  "Perplexity-User",
  "CCBot",
  "meta-externalagent",
  "Amazonbot",
  "cohere-ai",
  "Diffbot",
  "Timpibot",
];

/**
 * The bots that draw the little preview card when a link is pasted.
 *
 * These are not crawlers. They fetch one address, and only because a person
 * pasted it into a message. They get their own rule for one reason: the share
 * picture for a listing is composed at `/api/og/…` with the item's own words in
 * the address, and the two rules below would refuse it — leaving every link
 * anyone shares with a blank grey box where the picture should be.
 *
 * They still may not touch anything private. The list is the same one.
 */
const UNFURL_BOTS = [
  "facebookexternalhit",
  "Twitterbot",
  "LinkedInBot",
  "Slackbot",
  "Slackbot-LinkExpanding",
  "Discordbot",
  "TelegramBot",
  "WhatsApp",
  "Pinterestbot",
  "redditbot",
  "SkypeUriPreview",
];

/**
 * Address shapes that are refused as well as the private areas.
 *
 * A filtered search can be shared — the filters live in the address on purpose
 * — but no filtered address is a page of its own. Every one of them
 * canonicalises back to the clean page, and there is nothing for a crawler to
 * gain by fetching thousands of combinations of them.
 */
const REFUSED_PATTERNS = [
  "/*?", // anything carrying a "?" — a filter, a sort, a tracking tail
];

/** Every address we ask crawlers not to fetch, in one list. */
function disallowList(): string[] {
  return [...PRIVATE_AREAS.map((area) => area.prefix), ...REFUSED_PATTERNS];
}

export default function robots(): MetadataRoute.Robots {
  const disallow = disallowList();
  // The share-picture route sits under /api/, which is otherwise refused. The
  // longer, more specific line wins, which is how a picture stays fetchable.
  const allow = ["/", "/api/og/"];

  return {
    rules: [
      // Everyone, including crawlers nobody has heard of yet.
      { userAgent: "*", allow, disallow },
      // The ones we name, so the decision to allow them is written down.
      { userAgent: NAMED_CRAWLERS, allow, disallow },
      // The preview bots: everything private is still refused, but a link
      // somebody pasted may fetch its own picture, query and all.
      {
        userAgent: UNFURL_BOTS,
        allow,
        disallow: PRIVATE_AREAS.map((area) => area.prefix),
      },
    ],
    sitemap: absoluteUrl(SITEMAP_INDEX_PATH),
    // Which of our addresses is the real one, for the few crawlers that read it.
    host: new URL(SITE_URL).host,
  };
}
