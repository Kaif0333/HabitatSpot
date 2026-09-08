import type { Route } from "next";
import { notFound } from "next/navigation";
import { href, hrefFrom } from "@/lib/href";
import { MODES, MODE_META, isMode, type Mode } from "@/lib/mode";

/**
 * The mode registry — everything that differs between Stay, Buy and Jobs, in
 * one file.
 *
 * Plain English: the site has three modes and they share one set of pages. The
 * search page is written once, not three times, so a bug is fixed once. What
 * makes Stay feel like Stay and Jobs feel like Jobs is the words, the pages,
 * the categories and the filters — and all of those live here.
 *
 * Two rules this file exists to keep (build plan, Part 3, decision 2):
 *  1. Only "stay", "buy" and "jobs" are real modes. Anything else in that
 *     position is a page that does not exist — see `assertMode()` below, which
 *     the mode layout calls on every request.
 *  2. Nothing from another mode ever appears. Code that is written for one mode
 *     lives under `src/features/<mode>/` and may not read another mode's folder;
 *     shared facts come from here instead.
 */

export { MODES, MODE_META, isMode };
export type { Mode };

/** One choosable filter on a mode's results page. */
export type ModeFilter = {
  /** The name it takes in the web address, e.g. `?budget=12000`. */
  key: string;
  /** What the person reads on the filter bar. */
  label: string;
};

/** One category, which is also a page: `/stay/categories/single-room`. */
export type ModeCategory = {
  /** The category's piece of the address. These slugs are fixed. */
  slug: string;
  /** What the person reads. */
  label: string;
};

/** Everything one mode owns. */
export type ModeEntry = {
  mode: Mode;
  /** The full name, as it appears on the toggle and the chooser. */
  label: string;
  /** The short name, for tight spaces. */
  short: string;
  /** The one line under the name on the front door. */
  tagline: string;

  /** What one item is called, in ordinary words: "a stay", "a property", "a job". */
  itemNoun: string;
  itemNounPlural: string;
  /** The person on the other end of the conversation. */
  counterparty: string;
  /** The words on the button that starts the posting wizard. */
  postLabel: string;

  /**
   * The segment a single item sits under. Stay and Buy both list places, so
   * both use `/…/listing/…`; Jobs lists work, so it uses `/…/job/…`.
   */
  detailSegment: "listing" | "job";
  /**
   * How deep the place pages go. Stay and Buy go down to a neighbourhood
   * (`/stay/in/pune/kothrud`); Jobs stops at the city, because work is not
   * looked for by neighbourhood.
   */
  placeDepth: "area" | "city";
  /** Only Stay has landmark pages (`/stay/near/{landmark}`). */
  hasLandmarkPages: boolean;
  /** Only Jobs has employer pages (`/jobs/company/{slug}`). */
  hasCompanyPages: boolean;

  /** The category pages this mode has. Slugs are from the product spec, §2.4. */
  categories: readonly ModeCategory[];
  /**
   * The filters on this mode's results page, in the order they appear
   * (product spec, §3.7). The controls themselves are built by the search
   * ticket; this list is what decides the order and the names in the address.
   */
  filters: readonly ModeFilter[];
};

export const MODE_REGISTRY: Record<Mode, ModeEntry> = {
  stay: {
    mode: "stay",
    label: MODE_META.stay.label,
    short: MODE_META.stay.short,
    tagline: MODE_META.stay.tagline,
    itemNoun: "stay",
    itemNounPlural: "stays",
    counterparty: "owner",
    postLabel: "Post a stay",
    detailSegment: "listing",
    placeDepth: "area",
    hasLandmarkPages: true,
    hasCompanyPages: false,
    categories: [
      { slug: "single-room", label: "Single room" },
      { slug: "pg-shared", label: "PG and shared" },
      { slug: "flat", label: "Flat" },
      { slug: "house", label: "House" },
      { slug: "villa", label: "Villa" },
      { slug: "short-stay", label: "Short stay" },
    ],
    filters: [
      { key: "where", label: "Place or landmark" },
      { key: "budget", label: "Budget, all in" },
      { key: "basis", label: "Daily or monthly" },
      { key: "occupancy", label: "Occupancy" },
      { key: "furnished", label: "Furnished" },
      { key: "food", label: "Food" },
      { key: "gender", label: "Gender preference" },
      { key: "from", label: "Move-in date" },
      { key: "within", label: "Distance to a landmark" },
      { key: "category", label: "Category" },
    ],
  },

  buy: {
    mode: "buy",
    label: MODE_META.buy.label,
    short: MODE_META.buy.short,
    tagline: MODE_META.buy.tagline,
    itemNoun: "property",
    itemNounPlural: "properties",
    counterparty: "owner",
    postLabel: "Post a property",
    detailSegment: "listing",
    placeDepth: "area",
    hasLandmarkPages: false,
    hasCompanyPages: false,
    categories: [
      { slug: "residential-plot", label: "Residential plot" },
      { slug: "agricultural-land", label: "Agricultural land" },
      { slug: "commercial-plot", label: "Commercial plot" },
      { slug: "house", label: "House" },
      { slug: "flat", label: "Flat" },
      { slug: "farmhouse", label: "Farmhouse" },
    ],
    filters: [
      { key: "where", label: "Place" },
      { key: "area", label: "Plot area" },
      { key: "price", label: "Total price" },
      { key: "unit-price", label: "Price per unit" },
      { key: "classification", label: "Classification" },
      { key: "documents", label: "Declared documents" },
      { key: "direct-owner", label: "Direct owner only" },
      { key: "category", label: "Category" },
    ],
  },

  jobs: {
    mode: "jobs",
    label: MODE_META.jobs.label,
    short: MODE_META.jobs.short,
    tagline: MODE_META.jobs.tagline,
    itemNoun: "job",
    itemNounPlural: "jobs",
    counterparty: "employer",
    postLabel: "Post a job",
    detailSegment: "job",
    placeDepth: "city",
    hasLandmarkPages: false,
    hasCompanyPages: true,
    categories: [
      { slug: "tech-office", label: "Tech and office" },
      { slug: "retail", label: "Retail" },
      { slug: "delivery", label: "Delivery" },
      { slug: "hospitality", label: "Hospitality" },
      { slug: "telecalling-bpo", label: "Telecalling and BPO" },
      { slug: "skilled-trades", label: "Skilled trades" },
      { slug: "warehouse-labour", label: "Warehouse and labour" },
      { slug: "internships", label: "Internships" },
      { slug: "remote", label: "Remote" },
    ],
    filters: [
      { key: "role", label: "Role or keyword" },
      { key: "where", label: "Place or remote" },
      { key: "type", label: "Job type" },
      { key: "work-mode", label: "Work mode" },
      { key: "pay", label: "Pay range" },
      { key: "category", label: "Category" },
      { key: "within", label: "Distance" },
      { key: "posted", label: "Posted within" },
      { key: "replies", label: "Replies to applicants" },
    ],
  },
};

/** Everything one mode owns, in one call. */
export function modeRegistry(mode: Mode): ModeEntry {
  return MODE_REGISTRY[mode];
}

/**
 * The hard guard. The mode layout calls this on every request, so the only
 * three values that ever reach a mode page are stay, buy and jobs. Anything
 * else — a typo, a guess, an old address someone kept — is a page that does not
 * exist, and the visitor gets the "not found" screen rather than an empty page
 * wearing the wrong colours.
 */
export function assertMode(value: string | undefined): Mode {
  if (isMode(value)) return value;
  notFound();
}

/** The kinds of page that only some modes have. */
export type ModeOnlyPage = "listing" | "job" | "landmark" | "company" | "area";

/**
 * The second half of the same guard: the three modes share one set of folders,
 * so `/jobs/listing/…` and `/buy/near/…` are addresses the framework can build
 * even though those pages do not exist in those modes. This turns them into a
 * plain "page not found" instead of a page wearing the wrong words.
 */
export function assertModeHas(entry: ModeEntry, page: ModeOnlyPage): void {
  const exists =
    page === "listing"
      ? entry.detailSegment === "listing"
      : page === "job"
        ? entry.detailSegment === "job"
        : page === "landmark"
          ? entry.hasLandmarkPages
          : page === "company"
            ? entry.hasCompanyPages
            : entry.placeDepth === "area";
  if (!exists) notFound();
}

/**
 * The addresses inside a mode, built through `href()` so a language prefix
 * later is still one file's change.
 */
export const modePath = {
  /** `/stay` */
  home: (mode: Mode): Route => href(`/${mode}`),
  /** `/stay/search` */
  search: (mode: Mode): Route => href(`/${mode}/search`),
  /** `/stay/post` */
  post: (mode: Mode): Route => href(`/${mode}/post`),
  /**
   * `/stay/guides`. Built from pieces because the guides address takes an
   * optional tail, and the framework's link check only knows the longer form.
   */
  guides: (mode: Mode): Route => hrefFrom([mode, "guides"]),
  /** `/stay/spotlight` */
  spotlight: (mode: Mode): Route => href(`/${mode}/spotlight`),
  /** `/stay/categories/single-room` */
  category: (mode: Mode, slug: string): Route => href(`/${mode}/categories/${slug}`),
  /** `/stay/listing/sunny-room-4821`, or `/jobs/job/…` in Jobs. */
  detail: (mode: Mode, slugId: string): Route =>
    MODE_REGISTRY[mode].detailSegment === "job"
      ? href(`/${mode}/job/${slugId}`)
      : href(`/${mode}/listing/${slugId}`),
  /** `/stay/near/fergusson-college` — Stay only. */
  nearLandmark: (mode: Mode, landmark: string): Route => href(`/${mode}/near/${landmark}`),
  /** `/jobs/company/blue-orchard-cafe` — Jobs only. */
  company: (mode: Mode, slug: string): Route => href(`/${mode}/company/${slug}`),
  /**
   * `/stay/in/pune/kothrud`, or `/jobs/in/pune` in Jobs, where the mode stops
   * at the city. Any area pieces are joined with "/" the way the address reads.
   */
  place: (mode: Mode, country: string, city: string, area: readonly string[] = []): Route =>
    hrefFrom([mode, country, city, ...area]),
} as const;
