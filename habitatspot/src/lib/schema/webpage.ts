import { SITE_LOCALE, absoluteUrl } from "@/server/seo/site";
import { breadcrumbSchema, type BreadcrumbStep } from "./breadcrumbs";
import { ORGANIZATION_ID, WEBSITE_ID } from "./organization";
import { SCHEMA_CONTEXT, withoutEmptyFields, type SchemaDocument, type SchemaValue } from "./types";

/**
 * "This page, on this site, run by this company."
 *
 * Plain English: the root layout already says who we are (`Organization`) and
 * what the site is (`WebSite`). This builder adds the third sentence — what
 * *this particular page* is — and, most importantly, ties it back to the other
 * two by their identifier instead of describing us all over again.
 *
 * Why it is worth the twenty lines: an answer engine reading one of our pages
 * in isolation has no way of knowing it belongs to the same site as the page it
 * read yesterday, unless the page says so. `isPartOf` and `publisher` are that
 * sentence. Nothing here is a rich result and nothing here is a ranking trick;
 * it is machine clarity, which is exactly what the sitemap rows ask for on
 * `/trust`, `/trust/grievance` and each of the six legal documents.
 *
 * ── The two rules attached to it ────────────────────────────────────────────
 *  1. `name` and `description` are the page's real title and its real meta
 *     description — the same words, not a second version written for machines.
 *     Two descriptions of one page is how a page ends up with none.
 *  2. A trail is only passed in when the reader can see that trail on the page.
 *     See the note in `breadcrumbs.ts`: a breadcrumb in the data that is not on
 *     the screen is a claim the page does not keep.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/** What a page tells this builder about itself. */
export type WebPageInput = {
  /** The page's own title — the same words the reader sees and the tab shows. */
  readonly name: string;
  /** The page's meta description, word for word. Left out when there is none. */
  readonly description?: string;
  /** The site's own address for this page, starting with "/". */
  readonly path: string;
  /**
   * The trail back up, when the page shows one. Passed straight to
   * `breadcrumbSchema`, so a trail of one step is quietly dropped.
   */
  readonly trail?: readonly BreadcrumbStep[];
  /** The day the page's content last genuinely changed, as 2026-09-08. */
  readonly dateModified?: string;
};

/** The identifier this page is known by. Written once so it cannot drift. */
export function webPageId(path: string): string {
  return `${absoluteUrl(path)}#webpage`;
}

/** The identifier of this page's trail, when it has one. */
function breadcrumbId(path: string): string {
  return `${absoluteUrl(path)}#breadcrumb`;
}

/**
 * The page block, and its trail when it has one.
 *
 * Returns a small list rather than one block on purpose. The trail is printed
 * as a `BreadcrumbList` in its own right — which is the shape search engines
 * document — while the page block points at it by identifier, so the two are
 * read as one page and not as two unrelated claims.
 *
 * A page mounts the whole list in one line:
 *
 *     <JsonLd id="hs-webpage" data={webPageSchema({ … })} />
 */
export function webPageSchema(input: WebPageInput): SchemaDocument[] {
  const url = absoluteUrl(input.path);
  const trail = breadcrumbSchema(input.trail ?? []);

  const page = withoutEmptyFields({
    "@context": SCHEMA_CONTEXT,
    "@type": "WebPage",
    "@id": webPageId(input.path),
    url,
    name: input.name,
    description: input.description,
    inLanguage: SITE_LOCALE,
    isPartOf: { "@type": "WebSite", "@id": WEBSITE_ID },
    publisher: { "@type": "Organization", "@id": ORGANIZATION_ID },
    dateModified: input.dateModified,
    breadcrumb: trail ? { "@type": "BreadcrumbList", "@id": breadcrumbId(input.path) } : undefined,
  }) as SchemaDocument;

  if (!trail) return [page];

  // The same trail, given a name of its own so the block above can point at it.
  const named: Record<string, SchemaValue> = { ...trail, "@id": breadcrumbId(input.path) };
  return [page, named as unknown as SchemaDocument];
}
