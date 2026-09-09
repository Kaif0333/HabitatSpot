import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * The route-shape test.
 *
 * Plain English: the site has sixty-nine addresses, and one of them —
 * `/stay/{country}/{city}/{area}` — is a folder whose name changes. It sits
 * right next to folders whose names do not change (`search`, `listing`,
 * `post`, `guides`). The rule is that a fixed name always wins, so `/stay/post`
 * is the posting wizard and never a country called "post". That rule is real,
 * but it is invisible: nothing on screen tells you it is being obeyed, and the
 * day it stops being obeyed a whole class of pages quietly turns into "page not
 * found" for every visitor.
 *
 * So this test reads the actual folders on disk, works out which page each of
 * the sixty-nine addresses lands on, and fails if any of them lands on the
 * wrong one. It runs at every checkpoint (build plan, Part 3, decision 3, and
 * the risk register, row 4).
 *
 * It reads files and nothing else: no server, no database, no browser.
 */

const HERE = dirname(fileURLToPath(import.meta.url));
const APP_DIR = resolve(HERE, "../src/app");
/** The site plan the address list below is copied from. Not in the repository. */
const SITEMAP = resolve(HERE, "../../planning/build/01-sitemap.json");

// ---------------------------------------------------------------------------
// Reading the folders
// ---------------------------------------------------------------------------

/** The file names that turn a folder into a real address. */
const PAGE_FILES = ["page.tsx", "page.ts", "page.jsx", "page.js"];
const HANDLER_FILES = ["route.tsx", "route.ts", "route.jsx", "route.js"];

type RouteKind = "page" | "handler";

type FoundRoute = {
  /** The address as the folders spell it, e.g. `/[mode]/listing/[slugId]`. */
  pattern: string;
  /** The pieces of it, in order. */
  segments: string[];
  kind: RouteKind;
  /** Where it came from, for a readable failure message. */
  file: string;
};

/** Walk `src/app` and collect every address the folders create. */
function collectRoutes(dir: string, segments: string[] = [], out: FoundRoute[] = []): FoundRoute[] {
  const entries = readdirSync(dir, { withFileTypes: true });

  for (const file of PAGE_FILES) {
    if (entries.some((entry) => entry.isFile() && entry.name === file)) {
      out.push({
        pattern: "/" + segments.join("/"),
        segments: [...segments],
        kind: "page",
        file: join(dir, file),
      });
      break;
    }
  }
  for (const file of HANDLER_FILES) {
    if (entries.some((entry) => entry.isFile() && entry.name === file)) {
      out.push({
        pattern: "/" + segments.join("/"),
        segments: [...segments],
        kind: "handler",
        file: join(dir, file),
      });
      break;
    }
  }

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const name = entry.name;
    // Folders that are not part of an address: a group in brackets, a private
    // folder starting with an underscore, and a named slot starting with @.
    if (name.startsWith("_") || name.startsWith("@") || name.startsWith(".")) continue;
    const isGroup = name.startsWith("(") && name.endsWith(")");
    collectRoutes(join(dir, name), isGroup ? segments : [...segments, name], out);
  }

  return out;
}

// ---------------------------------------------------------------------------
// Working out which page an address lands on
// ---------------------------------------------------------------------------

type SegmentKind = "literal" | "changing" | "rest" | "optional-rest";

function kindOf(segment: string): SegmentKind {
  if (segment.startsWith("[[...") && segment.endsWith("]]")) return "optional-rest";
  if (segment.startsWith("[...") && segment.endsWith("]")) return "rest";
  if (segment.startsWith("[") && segment.endsWith("]")) return "changing";
  return "literal";
}

/**
 * How specific each kind of folder is. A fixed name beats a folder whose name
 * changes, which beats a folder that swallows the rest of the address. Lower is
 * more specific, and that is the whole rule this file exists to protect.
 */
const SPECIFICITY: Record<SegmentKind, number> = {
  literal: 0,
  changing: 1,
  rest: 2,
  "optional-rest": 3,
};

/** Does this address fit this pattern at all? */
function fits(pattern: string[], address: string[]): boolean {
  let p = 0;
  let a = 0;
  while (p < pattern.length) {
    const kind = kindOf(pattern[p]);
    if (kind === "rest") return address.length - a >= 1 && p === pattern.length - 1;
    if (kind === "optional-rest") return p === pattern.length - 1;
    if (a >= address.length) return false;
    if (kind === "literal" && pattern[p] !== address[a]) return false;
    p += 1;
    a += 1;
  }
  return a === address.length;
}

/** The specificity of a pattern, piece by piece. */
function score(pattern: string[]): number[] {
  return pattern.map((segment) => SPECIFICITY[kindOf(segment)]);
}

/** Is `a` more specific than `b`? */
function moreSpecific(a: number[], b: number[]): boolean {
  const shared = Math.min(a.length, b.length);
  for (let i = 0; i < shared; i += 1) {
    if (a[i] !== b[i]) return a[i] < b[i];
  }
  // Same shape as far as they go: the one that spells out more pieces wins.
  return a.length > b.length;
}

/** Which page does this address land on? Null when nothing claims it. */
function resolve_(routes: FoundRoute[], address: string): FoundRoute | null {
  const wanted = address.split("/").filter(Boolean);
  let best: FoundRoute | null = null;
  for (const route of routes) {
    if (route.kind !== "page") continue;
    if (!fits(route.segments, wanted)) continue;
    if (best === null || moreSpecific(score(route.segments), score(best.segments))) best = route;
  }
  return best;
}

/** A real address built out of a pattern, for proving the pattern claims it. */
function exampleAddress(pattern: string[], { withRest }: { withRest: boolean }): string {
  const pieces: string[] = [];
  for (const segment of pattern) {
    const kind = kindOf(segment);
    const name = segment.replace(/[[\].]/g, "").replace(/^\.*/, "");
    if (kind === "literal") pieces.push(segment);
    else if (kind === "changing") pieces.push(`sample-${name}`);
    else if (kind === "rest") pieces.push(`sample-${name}`);
    else if (withRest) pieces.push(`sample-${name}`);
  }
  return "/" + pieces.join("/");
}

const routes = collectRoutes(APP_DIR);
const pages = routes.filter((route) => route.kind === "page");
const patterns = new Set(pages.map((route) => route.pattern));

// ---------------------------------------------------------------------------
// The sixty-nine addresses, copied from planning/build/01-sitemap.json
// ---------------------------------------------------------------------------

type Row = {
  /** Its number in the site plan, so a failure can be looked up. */
  row: number;
  /** What the site plan calls it. */
  title: string;
  /** Real addresses a visitor could type. */
  addresses: string[];
  /** The page each one must land on, or "machine" for a generated file. */
  expect: string | "machine";
};

const SITE: Row[] = [
  { row: 1, title: "Mode chooser", addresses: ["/"], expect: "/" },
  { row: 2, title: "Mode home shell", addresses: ["/stay", "/buy", "/jobs"], expect: "/[mode]" },
  { row: 3, title: "Region sheet", addresses: ["/region"], expect: "/region" },

  { row: 4, title: "Stay home", addresses: ["/stay"], expect: "/[mode]" },
  { row: 5, title: "Stay results", addresses: ["/stay/search"], expect: "/[mode]/search" },
  {
    row: 6,
    title: "Stay area page",
    addresses: ["/stay/in/pune/kothrud"],
    expect: "/[mode]/[country]/[city]/[[...area]]",
  },
  { row: 7, title: "Near-landmark page", addresses: ["/stay/near/fergusson-college"], expect: "/[mode]/near/[landmark]" },
  { row: 8, title: "Stay category page", addresses: ["/stay/categories/single-room"], expect: "/[mode]/categories/[type]" },
  { row: 9, title: "Stay listing detail", addresses: ["/stay/listing/sunny-room-4821"], expect: "/[mode]/listing/[slugId]" },
  { row: 10, title: "Post a stay", addresses: ["/stay/post"], expect: "/[mode]/post" },
  { row: 11, title: "Stay guides", addresses: ["/stay/guides", "/stay/guides/deposits"], expect: "/[mode]/guides/[[...slug]]" },
  { row: 12, title: "Spotlight (Stay)", addresses: ["/stay/spotlight"], expect: "/[mode]/spotlight" },

  { row: 13, title: "Buy home", addresses: ["/buy"], expect: "/[mode]" },
  { row: 14, title: "Buy results", addresses: ["/buy/search"], expect: "/[mode]/search" },
  { row: 15, title: "Buy area page", addresses: ["/buy/in/pune/baner"], expect: "/[mode]/[country]/[city]/[[...area]]" },
  { row: 16, title: "Buy category page", addresses: ["/buy/categories/residential-plot"], expect: "/[mode]/categories/[type]" },
  { row: 17, title: "Buy listing detail", addresses: ["/buy/listing/river-plot-9910"], expect: "/[mode]/listing/[slugId]" },
  { row: 18, title: "Post a property", addresses: ["/buy/post"], expect: "/[mode]/post" },
  { row: 19, title: "Buy guides", addresses: ["/buy/guides"], expect: "/[mode]/guides/[[...slug]]" },
  { row: 20, title: "Spotlight (Buy)", addresses: ["/buy/spotlight"], expect: "/[mode]/spotlight" },

  { row: 21, title: "Jobs home", addresses: ["/jobs"], expect: "/[mode]" },
  { row: 22, title: "Jobs results", addresses: ["/jobs/search"], expect: "/[mode]/search" },
  { row: 23, title: "Jobs city page", addresses: ["/jobs/in/pune"], expect: "/[mode]/[country]/[city]/[[...area]]" },
  { row: 24, title: "Jobs category page", addresses: ["/jobs/categories/delivery"], expect: "/[mode]/categories/[type]" },
  { row: 25, title: "Job detail", addresses: ["/jobs/job/kitchen-help-3312"], expect: "/[mode]/job/[slugId]" },
  { row: 26, title: "Employer page", addresses: ["/jobs/company/blue-orchard-cafe"], expect: "/[mode]/company/[slug]" },
  { row: 27, title: "Post a job", addresses: ["/jobs/post"], expect: "/[mode]/post" },
  { row: 28, title: "Jobs guides", addresses: ["/jobs/guides"], expect: "/[mode]/guides/[[...slug]]" },
  { row: 29, title: "Spotlight (Jobs)", addresses: ["/jobs/spotlight"], expect: "/[mode]/spotlight" },

  { row: 30, title: "Sign up", addresses: ["/signup"], expect: "/signup" },
  { row: 31, title: "Log in", addresses: ["/login"], expect: "/login" },
  { row: 32, title: "Email flows", addresses: ["/verify-email"], expect: "/verify-email" },
  { row: 33, title: "My profile", addresses: ["/me"], expect: "/me" },
  { row: 34, title: "Saved", addresses: ["/me/saved"], expect: "/me/saved" },
  { row: 35, title: "My enquiries", addresses: ["/me/inquiries"], expect: "/me/inquiries" },
  { row: 36, title: "My applications", addresses: ["/me/applications"], expect: "/me/applications" },
  { row: 37, title: "Settings", addresses: ["/me/settings"], expect: "/me/settings" },
  { row: 38, title: "Notifications", addresses: ["/notifications"], expect: "/notifications" },
  { row: 39, title: "Chat inbox", addresses: ["/chat"], expect: "/chat" },
  { row: 40, title: "Conversation", addresses: ["/chat/2f8c1a"], expect: "/chat/[conversation]" },

  { row: 41, title: "Dashboard overview", addresses: ["/dashboard"], expect: "/dashboard" },
  { row: 42, title: "My listings and jobs", addresses: ["/dashboard/listings"], expect: "/dashboard/listings" },
  {
    row: 43,
    title: "Edit and availability",
    addresses: ["/dashboard/listings/4821/edit"],
    expect: "/dashboard/listings/[id]/edit",
  },
  { row: 44, title: "Leads and applicants", addresses: ["/dashboard/leads"], expect: "/dashboard/leads" },
  { row: 45, title: "Spotlight", addresses: ["/dashboard/spotlight"], expect: "/dashboard/spotlight" },
  { row: 46, title: "Premium", addresses: ["/dashboard/premium"], expect: "/dashboard/premium" },
  { row: 47, title: "Analytics", addresses: ["/dashboard/analytics"], expect: "/dashboard/analytics" },
  { row: 48, title: "Employer profile", addresses: ["/dashboard/company"], expect: "/dashboard/company" },

  { row: 49, title: "Trust & Safety Centre", addresses: ["/trust"], expect: "/trust" },
  { row: 50, title: "Report", addresses: ["/trust/report"], expect: "/trust/report" },
  { row: 51, title: "Grievance desk", addresses: ["/trust/grievance"], expect: "/trust/grievance" },
  { row: 52, title: "Ticket tracker", addresses: ["/trust/grievance/T-40219"], expect: "/trust/grievance/[ticket]" },
  { row: 53, title: "Legal and government orders", addresses: ["/trust/takedown"], expect: "/trust/takedown" },
  { row: 54, title: "Appeal", addresses: ["/trust/appeal/4821"], expect: "/trust/appeal/[id]" },

  { row: 55, title: "Pricing", addresses: ["/pricing"], expect: "/pricing" },
  { row: 56, title: "How it works", addresses: ["/how-it-works"], expect: "/how-it-works" },
  // The help centre is a fixed index page plus one level of article pages
  // (/help/deposits), not a catch-all — the article address is one word deep.
  { row: 57, title: "Help centre", addresses: ["/help"], expect: "/help" },
  { row: 58, title: "About and Contact", addresses: ["/about"], expect: "/about" },
  {
    row: 59,
    title: "Legal pages",
    // The five in the site plan, plus the accessibility statement added as
    // page 70 in the founder's answers.
    addresses: [
      "/legal/terms",
      "/legal/privacy",
      "/legal/community-rules",
      "/legal/cookies",
      "/legal/refunds",
      "/legal/accessibility",
    ],
    expect: "/legal/[doc]",
  },
  {
    row: 60,
    title: "Machine files",
    addresses: ["/sitemap.xml", "/sitemap-stay.xml", "/robots.txt", "/manifest.webmanifest"],
    expect: "machine",
  },

  { row: 61, title: "Admin overview", addresses: ["/admin"], expect: "/admin" },
  { row: 62, title: "Auto-held items", addresses: ["/admin/queue"], expect: "/admin/queue" },
  { row: 63, title: "Reports", addresses: ["/admin/reports"], expect: "/admin/reports" },
  { row: 64, title: "Trust scores", addresses: ["/admin/trust"], expect: "/admin/trust" },
  { row: 65, title: "Spotlight admin", addresses: ["/admin/spotlight"], expect: "/admin/spotlight" },
  { row: 66, title: "Subscriptions", addresses: ["/admin/subscriptions"], expect: "/admin/subscriptions" },
  { row: 67, title: "Users", addresses: ["/admin/users"], expect: "/admin/users" },
  { row: 68, title: "Configuration", addresses: ["/admin/config"], expect: "/admin/config" },
  { row: 69, title: "Audit log", addresses: ["/admin/audit"], expect: "/admin/audit" },
];

/** Addresses in the plan that are not one of the sixty-nine numbered rows. */
const EXTRA_ADDRESSES: Array<{ address: string; expect: string; why: string }> = [
  { address: "/signup/consent", expect: "/signup/consent", why: "the consent step of row 30" },
  { address: "/forgot-password", expect: "/forgot-password", why: "row 32" },
  { address: "/reset-password", expect: "/reset-password", why: "row 32" },
  { address: "/contact", expect: "/contact", why: "the second half of row 58" },
  { address: "/help/deposits", expect: "/help/[slug]", why: "the article pages of row 57, one word deep" },
  {
    address: "/dashboard/listings/4821/availability",
    expect: "/dashboard/listings/[id]/availability",
    why: "the second half of row 43",
  },
  {
    address: "/offline",
    expect: "/offline",
    why: "the offline screen the installed app serves from the device (HS-004, wired up by HS-097)",
  },
  { address: "/admin/kpi", expect: "/admin/kpi", why: "the tenth admin page, added in the founder's answers" },
];

// ---------------------------------------------------------------------------

describe("the route skeleton", () => {
  it("has all seven route groups", () => {
    for (const group of ["(chooser)", "(mode)", "(info)", "(account)", "(dashboard)", "(admin)", "(export)"]) {
      expect(existsSync(join(APP_DIR, group)), `${group} is missing from src/app`).toBe(true);
    }
  });

  it("never lets two files claim the same address", () => {
    const seen = new Map<string, string>();
    for (const route of routes) {
      const key = `${route.kind} ${route.pattern}`;
      const already = seen.get(key);
      expect(already, `${route.pattern} is claimed twice: ${already} and ${route.file}`).toBeUndefined();
      seen.set(key, route.file);
    }
  });
});

describe("no folder with a changing name shadows one with a fixed name", () => {
  // The proof, over the whole tree rather than a chosen few: build a real
  // address out of every pattern on disk, and check the address comes back to
  // the pattern it was built from. If a changing folder ever won over a fixed
  // one, the fixed one's own address would land somewhere else and this fails.
  for (const route of pages) {
    const examples = route.segments.some((segment) => kindOf(segment) === "optional-rest")
      ? [exampleAddress(route.segments, { withRest: false }), exampleAddress(route.segments, { withRest: true })]
      : [exampleAddress(route.segments, { withRest: true })];

    for (const address of examples) {
      it(`${address} lands on ${route.pattern}`, () => {
        expect(resolve_(pages, address)?.pattern).toBe(route.pattern);
      });
    }
  }

  it("is not a hollow test: the addresses it checks really are contested", () => {
    // These six addresses fit BOTH the fixed-name page and the place page
    // (`/[mode]/[country]/[city]`), because a country called "near" and a city
    // called "fergusson-college" would fit just as well. That is the whole
    // risk. Prove the clash is real first, so that the checks above mean
    // something rather than passing by accident.
    const place = pages.find((route) => route.pattern === "/[mode]/[country]/[city]/[[...area]]");
    expect(place, "the place page is missing, so nothing above is being tested").toBeDefined();

    const contested = [
      "/stay/near/fergusson-college",
      "/stay/listing/sunny-room-4821",
      "/stay/categories/single-room",
      "/jobs/job/kitchen-help-3312",
      "/jobs/company/blue-orchard-cafe",
      "/stay/guides/deposits",
    ];
    for (const address of contested) {
      const wanted = address.split("/").filter(Boolean);
      expect(fits(place!.segments, wanted), `${address} does not clash after all`).toBe(true);
      expect(resolve_(pages, address)?.pattern).not.toBe(place!.pattern);
    }
  });

  it("prefers a fixed name over a changing one, as a rule and not by accident", () => {
    // The rule itself, on a made-up tree, so it is tested even if the real
    // folders change shape later.
    const madeUp: FoundRoute[] = [
      { pattern: "/[a]/[b]/[c]", segments: ["[a]", "[b]", "[c]"], kind: "page", file: "made-up" },
      { pattern: "/[a]/near/[c]", segments: ["[a]", "near", "[c]"], kind: "page", file: "made-up" },
      { pattern: "/[a]/[...rest]", segments: ["[a]", "[...rest]"], kind: "page", file: "made-up" },
    ];
    expect(resolve_(madeUp, "/stay/near/x")?.pattern).toBe("/[a]/near/[c]");
    expect(resolve_(madeUp, "/stay/anything/x")?.pattern).toBe("/[a]/[b]/[c]");
    expect(resolve_(madeUp, "/stay/one/two/three")?.pattern).toBe("/[a]/[...rest]");
  });

  it("has at most one changing folder at any one level", () => {
    // Two folders whose names both change, side by side, is the one shape the
    // framework cannot resolve. Nothing on screen would say so.
    const byParent = new Map<string, Set<string>>();
    for (const route of pages) {
      for (let i = 0; i < route.segments.length; i += 1) {
        const parent = route.segments.slice(0, i).join("/");
        const segment = route.segments[i];
        if (kindOf(segment) === "literal") continue;
        const set = byParent.get(parent) ?? new Set<string>();
        set.add(segment);
        byParent.set(parent, set);
      }
    }
    for (const [parent, set] of byParent) {
      expect([...set], `two changing folders side by side under /${parent}`).toHaveLength(1);
    }
  });
});

describe("all sixty-nine addresses in the site plan", () => {
  it("is still sixty-nine rows", () => {
    expect(SITE).toHaveLength(69);
    expect(new Set(SITE.map((row) => row.row)).size).toBe(69);
  });

  for (const row of SITE) {
    for (const address of row.addresses) {
      if (row.expect === "machine") {
        it(`${address} (row ${row.row}, ${row.title}) is left to the machine-file routes`, () => {
          // These four are written by `robots.ts`, `sitemap.ts` and
          // `manifest.ts` at the top of src/app (ticket HS-031), and those take
          // precedence over any page. What matters here is that no page of the
          // site claims them as its own: the only pattern that can catch them
          // is the mode folder, and the mode guard turns anything that is not
          // stay, buy or jobs into "page not found".
          const landed = resolve_(pages, address);
          const claimedByAPage = landed !== null && landed.pattern !== "/[mode]";
          expect(claimedByAPage, `${address} is claimed by the page ${landed?.pattern}`).toBe(false);
        });
        continue;
      }

      it(`${address} (row ${row.row}, ${row.title}) lands on ${row.expect}`, () => {
        const landed = resolve_(pages, address);
        expect(landed, `${address} lands on no page at all`).not.toBeNull();
        expect(landed?.pattern).toBe(row.expect);
      });
    }
  }

  for (const extra of EXTRA_ADDRESSES) {
    it(`${extra.address} (${extra.why}) lands on ${extra.expect}`, () => {
      expect(resolve_(pages, extra.address)?.pattern).toBe(extra.expect);
    });
  }

  it("covers every page that exists, so nothing is built and then forgotten", () => {
    const covered = new Set<string>();
    for (const row of SITE) {
      if (row.expect !== "machine") covered.add(row.expect);
    }
    for (const extra of EXTRA_ADDRESSES) covered.add(extra.expect);
    // The workbench pages are tools, not pages of the site, so they are not in
    // the plan's sixty-nine and are not expected to be.
    const workbench = new Set(
      pages
        .filter((route) => route.file.includes("(export)"))
        .map((route) => route.pattern),
    );
    const uncovered = [...patterns].filter((pattern) => !covered.has(pattern) && !workbench.has(pattern));
    expect(uncovered, `pages with no row in the site plan: ${uncovered.join(", ")}`).toEqual([]);
  });
});

describe("the site plan itself", () => {
  const havePlan = existsSync(SITEMAP);

  it.skipIf(!havePlan)("still has sixty-nine rows, so the list above cannot drift from it", () => {
    const plan = JSON.parse(readFileSync(SITEMAP, "utf8")) as unknown[];
    expect(plan).toHaveLength(69);
  });
});

describe("nothing from one mode reaches another", () => {
  // The style rule in eslint.config.mjs is what fails the build; this is the
  // same rule as a test, so the promise is kept even before that rule lands.
  const FEATURES = resolve(HERE, "../src/features");
  const MODES = ["stay", "buy", "jobs"] as const;

  for (const mode of MODES) {
    const others = MODES.filter((other) => other !== mode);

    it(`src/features/${mode} does not read ${others.join(" or ")}`, () => {
      const dir = join(FEATURES, mode);
      if (!existsSync(dir)) return; // the folder arrives with that mode's first ticket

      const offenders: string[] = [];
      const walk = (at: string) => {
        for (const entry of readdirSync(at, { withFileTypes: true })) {
          const full = join(at, entry.name);
          if (entry.isDirectory()) {
            walk(full);
            continue;
          }
          if (!/\.(ts|tsx|mts)$/.test(entry.name)) continue;
          const text = readFileSync(full, "utf8");
          for (const other of others) {
            const patterns = [`@/features/${other}`, `features/${other}`, `../${other}/`];
            if (patterns.some((needle) => text.includes(needle))) offenders.push(`${full} reads ${other}`);
          }
        }
      };
      walk(dir);

      expect(offenders, offenders.join("\n")).toEqual([]);
    });
  }
});
