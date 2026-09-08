import type { Route } from "next";

/**
 * `href()` — the one place an internal web address is written.
 *
 * Plain English: every link inside the site is built here, and nowhere else.
 * That sounds fussy, and it buys us one specific thing. The build plan (Part 3,
 * decision 1) says the language is NOT part of the address at launch: it is
 * `/stay`, not `/en-IN/stay`. If we ever change our mind, a language prefix is
 * one line in this file instead of a change to every page on the site.
 *
 * It also keeps the framework's own link checking working. Because the path is
 * passed in as written-out text, a link to an address that does not exist stops
 * the build instead of turning into a "page not found" for a visitor.
 *
 * How to use it:
 *
 *   href("/pricing")                                  ->  /pricing
 *   href("/stay/search", { query: { city: "Pune" } }) ->  /stay/search?city=Pune
 *   href("/trust", { hash: "how-reports-work" })      ->  /trust#how-reports-work
 *   href(`/stay/listing/${slugId}`)                   ->  /stay/listing/sunny-room-4821
 */

/**
 * What goes in front of every address.
 *
 * Empty today, on purpose: English only at launch, so there is no language in
 * the address (build plan, Part 3, decision 1; founder answer 2). If a language
 * is ever added, it is set here — `/en-IN` — and every link on the site follows.
 * Nothing else changes and no page moves.
 */
const PATH_PREFIX = "";

/** A single value we know how to write into the "?" part of an address. */
export type HrefQueryValue = string | number | boolean | null | undefined;

/**
 * The "?" part of an address, written as plain names and values. A value that
 * is missing, empty or `false` is left out entirely, so an unused filter never
 * shows up in the address bar. A list becomes the same name repeated, which is
 * how search filters with several choices are read back.
 */
export type HrefQuery = Readonly<Record<string, HrefQueryValue | readonly HrefQueryValue[]>>;

export type HrefOptions = {
  /** The "?" part. Missing, empty and `false` values are dropped. */
  query?: HrefQuery;
  /** The "#" part — the piece of the page to jump to. The "#" itself is optional. */
  hash?: string;
};

/** True for a value worth writing into the address. */
function isWorthWriting(value: HrefQueryValue): value is string | number | true {
  if (value === null || value === undefined || value === false) return false;
  if (typeof value === "string") return value.length > 0;
  if (typeof value === "number") return Number.isFinite(value);
  return true;
}

/** The "?" part, or an empty string when there is nothing to say. */
function buildSearch(query: HrefQuery | undefined): string {
  if (!query) return "";
  const parts = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    const values = Array.isArray(value) ? value : [value as HrefQueryValue];
    for (const one of values) {
      if (!isWorthWriting(one)) continue;
      parts.append(name, String(one));
    }
  }
  const text = parts.toString();
  return text ? `?${text}` : "";
}

/** The "#" part, with exactly one "#" in front of it. */
function buildHash(hash: string | undefined): string {
  if (!hash) return "";
  const bare = hash.replace(/^#+/, "");
  return bare ? `#${bare}` : "";
}

/**
 * Build an internal address.
 *
 * `path` is the address as the site's own folders spell it, starting with "/".
 * The framework checks it against the real pages at build time, so a typo or a
 * page that no longer exists is caught before anyone sees it.
 */
export function href<T extends string>(path: Route<T>, options?: HrefOptions): Route {
  if (process.env.NODE_ENV !== "production") {
    // Caught while building, never in front of a visitor. The "?" and "#" parts
    // have their own arguments so that a language prefix can be added later
    // without having to take an address apart again.
    if (typeof path !== "string" || !path.startsWith("/")) {
      throw new Error(`href() takes an internal address starting with "/". It was given "${String(path)}".`);
    }
    if (/[?#]/.test(path)) {
      throw new Error(
        `href() was given "${path}". Put the "?" part in { query } and the "#" part in { hash } instead.`,
      );
    }
  }

  return `${PATH_PREFIX}${path}${buildSearch(options?.query)}${buildHash(options?.hash)}` as Route;
}

/**
 * The same helper, for the two kinds of address the framework's link checking
 * cannot describe:
 *
 *  - a "rest of the address is optional" page with nothing after it, such as
 *    `/stay/guides` or `/help`. The check only knows the longer form;
 *  - an address whose number of pieces is only known while the site is running,
 *    such as `/stay/in/pune/kothrud`, where the neighbourhood may or may not be
 *    there.
 *
 * Give it the pieces, never a joined string: each piece is escaped on the way
 * in, so a place name with a space or a slash in it cannot quietly turn into a
 * different address. This is the only place in the whole project where an
 * address skips the build-time check, and it is here so that it is one place
 * and not fifty.
 */
export function hrefFrom(segments: readonly string[], options?: HrefOptions): Route {
  const path = segments
    .filter((segment) => segment.length > 0)
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  return `${PATH_PREFIX}/${path}${buildSearch(options?.query)}${buildHash(options?.hash)}` as Route;
}
