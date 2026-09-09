import { absoluteUrl } from "@/server/seo/site";
import { SCHEMA_CONTEXT, type SchemaDocument } from "./types";

/**
 * The trail back up: country, city, area, and the page you are on.
 *
 * Plain English: a breadcrumb is the little row of links at the top of a page
 * that shows where you are — "Stay · India · Hyderabad · Gachibowli". This
 * builder turns that same row into the machine version of it, which is what a
 * search engine prints instead of the raw address under a result.
 *
 * ── The rule attached to it ─────────────────────────────────────────────────
 * The data must mirror a trail the reader can actually see on the page. A
 * breadcrumb in the data that is not on the screen is a claim about the page
 * that the page does not keep, and it is treated as exactly that. So a page
 * calls this with the same list it renders, never a longer one.
 *
 * The last step is the page itself and carries no link, which is how the
 * vocabulary says "you are here".
 */

/** One step of the trail. `path` is the site's own address, starting with "/". */
export type BreadcrumbStep = {
  readonly name: string;
  readonly path: string;
};

/**
 * The trail, as machine-readable data.
 *
 * Returns nothing for a trail of one step: the top level has nothing above it,
 * and a one-item breadcrumb is noise.
 */
export function breadcrumbSchema(trail: readonly BreadcrumbStep[]): SchemaDocument | null {
  if (trail.length < 2) return null;

  return {
    "@context": SCHEMA_CONTEXT,
    "@type": "BreadcrumbList",
    itemListElement: trail.map((step, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: step.name,
      // The final step is the page itself, so it has no destination.
      item: index === trail.length - 1 ? undefined : absoluteUrl(step.path),
    })),
  } as SchemaDocument;
}
