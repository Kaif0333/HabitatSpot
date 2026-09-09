import type { Route } from "next";

import { href, hrefFrom } from "@/lib/href";
import { MODES, MODE_META, type Mode } from "@/lib/mode";
import { SITEMAP_CHILDREN, SITEMAP_INDEX_PATH } from "@/server/seo/sitemaps";

/**
 * The footer's link lists, written down once.
 *
 * Plain English: the footer is the map of the site for anybody who could not
 * find what they wanted higher up, and it is the place a regulator, a search
 * engine and a worried visitor all look first. Keeping the lists here rather
 * than inside the markup means the footer's shape is one small thing to read
 * and to argue about, and every address still goes through `href()`, which is
 * the one place an internal address is built.
 */

export type SiteLink = {
  readonly href: Route;
  /** What the person reads. A link always says where it goes. */
  readonly label: string;
};

/**
 * The six documents at `/legal`. Five of them are the legal set proper; the
 * accessibility statement is the sixth, added because a marketplace is
 * expected to publish one and it costs us nothing to be straight about it.
 */
export const LEGAL_LINKS: readonly SiteLink[] = [
  { href: href("/legal/terms"), label: "Terms of use" },
  { href: href("/legal/privacy"), label: "Privacy notice" },
  { href: href("/legal/community-rules"), label: "Community rules" },
  { href: href("/legal/cookies"), label: "Cookies and storage" },
  { href: href("/legal/refunds"), label: "Refunds and cancellation" },
  { href: href("/legal/accessibility"), label: "Accessibility statement" },
];

/** The Trust & Safety Centre and the three desks inside it. */
export const TRUST_LINKS: readonly SiteLink[] = [
  { href: href("/trust"), label: "Trust & Safety Centre" },
  { href: href("/trust/report"), label: "Report a listing or a job" },
  { href: href("/trust/grievance"), label: "Grievance Officer" },
  { href: href("/trust/takedown"), label: "Legal takedown requests" },
];

/** What the company itself is, and how to reach it. */
export const COMPANY_LINKS: readonly SiteLink[] = [
  { href: href("/how-it-works"), label: "How HabitatSpot works" },
  { href: href("/pricing"), label: "Prices" },
  { href: href("/about"), label: "About HabitatSpot" },
  { href: href("/contact"), label: "Contact us" },
  // `/help` takes an optional tail, which the framework's link check cannot
  // describe on its own, so the pieces are handed over instead.
  { href: hrefFrom(["help"]), label: "Help centre" },
];

/* ---------------------------------------------------------------------------
   The sitemap link in the footer
   ------------------------------------------------------------------------ */

/** Where the footer's sitemap link goes, and what it says, for one mode. */
export type SitemapLink = {
  /** A plain file rather than a page, so it is written as an ordinary address. */
  readonly path: string;
  readonly label: string;
};

/**
 * The sitemap link, worked out per mode.
 *
 * Plain English: a sitemap is the list search engines read to find every page
 * we have. There is meant to be one per mode — `/sitemap-stay.xml` and its two
 * companions — and those are built from live listings by a later piece of work.
 * Until they exist, pointing at one would be a link to nothing, which is worse
 * than useless: it wastes a search engine's visit and it is counted against us.
 *
 * So the footer asks this table, which reads the one declaration of what the
 * sitemaps are (`src/server/seo/sitemaps.ts`). While a mode's own file is not
 * being served, the link is the index instead — which answers today, and which
 * lists each mode's file the moment it appears. Nothing here needs changing on
 * that day; the link simply becomes the per-mode one.
 */
export const SITEMAP_LINK_BY_MODE: Record<Mode, SitemapLink> = Object.fromEntries(
  MODES.map((mode) => {
    const child = SITEMAP_CHILDREN.find((one) => one.id === mode);
    return [
      mode,
      child?.live
        ? { path: child.path, label: `Sitemap for ${MODE_META[mode].short}` }
        : { path: SITEMAP_INDEX_PATH, label: "Sitemap" },
    ];
  }),
) as Record<Mode, SitemapLink>;
