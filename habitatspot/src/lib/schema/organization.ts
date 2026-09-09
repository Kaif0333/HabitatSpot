import { entityFact } from "@/content/legal/entity";
import { BRAND_SENTENCE, SITE_NAME, SITE_URL, absoluteUrl } from "@/server/seo/site";
import { SCHEMA_CONTEXT, withoutEmptyFields, type SchemaDocument, type SchemaObject } from "./types";

/**
 * Who we are, said once, in the way a machine reads it.
 *
 * Plain English: two blocks go on every page of the site. `Organization` says
 * who runs it; `WebSite` says what the site itself is. Everything else on the
 * site refers back to these two by their identifier instead of repeating them,
 * which is what stops a search engine from thinking there are four different
 * HabitatSpots.
 *
 * The description is the brand sentence, word for word. That is deliberate and
 * it is checked by a test: an answer engine that finds three slightly different
 * descriptions of a company learns that none of them is the company's own.
 */

/** The identifier every other block points at when it means "us". */
export const ORGANIZATION_ID = `${SITE_URL}/#organization`;

/** The identifier for the site as a thing in its own right. */
export const WEBSITE_ID = `${SITE_URL}/#website`;

/**
 * Our profiles elsewhere on the web.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * EMPTY TODAY, ON PURPOSE. A link here to a page that is not ours — or that
 * does not exist yet — is a claim we cannot back, and an empty list is dropped
 * before the block is printed, so nothing half-finished reaches a page.
 *
 * ── How the founder fills it in, on the day the profiles exist ──────────────
 * Four profiles, in this order, one address each:
 *
 *     LinkedIn company page · X · Instagram · YouTube channel
 *
 * Paste the full public address of each — `https://www.linkedin.com/company/…`,
 * not the editing address you see while signed in — between the brackets below,
 * one per line, in that order. Nothing else in the code changes: the block on
 * every page picks them up on the next deployment.
 *
 * The rule from the build plan is that the **name, the logo and the one-line
 * description are byte-identical on all four**: the name is "HabitatSpot", the
 * logo is the same square picture this file already points at
 * (`/icons/icon-512.png`), and the one-line description is the single sentence
 * written out in `docs/launch-checklist.md` — copied and pasted, not retyped.
 * It is shorter than the brand sentence below on purpose: a profile bio is
 * capped at about 150 characters and the brand sentence does not fit, so a
 * second, shorter sentence is agreed once and then never varied. That sameness
 * is the whole point: it is how a search engine learns that four profiles and
 * one website are one company rather than five strangers with similar names.
 *
 * Step by step, with the day each step must happen, in `docs/launch-checklist.md`.
 * ─────────────────────────────────────────────────────────────────────────────
 */
export const SAME_AS: readonly string[] = [
  // LinkedIn company page
  // X
  // Instagram
  // YouTube channel
];

/**
 * How to reach a person, when the founder has supplied the address.
 *
 * Indian law expects a published name and contact for the grievance officer.
 * The name is supplied; the email address waits for the domain. Until then this
 * block is left out entirely rather than published half-finished — the
 * grievance desk on the site is the route, and it is linked from every page.
 */
function contactPoints(): SchemaObject[] {
  const email = entityFact("grievanceOfficerEmail").value;
  if (!email) return [];

  return [
    withoutEmptyFields({
      "@type": "ContactPoint",
      contactType: "Grievance officer",
      name: entityFact("grievanceOfficerName").value ?? undefined,
      email,
      url: absoluteUrl("/trust/grievance"),
      availableLanguage: ["English"],
    }),
  ];
}

/** The company. One block, on every page. */
export function organizationSchema(): SchemaDocument {
  return withoutEmptyFields({
    "@context": SCHEMA_CONTEXT,
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: SITE_NAME,
    // Only present once the business is registered — see src/content/legal/entity.ts.
    legalName: entityFact("legalName").value ?? undefined,
    url: absoluteUrl("/"),
    description: BRAND_SENTENCE,
    logo: {
      "@type": "ImageObject",
      url: absoluteUrl("/icons/icon-512.png"),
      width: 512,
      height: 512,
    },
    image: absoluteUrl("/og/root-1200x630.jpg"),
    sameAs: SAME_AS,
    contactPoint: contactPoints(),
  }) as SchemaDocument;
}

/**
 * The site itself.
 *
 * The search action is on the front door and nowhere else (build plan, Part
 * 6.1). It tells a machine where a search on this site goes. Google retired the
 * rich result that used to be drawn from it in November 2024, so this is
 * machine clarity rather than a feature: it costs one line and it is true.
 */
export function websiteSchema(options: { withSearchAction?: boolean } = {}): SchemaDocument {
  const searchTarget = `${SITE_URL}/stay/search?where={search_term_string}`;

  return withoutEmptyFields({
    "@context": SCHEMA_CONTEXT,
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: absoluteUrl("/"),
    name: SITE_NAME,
    description: BRAND_SENTENCE,
    inLanguage: "en",
    publisher: { "@type": "Organization", "@id": ORGANIZATION_ID },
    potentialAction: options.withSearchAction
      ? [
          {
            "@type": "SearchAction",
            target: {
              "@type": "EntryPoint",
              urlTemplate: searchTarget,
            },
            // The odd spelling is the vocabulary's own: this names the
            // placeholder used in the address above.
            "query-input": "required name=search_term_string",
          },
        ]
      : undefined,
  }) as SchemaDocument;
}

/**
 * The two blocks every page carries, in one call.
 *
 * The root layout mounts this once, which is what "on every page" means. It
 * never carries the search action, because the layout is the same on all
 * sixty-nine pages and the action belongs on the front door alone.
 */
export function siteWideSchema(options: { withSearchAction?: boolean } = {}): SchemaDocument[] {
  return [organizationSchema(), websiteSchema(options)];
}

/**
 * The search action on its own, for the front door to add.
 *
 * It carries the same identifier as the block the layout already printed, so a
 * machine reads the two as one thing rather than as two websites. This is how
 * the front door gets the action without every other page getting it too.
 *
 * The chooser page (HS-019) mounts it:  <JsonLd data={searchActionSchema()} />
 */
export function searchActionSchema(): SchemaDocument {
  return websiteSchema({ withSearchAction: true });
}
