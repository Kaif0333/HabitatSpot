import { MODES } from "@/lib/mode";
import { href, hrefFrom } from "@/lib/href";
import { absoluteUrl } from "./site";

/**
 * The sitemaps: one index, five children.
 *
 * Plain English: a sitemap is the list we hand a search engine saying "these
 * addresses exist, and this is when each of them last changed". A site our size
 * eventually has more addresses than one file may hold, so the address at
 * `/sitemap.xml` is an *index* — a short list pointing at the five real ones:
 *
 *   /sitemap-static.xml      the pages we wrote by hand: the front door, the
 *                            three mode homes, prices, help, trust, the legal
 *                            documents. This ticket builds it.
 *   /sitemap-stay.xml        every live Stay listing            (HS-052)
 *   /sitemap-buy.xml         every live Buy listing             (HS-052)
 *   /sitemap-jobs.xml        every live job                     (HS-052)
 *   /sitemap-locations.xml   the area, landmark and category pages that are
 *                            above the five-listing threshold   (HS-052)
 *
 * Two rules from the build plan, Part 6.1, that this file keeps:
 *  · **real last-modified dates only.** A made-up date is worse than none: a
 *    search engine that learns our dates are fiction stops reading them. The
 *    hand-written pages change when we deploy, so their date is the moment this
 *    version of the site was built, and nothing else.
 *  · **only pages we actually want listed.** Anything in `privateAreas.ts` is
 *    absent from here by construction, because it is not in the list below.
 *
 * Why these are hand-written route handlers rather than the framework's own
 * `sitemap.ts` convention: that convention can only produce a plain list of
 * addresses (`<urlset>`), and an index is a different document
 * (`<sitemapindex>`). The framework has no way to write one, so we write the
 * XML ourselves — which is also what lets the children keep the plain names the
 * Blueprint asked for, `/sitemap-{mode}.xml`.
 */

/**
 * When this version of the site was built.
 *
 * Read once when the module first loads. Both sitemap routes are prepared
 * ahead of time (they take no request and read nothing live), so that moment is
 * the build — which is exactly the truthful answer to "when did these pages
 * last change?" for pages that only change when we deploy.
 */
export const DEPLOYED_AT = new Date();

/** One address in a sitemap. */
export type SitemapEntry = {
  /** The full address, including https:// and the host. */
  readonly url: string;
  /** When it last really changed. */
  readonly lastModified: Date;
};

/** One of the five children, as the index lists it. */
export type SitemapChild = {
  readonly id: "static" | "stay" | "buy" | "jobs" | "locations";
  /** The address of the child sitemap itself. */
  readonly path: string;
  /** What is in it, in plain words. */
  readonly holds: string;
  /**
   * Whether the child is served yet. The index lists only the ones that
   * answer: pointing a search engine at a missing file wastes the visit and
   * gets logged against us. HS-052 turns the other four on the day they are
   * built from live data.
   */
  readonly live: boolean;
};

export const SITEMAP_CHILDREN = [
  {
    id: "static",
    path: "/sitemap-static.xml",
    holds: "the pages we wrote by hand: the front door, the three mode homes, prices, help, about, contact, trust and the legal documents",
    live: true,
  },
  {
    id: "stay",
    path: "/sitemap-stay.xml",
    holds: "every live Stay listing",
    live: false,
  },
  {
    id: "buy",
    path: "/sitemap-buy.xml",
    holds: "every live Buy listing",
    live: false,
  },
  {
    id: "jobs",
    path: "/sitemap-jobs.xml",
    holds: "every live job",
    live: false,
  },
  {
    id: "locations",
    path: "/sitemap-locations.xml",
    holds: "the area, landmark, city and category pages that have five or more live listings",
    live: false,
  },
] as const satisfies readonly SitemapChild[];

/** The address of the index itself, which is what `robots.txt` points at. */
export const SITEMAP_INDEX_PATH = "/sitemap.xml";

/** The six legal documents, in the order they are listed on the site. */
const LEGAL_DOCUMENTS = [
  "terms",
  "privacy",
  "community-rules",
  "cookies",
  "refunds",
  "accessibility",
] as const;

/**
 * Every hand-written page that belongs in the search results.
 *
 * The list mirrors the "Indexed by Google? Yes" column of the page table in
 * `planning/build/01-sitemap.md`, minus the pages that are built from live data
 * — those are the other four children. Every address is written through the one
 * link helper, so the framework checks at build time that the page exists.
 */
export function staticSitemapPaths(): string[] {
  const paths: string[] = [href("/")];

  for (const mode of MODES) {
    // The mode home, its Spotlight explainer and its guides index.
    paths.push(href(`/${mode}`));
    paths.push(href(`/${mode}/spotlight`));
    // "Rest of the address optional" pages cannot be checked at build time, so
    // they go through the pieces-based helper — the one place that is allowed.
    paths.push(hrefFrom([mode, "guides"]));
  }

  paths.push(href("/pricing"));
  paths.push(href("/how-it-works"));
  paths.push(hrefFrom(["help"]));
  paths.push(href("/about"));
  paths.push(href("/contact"));

  // The public half of the Trust & Safety Centre. The report form, the takedown
  // route, one person's ticket and one owner's appeal are all private.
  paths.push(href("/trust"));
  paths.push(href("/trust/grievance"));

  for (const doc of LEGAL_DOCUMENTS) paths.push(href(`/legal/${doc}`));

  return paths;
}

/** The static child's entries, with the one honest date they all share. */
export function staticSitemapEntries(): SitemapEntry[] {
  return staticSitemapPaths().map((path) => ({
    url: absoluteUrl(path),
    lastModified: DEPLOYED_AT,
  }));
}

/** The five characters XML will not carry raw. */
export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** A plain list of addresses — what each of the five children serves. */
export function buildUrlSetXml(entries: readonly SitemapEntry[]): string {
  const body = entries
    .map(
      (entry) =>
        `  <url>\n    <loc>${escapeXml(entry.url)}</loc>\n    <lastmod>${entry.lastModified.toISOString()}</lastmod>\n  </url>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

/** The index: a list of the child sitemaps that actually answer. */
export function buildSitemapIndexXml(
  children: readonly SitemapChild[] = SITEMAP_CHILDREN,
  lastModified: Date = DEPLOYED_AT,
): string {
  const body = children
    .filter((child) => child.live)
    .map(
      (child) =>
        `  <sitemap>\n    <loc>${escapeXml(absoluteUrl(child.path))}</loc>\n    <lastmod>${lastModified.toISOString()}</lastmod>\n  </sitemap>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</sitemapindex>\n`;
}

/**
 * The headers every sitemap answers with.
 *
 * Kept for a day in a shared cache with a week's grace: a sitemap that is a few
 * hours stale costs nothing, and a sitemap that fails to answer at all is a
 * missed crawl. Written out rather than imported so the two routes cannot drift.
 */
export const SITEMAP_HEADERS: Readonly<Record<string, string>> = {
  "content-type": "application/xml; charset=utf-8",
  "cache-control": "public, max-age=0, s-maxage=86400, stale-while-revalidate=604800",
};
