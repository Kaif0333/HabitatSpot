import { SITEMAP_HEADERS, buildUrlSetXml, staticSitemapEntries } from "@/server/seo/sitemaps";

/**
 * `/sitemap-static.xml` — the pages we wrote by hand.
 *
 * Plain English: the front door, the three mode homes, their Spotlight and
 * guides pages, prices, how it works, help, about, contact, the Trust & Safety
 * Centre, the grievance desk and the six legal documents. Everything a person
 * could read on the day we open, before there is a single listing.
 *
 * Nothing private is here. The list is built from one place
 * (`src/server/seo/sitemaps.ts`), and every address in it is written through
 * the site's one link helper — so a page that gets renamed or removed stops the
 * build instead of leaving a dead address in the sitemap.
 *
 * Every entry carries the same last-modified stamp, and that stamp is honest:
 * these pages change when we deploy, so the moment this version of the site was
 * built is exactly when they last changed.
 */
export function GET(): Response {
  return new Response(buildUrlSetXml(staticSitemapEntries()), { headers: SITEMAP_HEADERS });
}
