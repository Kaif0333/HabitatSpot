import { SITEMAP_HEADERS, buildSitemapIndexXml } from "@/server/seo/sitemaps";

/**
 * `/sitemap.xml` — the index.
 *
 * Plain English: this is the short list a search engine reads first. It does
 * not contain a single page of the site; it points at the child sitemaps that
 * do, so that the list of every listing can grow to any size without this file
 * changing. `robots.txt` names this address and only this one.
 *
 * It lists only the children that actually answer today. Pointing a crawler at
 * a file that is not there wastes the visit and is recorded against the site,
 * so the four children built from live data appear the day HS-052 builds them —
 * one flag in `src/server/seo/sitemaps.ts`.
 *
 * Written by hand rather than through the framework's `sitemap.ts` convention
 * because that convention can only produce a plain list of addresses. An index
 * is a different document, and the framework has no way to write one.
 *
 * The handler takes no request and reads nothing live, so it is prepared once
 * when the site is built and served from there.
 */
export function GET(): Response {
  return new Response(buildSitemapIndexXml(), { headers: SITEMAP_HEADERS });
}
