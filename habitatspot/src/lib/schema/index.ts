/**
 * Machine-readable data — the whole list, in one door.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * WE EMIT EXACTLY WHAT THE BUILD PLAN'S TABLE (Part 6.1) LISTS, AND NOTHING ELSE.
 *
 * | Where                                   | What we emit                    |
 * |-----------------------------------------|---------------------------------|
 * | Every page                              | Organization + WebSite          |
 * | A page the sitemap row asks it of       | WebPage, tied to both by identifier |
 * | Every page below the top level          | BreadcrumbList                  |
 * | Stay and Buy listing detail             | RealEstateListing (coarse point)|
 * | Job detail — single pages only          | JobPosting                      |
 * | Area, landmark, city and category pages | ItemList of what is linked      |
 * | Guide pieces                            | Article, real author, real date |
 * | Nowhere at all                          | FAQPage · Review · AggregateRating |
 *
 * The `WebPage` row is the one addition the build plan's table does not spell
 * out and the sitemap rows do: `/trust`, `/trust/grievance` and each of the six
 * legal documents are listed as "WebPage + Organization" or plain "WebPage".
 * It is not a rich result and it never will be — it is the sentence that says
 * this page belongs to this site, run by this company, for a machine reading
 * one page of ours in isolation. Added by HS-098; see `webpage.ts`.
 *
 * The bottom row is the important one. Google retired the FAQ rich result for
 * sites like ours; marking up our own opinion of ourselves with a review or a
 * rating is against the rules and is a manual penalty waiting to happen; and
 * there is no such thing as "AI schema", however often it is sold.
 *
 * `JobPosting` goes on a single job page and never on a list. Putting it on a
 * list of jobs is the fastest way to lose the whole site's eligibility for the
 * jobs box, which for a jobs marketplace is most of the traffic.
 *
 * This ticket (HS-031) builds the site-wide half — Organization, WebSite and
 * BreadcrumbList. HS-051 builds the per-page half against the same table.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export { JsonLd, type JsonLdProps } from "./JsonLd";

export {
  ORGANIZATION_ID,
  SAME_AS,
  WEBSITE_ID,
  organizationSchema,
  searchActionSchema,
  siteWideSchema,
  websiteSchema,
} from "./organization";

export { breadcrumbSchema, type BreadcrumbStep } from "./breadcrumbs";

export { webPageId, webPageSchema, type WebPageInput } from "./webpage";

export {
  SCHEMA_CONTEXT,
  withoutEmptyFields,
  type SchemaDocument,
  type SchemaObject,
  type SchemaValue,
} from "./types";
