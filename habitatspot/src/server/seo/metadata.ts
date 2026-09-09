import type { Metadata } from "next";

import { isMode, type Mode } from "@/lib/mode";
import { isPrivatePath } from "./privateAreas";
import {
  BRAND_SENTENCE,
  SITE_DESCRIPTION,
  SITE_LOCALE,
  SITE_NAME,
  absoluteUrl,
  shareImage,
  type ShareImageVariant,
} from "./site";

/**
 * The one place a page's title, description and canonical link are built.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * A PAGE NEVER TYPES ITS OWN TITLE. IT ASKS FOR ONE.
 *
 * Plain English: sixty-nine pages each writing their own head section is
 * sixty-nine chances to forget the canonical link, point a share picture at
 * nothing, or quietly let a private page into the search results. So every page
 * calls one of the two functions below and gets the whole set — title,
 * description, canonical link, share picture, and the indexing instruction —
 * built the same way every time.
 *
 *   const metadata = pageMetadata({ title: …, description: …, path: "/pricing" })
 *   const metadata = privatePageMetadata({ title: "Settings", path: "/me/settings" })
 *
 * Two rules this file exists to keep (build plan, Part 6.1):
 *
 *  1. **A self-referencing canonical on every indexable page.** The canonical
 *     link is the page saying "this address is the real one" — which is what
 *     stops a filtered copy, a tracking link or an accidental duplicate from
 *     competing with the page itself.
 *  2. **No snippet limits, anywhere, ever.** `max-snippet`, `max-image-preview`
 *     and `max-video-preview` all tell a search engine how much of us it may
 *     quote. We want to be quoted: an answer engine that may show two lines of
 *     our page is an answer engine that sends us the reader. A unit test fails
 *     the build if one of those words appears in what this file produces.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/** What a page tells this module about itself. */
export type PageMetadataInput = {
  /**
   * The page's own title, without the site name — the template in the root
   * layout adds " · HabitatSpot". Aim for roughly fifty characters before that
   * suffix, with the thing the page is about at the front.
   */
  title: string;
  /**
   * One honest sentence about the page, roughly 120–160 characters. It is what
   * a person reads under the blue link, so it is written for them, not for a
   * machine counting words.
   */
  description: string;
  /** The page's own address, starting with "/". This becomes the canonical. */
  path: string;
  /**
   * Which of the four share pictures fits. A mode page passes its mode; the
   * shared pages take the neutral one.
   */
  share?: ShareImageVariant | Mode;
  /**
   * A share picture built for this one item, when there is one — the route at
   * `/api/og/…` composes those for listings and jobs. Overrides `share`.
   */
  shareImageUrl?: string;
  /** The kind of thing this page is, for the share card. Rarely needed. */
  ogType?: "website" | "article";
  /**
   * A page that exists but should not be listed, even though it is public — an
   * old address kept alive, say. Almost never used: the private areas are
   * already known by name in `privateAreas.ts`.
   */
  index?: boolean;
};

/** Every share picture, for the two card formats that read them. */
function imagesFor(input: PageMetadataInput) {
  if (input.shareImageUrl) {
    return [{ url: input.shareImageUrl, width: 1200, height: 630, alt: input.title }];
  }
  const variant: ShareImageVariant = isMode(input.share) ? input.share : (input.share ?? "root");
  return [shareImage(variant)];
}

/**
 * The metadata for a page a search engine is welcome to list.
 *
 * The canonical always points at this page's own address, built from the one
 * site address — so a share link with a tracking tail on it, or the same page
 * reached through a filter, both point back here.
 */
export function pageMetadata(input: PageMetadataInput): Metadata {
  const canonical = absoluteUrl(input.path);
  const images = imagesFor(input);
  // A page inside a private area can never be marked indexable by mistake: the
  // one list in privateAreas.ts wins over anything a page asks for.
  const indexable = (input.index ?? true) && !isPrivatePath(input.path);

  return {
    title: input.title,
    description: input.description,
    alternates: { canonical },
    // No max-snippet, no max-image-preview, no max-video-preview. See the note
    // at the top of this file: limiting what may be quoted also limits the
    // answer engines, and they are how a new marketplace gets read at all.
    robots: indexable
      ? { index: true, follow: true }
      : { index: false, follow: true },
    openGraph: {
      type: input.ogType ?? "website",
      siteName: SITE_NAME,
      locale: SITE_LOCALE,
      url: canonical,
      title: input.title,
      description: input.description,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description: input.description,
      images: images.map((image) => image.url),
    },
  };
}

/**
 * The metadata for a page that must stay out of the search results.
 *
 * `noindex, follow`: do not list this page, but do follow the links out of it.
 * The same address is also refused in `robots.txt`, from the same one list.
 */
export function privatePageMetadata(input: {
  title: string;
  /** Optional. Private pages rarely need a sentence, but a few read better with one. */
  description?: string;
  path: string;
}): Metadata {
  return {
    title: input.title,
    description: input.description,
    alternates: { canonical: absoluteUrl(input.path) },
    robots: { index: false, follow: true },
    // Nothing here is meant to be shared, so no picture and no card is offered.
    openGraph: undefined,
    twitter: undefined,
  };
}

/**
 * The site-wide defaults, used by the root layout.
 *
 * The brand sentence is the description of the site as a whole. Individual
 * pages replace it with their own; what they inherit is the site name, the
 * title template and the one address everything else is measured from.
 */
export function siteMetadataDefaults(): Metadata {
  return {
    title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
    description: SITE_DESCRIPTION,
    applicationName: SITE_NAME,
  };
}

/** The brand sentence, re-exported so a page never has to know where it lives. */
export { BRAND_SENTENCE };
