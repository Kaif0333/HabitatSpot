/**
 * The search-visibility module, in one door.
 *
 * A page asks for its title, its description and its canonical link here and
 * nowhere else (`pageMetadata`), or says plainly that it is private
 * (`privatePageMetadata`). The robots file, the sitemaps and the share-picture
 * route all read from the same handful of facts, so there is one answer to
 * "what address is this site at?" and one answer to "which pages are private?".
 */

export {
  BRAND_SENTENCE,
  SITE_DESCRIPTION,
  SITE_LOCALE,
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
  emailHeaderImage,
  isShareImageVariant,
  shareImage,
  type ShareImageVariant,
} from "./site";

export { PRIVATE_AREAS, isPrivatePath, type PrivateArea } from "./privateAreas";

export {
  pageMetadata,
  privatePageMetadata,
  siteMetadataDefaults,
  type PageMetadataInput,
} from "./metadata";

export {
  DEPLOYED_AT,
  SITEMAP_CHILDREN,
  SITEMAP_HEADERS,
  SITEMAP_INDEX_PATH,
  buildSitemapIndexXml,
  buildUrlSetXml,
  escapeXml,
  staticSitemapEntries,
  staticSitemapPaths,
  type SitemapChild,
  type SitemapEntry,
} from "./sitemaps";
