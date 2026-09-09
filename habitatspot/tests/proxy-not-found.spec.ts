import { readdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { MODES } from "@/features/mode-registry";
import { KNOWN_FIRST_SEGMENTS, KNOWN_LEGAL_DOCS, NOT_FOUND_PATH } from "@/proxy";
import { LEGAL_DOC_SLUGS } from "@/content/legal";

/**
 * The list in `src/proxy.ts` that decides whether an address exists at all.
 *
 * Plain English: the three modes share one set of pages, and the mode is the
 * first piece of the address (`/stay`, `/buy`, `/jobs`). Because that piece can
 * be any word as far as the framework is concerned, `/holidays` would otherwise
 * render as a mode and answer "yes, here is your page" while showing a "page
 * not found" screen. The proxy stops that by checking the first piece against a
 * written list, and a written list quietly rots the moment somebody adds a page
 * and forgets it.
 *
 * So these tests read the folders on disk and fail the build if the list and the
 * folders ever disagree. Nobody has to remember; the build remembers.
 */

const appDir = fileURLToPath(new URL("../src/app", import.meta.url));
const publicDir = fileURLToPath(new URL("../public", import.meta.url));

/** A folder in brackets, `(chooser)`, is a grouping and never appears in an address. */
const isGroup = (name: string) => name.startsWith("(") && name.endsWith(")");
/** A folder starting with an underscore is never turned into a page. */
const isPrivate = (name: string) => name.startsWith("_");
/** A folder in square brackets is the changing piece, not a fixed name. */
const isChanging = (name: string) => name.startsWith("[");

/** Every fixed first piece of an address that `src/app/` really answers. */
function firstSegmentsOnDisk(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    if (isPrivate(entry.name)) continue;
    // A grouping folder is invisible in the address, so look inside it instead.
    if (isGroup(entry.name)) {
      found.push(...firstSegmentsOnDisk(`${dir}/${entry.name}`));
      continue;
    }
    if (isChanging(entry.name)) continue;
    found.push(entry.name);
  }
  return found;
}

/**
 * Folders in `public/` the proxy does not already skip in its matcher. A visit
 * to one of these is a real file, so it must never be refused.
 */
const SKIPPED_BY_MATCHER = new Set([
  "icons",
  "splash",
  "og",
  "email",
  "spot",
]);

describe("the proxy's list of addresses the site answers", () => {
  it("names all three modes, and exactly the ones the registry knows", () => {
    for (const mode of MODES) {
      expect(KNOWN_FIRST_SEGMENTS.has(mode), `the proxy does not know the mode "${mode}"`).toBe(true);
    }
  });

  it("names every top-level page folder in src/app", () => {
    const missing = firstSegmentsOnDisk(appDir).filter((name) => !KNOWN_FIRST_SEGMENTS.has(name));
    expect(
      missing,
      `these pages exist but the proxy would answer "page not found" for them. ` +
        `Add each one to KNOWN_FIRST_SEGMENTS in src/proxy.ts: ${missing.join(", ")}`,
    ).toEqual([]);
  });

  it("names every folder in public/ that the proxy does not already skip", () => {
    const missing = readdirSync(publicDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .filter((name) => !SKIPPED_BY_MATCHER.has(name) && !KNOWN_FIRST_SEGMENTS.has(name));
    expect(
      missing,
      `these folders hold files the site serves, and the proxy would refuse them. ` +
        `Add each one to KNOWN_FIRST_SEGMENTS in src/proxy.ts: ${missing.join(", ")}`,
    ).toEqual([]);
  });
});

describe("the address a refusal is sent to", () => {
  it("has two pieces, so no page can claim it", () => {
    // One piece would be caught by the mode page at /[mode], which answers 200.
    const pieces = NOT_FOUND_PATH.split("/").filter(Boolean);
    expect(pieces.length).toBeGreaterThanOrEqual(2);
  });

  it("does not exist as a folder in src/app", () => {
    const pieces = NOT_FOUND_PATH.split("/").filter(Boolean);
    expect(existsSync(`${appDir}/${pieces[0]}`)).toBe(false);
  });

  it("cannot be reached through the mode pages", () => {
    // A two-piece address only lands on a mode page when the second piece is a
    // fixed folder name inside /[mode] (search, post, guides, and so on). This
    // asserts the refusal address is not one of those.
    const modeDir = `${appDir}/(mode)/[mode]`;
    const pieces = NOT_FOUND_PATH.split("/").filter(Boolean);
    const insideAMode = readdirSync(modeDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !isChanging(entry.name) && !isPrivate(entry.name))
      // An optional tail such as [[...slug]] means the parent folder is an
      // address in its own right, which is why the parent name is what counts.
      .map((entry) => entry.name);
    expect(insideAMode).not.toContain(pieces[1]);
  });
});

describe("the proxy's list of legal documents", () => {
  it("is exactly the six documents the site actually publishes", () => {
    // The proxy writes the six names out by hand so that it imports nothing at
    // all. This is what stops the two copies drifting apart: add a seventh
    // document and this fails until the proxy names it too.
    expect([...KNOWN_LEGAL_DOCS].sort()).toEqual([...LEGAL_DOC_SLUGS].sort());
  });
});
