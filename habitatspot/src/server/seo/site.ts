import { MODES, type Mode } from "@/lib/mode";

/**
 * The facts every search-engine file on the site starts from.
 *
 * Plain English: a search engine, a chat app and an email client all need to
 * know one thing before anything else — the single web address this site
 * answers on. Get that wrong and share pictures break, the canonical link
 * points at the wrong place, and two copies of the site compete with each
 * other in the results. So it is read once, here, and never typed again.
 *
 * The domain is not bought yet (founder answer 9, 8 September 2026). Until it
 * is, the site lives at habitatspot.vercel.app and that is what every canonical
 * link, sitemap entry and share picture says. Buying the domain is one
 * environment variable — `NEXT_PUBLIC_SITE_URL` — and nothing else changes.
 */

/** Where the site lives while the domain is not bought. Founder answer 9. */
const FALLBACK_SITE_URL = "https://habitatspot.vercel.app";

/** Tidies an address into "https://host" with no trailing slash. */
function normalise(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  try {
    const parsed = new URL(trimmed);
    return `${parsed.origin}${parsed.pathname === "/" ? "" : parsed.pathname.replace(/\/+$/, "")}`;
  } catch {
    return FALLBACK_SITE_URL;
  }
}

/**
 * The one true address of the site, with no trailing slash.
 *
 * Read from the environment so preview builds, the laptop and the live site can
 * each say the truth about themselves. If the setting is missing or malformed
 * we fall back to the hosting address rather than to nothing: a canonical link
 * pointing at a real page is always better than no canonical link at all.
 */
export const SITE_URL: string = normalise(process.env.NEXT_PUBLIC_SITE_URL ?? FALLBACK_SITE_URL);

/** The name a search engine and a share card print above everything else. */
export const SITE_NAME = "HabitatSpot";

/**
 * The brand sentence, word for word.
 *
 * Build plan, Part 6.1: this exact sentence goes on the home page, on the About
 * page and into the Organization data. Word for word means word for word — an
 * answer engine that sees three slightly different descriptions of us learns
 * that none of them is authoritative.
 */
export const BRAND_SENTENCE =
  "HabitatSpot is a zero-brokerage marketplace where owners, sellers and employers deal directly with seekers — no brokers, no consultancy fees, with on-site chat and contact masking.";

/** The site-wide description, used when a page has not written its own. */
export const SITE_DESCRIPTION =
  "Rooms, land and work, straight from the person who owns them. No brokerage, no money between users, and contact details stay hidden until both sides want to share them.";

/** The site's one language at launch. Build plan, Part 3, decision 1. */
export const SITE_LOCALE = "en";

/**
 * Turns an internal path into the full address a machine can follow.
 *
 * Sitemaps, canonical links, structured data and share pictures all need the
 * whole address, not the path — a relative address in any of those places is
 * either ignored or, worse, resolved against the wrong domain.
 */
export function absoluteUrl(path: string): string {
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const withSlash = path.startsWith("/") ? path : `/${path}`;
  // "/" is written as the bare host, which is the form search engines index.
  return withSlash === "/" ? `${SITE_URL}/` : `${SITE_URL}${withSlash}`;
}

/** The four share pictures that already exist under `public/og`. */
export type ShareImageVariant = "root" | Mode;

/** True for one of the four variants a share picture exists for. */
export function isShareImageVariant(value: unknown): value is ShareImageVariant {
  return value === "root" || (MODES as readonly string[]).includes(value as string);
}

/**
 * The share picture for a variant.
 *
 * These are the real files written by `node scripts/export-og.mjs` from the
 * /og-export sheet — one per mode plus the neutral one. A page that has no
 * picture of its own uses the one for its mode, which is why about forty of the
 * sixty-nine pages need no work at all to share properly.
 */
export function shareImage(variant: ShareImageVariant = "root"): {
  url: string;
  width: number;
  height: number;
  alt: string;
} {
  return {
    url: absoluteUrl(`/og/${variant}-1200x630.jpg`),
    width: 1200,
    height: 630,
    alt:
      variant === "root"
        ? "HabitatSpot — stays, property and jobs, direct."
        : `HabitatSpot — ${variant}`,
  };
}

/** The email header band for a variant, for the transactional emails. */
export function emailHeaderImage(variant: ShareImageVariant = "root"): string {
  return absoluteUrl(`/email/${variant}-1200x400.png`);
}
