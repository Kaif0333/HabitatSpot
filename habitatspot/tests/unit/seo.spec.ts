import { describe, expect, it } from "vitest";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import robots from "@/app/robots";
import manifest from "@/app/manifest";
import { MODES, MODE_META } from "@/lib/mode";
import {
  PRIVATE_AREAS,
  SITE_URL,
  absoluteUrl,
  buildSitemapIndexXml,
  buildUrlSetXml,
  isPrivatePath,
  pageMetadata,
  privatePageMetadata,
  shareImage,
  staticSitemapEntries,
  staticSitemapPaths,
  SITEMAP_CHILDREN,
} from "@/server/seo";
import { BRAND_SENTENCE } from "@/server/seo/site";
import {
  breadcrumbSchema,
  organizationSchema,
  searchActionSchema,
  siteWideSchema,
  websiteSchema,
} from "@/lib/schema";
import {
  OG_GEOMETRY,
  OG_HEADLINES,
  OG_PALETTE,
  SPOT_BODY_OF_FRAME,
  ogTemplate,
} from "@/components/brand/ogTemplate";

/**
 * The search-visibility tests.
 *
 * Plain English: everything in this file is a promise the site makes to search
 * engines and to the answer engines that quote us. Each one is cheap to keep
 * and expensive to notice we have broken — a missing canonical link or a
 * private page that quietly became indexable is the sort of thing nobody sees
 * for months. So they are checked on every commit instead.
 */

const APP_DIR = join(process.cwd());

/** The words that would tell a search engine how much of us it may quote. */
const SNIPPET_LIMIT_WORDS = ["max-snippet", "max-image-preview", "max-video-preview", "nosnippet"];

describe("the one site address", () => {
  it("is a whole address with no trailing slash", () => {
    expect(SITE_URL).toMatch(/^https?:\/\/[^/]+$/);
  });

  it("falls back to the hosting address while the domain is not bought", () => {
    // Nothing sets NEXT_PUBLIC_SITE_URL when the tests run, which is the same
    // state a fresh checkout is in. The fallback must be a real, reachable site.
    if (!process.env.NEXT_PUBLIC_SITE_URL) {
      expect(SITE_URL).toBe("https://habitatspot.vercel.app");
    }
  });

  it("turns an internal address into one a machine can follow", () => {
    expect(absoluteUrl("/pricing")).toBe(`${SITE_URL}/pricing`);
    expect(absoluteUrl("/")).toBe(`${SITE_URL}/`);
    expect(absoluteUrl("https://example.com/x")).toBe("https://example.com/x");
  });
});

describe("a self-referencing canonical on every indexable page", () => {
  it("points every hand-written page at its own address", () => {
    for (const path of staticSitemapPaths()) {
      const metadata = pageMetadata({
        title: "A page",
        description: "One honest sentence about this page.",
        path,
      });
      expect(metadata.alternates?.canonical).toBe(absoluteUrl(path));
      expect(metadata.robots).toMatchObject({ index: true, follow: true });
    }
  });

  it("does the same for the page shapes built from live data", () => {
    const shapes = [
      "/stay/listing/sunny-room-4821",
      "/buy/listing/corner-plot-1207",
      "/jobs/job/delivery-rider-3390",
      "/jobs/company/blue-cart-logistics",
      "/stay/in/india/hyderabad/gachibowli",
      "/stay/near/hitec-city",
      "/jobs/categories/delivery",
      "/stay/guides/what-to-check-before-you-pay-a-deposit",
    ];
    for (const path of shapes) {
      const metadata = pageMetadata({ title: "An item", description: "A sentence.", path });
      expect(metadata.alternates?.canonical).toBe(`${SITE_URL}${path}`);
    }
  });

  it("gives a private page a canonical too, but never lets it be listed", () => {
    const metadata = privatePageMetadata({ title: "Settings", path: "/me/settings" });
    expect(metadata.alternates?.canonical).toBe(`${SITE_URL}/me/settings`);
    expect(metadata.robots).toMatchObject({ index: false, follow: true });
  });

  it("refuses to mark a private address indexable, whatever the page asks for", () => {
    const metadata = pageMetadata({
      title: "The console",
      description: "Not for the public.",
      path: "/admin/users",
      index: true,
    });
    expect(metadata.robots).toMatchObject({ index: false, follow: true });
  });
});

describe("no snippet limits, anywhere", () => {
  const everything = [
    JSON.stringify(pageMetadata({ title: "A", description: "B", path: "/pricing" })),
    JSON.stringify(privatePageMetadata({ title: "A", path: "/me" })),
    JSON.stringify(robots()),
    JSON.stringify(manifest()),
  ].join(" ");

  for (const word of SNIPPET_LIMIT_WORDS) {
    it(`never emits "${word}"`, () => {
      expect(everything).not.toContain(word);
    });
  }

  it("never emits noarchive either", () => {
    expect(everything).not.toContain("noarchive");
  });
});

describe("every private area is disallowed and no-indexed", () => {
  const rules = robots().rules;
  const ruleList = Array.isArray(rules) ? rules : [rules];

  it("names the everyone rule, the crawlers we allow and the link-preview bots", () => {
    expect(ruleList).toHaveLength(3);
    expect(ruleList[0]?.userAgent).toBe("*");
  });

  for (const area of PRIVATE_AREAS) {
    it(`refuses ${area.prefix} in robots.txt, in every rule`, () => {
      for (const rule of ruleList) {
        const disallow = Array.isArray(rule.disallow) ? rule.disallow : [rule.disallow];
        expect(disallow).toContain(area.prefix);
      }
    });

    it(`marks ${area.prefix} noindex, follow`, () => {
      const path = area.prefix.endsWith("/") ? `${area.prefix}something` : area.prefix;
      expect(isPrivatePath(path)).toBe(true);
      expect(pageMetadata({ title: "x", description: "y", path }).robots).toMatchObject({
        index: false,
        follow: true,
      });
    });
  }

  it("keeps the public grievance desk out of the private list", () => {
    expect(isPrivatePath("/trust/grievance")).toBe(false);
    expect(isPrivatePath("/trust/grievance/HS-1042")).toBe(true);
    expect(isPrivatePath("/trust")).toBe(false);
    expect(isPrivatePath("/legal/terms")).toBe(false);
  });

  it("blocks filtered addresses for crawlers, which are never a page of their own", () => {
    for (const rule of ruleList.slice(0, 2)) {
      const disallow = Array.isArray(rule.disallow) ? rule.disallow : [rule.disallow];
      expect(disallow).toContain("/*?");
    }
  });

  it("lets a link-preview bot fetch the share picture it was sent for", () => {
    const preview = ruleList[2];
    const agents = Array.isArray(preview?.userAgent) ? preview.userAgent : [preview?.userAgent];
    expect(agents).toContain("facebookexternalhit");
    expect(agents).toContain("Twitterbot");
    const disallow = Array.isArray(preview?.disallow) ? preview.disallow : [preview?.disallow];
    // It may fetch a picture whose address carries the listing's own words...
    expect(disallow).not.toContain("/*?");
    // ...and it still may not touch anything private.
    expect(disallow).toContain("/chat");
    expect(disallow).toContain("/admin");
  });

  it("carves the share-picture route out of the blanket refusal of /api/", () => {
    for (const rule of ruleList) {
      const allow = Array.isArray(rule.allow) ? rule.allow : [rule.allow];
      expect(allow).toContain("/api/og/");
    }
  });

  it("points crawlers at the sitemap index and names the host", () => {
    expect(robots().sitemap).toBe(`${SITE_URL}/sitemap.xml`);
    expect(robots().host).toBe(new URL(SITE_URL).host);
  });

  it("allows the answer engines and the training crawlers on purpose", () => {
    const named = ruleList[1]?.userAgent;
    const list = Array.isArray(named) ? named : [named];
    for (const crawler of ["Googlebot", "GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended"]) {
      expect(list).toContain(crawler);
    }
  });

  it("records the decision not to ship llms.txt, in robots.ts itself", () => {
    const source = readFileSync(join(APP_DIR, "src/app/robots.ts"), "utf8");
    expect(source).toContain("llms.txt");
    expect(source).toMatch(/do NOT ship an `llms\.txt`/i);
  });
});

describe("the sitemap index and the static child", () => {
  it("lists only the children that actually answer", () => {
    const xml = buildSitemapIndexXml();
    expect(xml).toContain("<sitemapindex");
    expect(xml).toContain(`${SITE_URL}/sitemap-static.xml`);
    for (const child of SITEMAP_CHILDREN.filter((one) => !one.live)) {
      expect(xml).not.toContain(child.path);
    }
  });

  it("has the four data children waiting, so nothing is forgotten", () => {
    const waiting = SITEMAP_CHILDREN.filter((child) => !child.live).map((child) => child.id);
    expect(waiting).toEqual(["stay", "buy", "jobs", "locations"]);
  });

  it("carries the front door, the three mode homes and the six legal documents", () => {
    const xml = buildUrlSetXml(staticSitemapEntries());
    expect(xml).toContain("<urlset");
    expect(xml).toContain(`<loc>${SITE_URL}/</loc>`);
    for (const mode of MODES) expect(xml).toContain(`<loc>${SITE_URL}/${mode}</loc>`);
    for (const doc of ["terms", "privacy", "community-rules", "cookies", "refunds", "accessibility"]) {
      expect(xml).toContain(`<loc>${SITE_URL}/legal/${doc}</loc>`);
    }
    expect(xml).toContain(`<loc>${SITE_URL}/trust/grievance</loc>`);
  });

  it("never lists a private page", () => {
    for (const path of staticSitemapPaths()) {
      expect(isPrivatePath(path)).toBe(false);
    }
  });

  it("writes a real date on every entry", () => {
    for (const entry of staticSitemapEntries()) {
      expect(entry.lastModified.toISOString()).toMatch(/^\d{4}-\d{2}-\d{2}T/);
      expect(entry.lastModified.getTime()).toBeLessThanOrEqual(Date.now() + 1000);
    }
  });

  it("escapes anything XML will not carry raw", () => {
    const xml = buildUrlSetXml([
      { url: "https://example.com/a?b=1&c=2", lastModified: new Date(0) },
    ]);
    expect(xml).toContain("&amp;");
    expect(xml).not.toContain("?b=1&c=2");
  });
});

describe("Organization and WebSite, with the brand sentence", () => {
  it("says the brand sentence word for word", () => {
    expect(BRAND_SENTENCE).toBe(
      "HabitatSpot is a zero-brokerage marketplace where owners, sellers and employers deal directly with seekers — no brokers, no consultancy fees, with on-site chat and contact masking.",
    );
    expect(organizationSchema().description).toBe(BRAND_SENTENCE);
    expect(websiteSchema().description).toBe(BRAND_SENTENCE);
  });

  it("gives both blocks a stable identifier the rest of the site can point at", () => {
    const [organisation, site] = siteWideSchema();
    expect(organisation?.["@type"]).toBe("Organization");
    expect(organisation?.["@id"]).toBe(`${SITE_URL}/#organization`);
    expect(site?.["@type"]).toBe("WebSite");
    expect(site?.["@id"]).toBe(`${SITE_URL}/#website`);
  });

  it("puts the site-search action on the front door and nowhere else", () => {
    expect(websiteSchema({ withSearchAction: true }).potentialAction).toBeDefined();
    expect(websiteSchema().potentialAction).toBeUndefined();
    // The layout prints the two blocks on every page and never the action.
    expect(siteWideSchema()[1]?.potentialAction).toBeUndefined();
    // The front door adds it on its own, under the same identifier, so the two
    // are read as one website rather than as two.
    const action = searchActionSchema();
    expect(action["@id"]).toBe(`${SITE_URL}/#website`);
    expect(JSON.stringify(action.potentialAction)).toContain("search_term_string");
  });

  it("is printed on every page, by the one layout", () => {
    const layout = readFileSync(join(APP_DIR, "src/app/layout.tsx"), "utf8");
    expect(layout).toContain("siteWideSchema()");
    expect(layout).toContain("<JsonLd");
  });

  it("leaves out a fact the founder has not supplied yet, rather than printing an empty one", () => {
    // The business is not registered, so there is no registered name to print.
    expect(organizationSchema().legalName).toBeUndefined();
    // And no profile exists elsewhere yet, so nothing is claimed. HS-098 fills these.
    expect(organizationSchema().sameAs).toBeUndefined();
  });

  it("emits none of the three kinds of data the plan bans outright", () => {
    const everything = JSON.stringify([
      ...siteWideSchema({ withSearchAction: true }),
      breadcrumbSchema([
        { name: "Stay", path: "/stay" },
        { name: "Hyderabad", path: "/stay/in/india/hyderabad" },
      ]),
    ]);
    for (const banned of ["FAQPage", "Review", "AggregateRating"]) {
      expect(everything).not.toContain(banned);
    }
  });

  it("builds a breadcrumb that ends on the page itself, with no link", () => {
    const trail = breadcrumbSchema([
      { name: "Stay", path: "/stay" },
      { name: "India", path: "/stay/in/india" },
      { name: "Hyderabad", path: "/stay/in/india/hyderabad" },
    ]);
    const items = trail?.itemListElement as unknown as Array<Record<string, unknown>>;
    expect(items).toHaveLength(3);
    expect(items[0]?.item).toBe(`${SITE_URL}/stay`);
    expect(items[2]?.item).toBeUndefined();
  });

  it("has nothing to say about a trail of one step", () => {
    expect(breadcrumbSchema([{ name: "Stay", path: "/stay" }])).toBeNull();
  });
});

describe("the app manifest", () => {
  const built = manifest();

  it("opens on the front door and takes its colours from the tokens", () => {
    expect(built.start_url).toBe("/");
    expect(built.background_color).toBe(MODE_META.stay.ground);
    expect(built.theme_color).toBe(MODE_META.stay.accent);
  });

  it("names icons that are really on disk, including a maskable one", () => {
    const icons = built.icons ?? [];
    expect(icons.some((icon) => icon.purpose === "maskable")).toBe(true);
    for (const icon of icons) {
      expect(() => statSync(join(APP_DIR, "public", icon.src))).not.toThrow();
    }
  });

  it("offers the three modes as home-screen shortcuts", () => {
    expect((built.shortcuts ?? []).map((one) => one.url)).toEqual(MODES.map((mode) => `/${mode}`));
  });
});

describe("the four share pictures and the four email headers", () => {
  /** The budgets the export sheet enforces, repeated here so they cannot drift. */
  const SHARE_BUDGET_KB = 300;
  const EMAIL_BUDGET_KB = 96;

  const variants = ["root", ...MODES] as const;

  for (const variant of variants) {
    it(`${variant}: the share picture exists and is under ${SHARE_BUDGET_KB} KB`, () => {
      for (const extension of ["jpg", "webp"]) {
        const file = join(APP_DIR, "public", "og", `${variant}-1200x630.${extension}`);
        const bytes = statSync(file).size;
        expect(bytes).toBeGreaterThan(0);
        expect(bytes).toBeLessThanOrEqual(SHARE_BUDGET_KB * 1024);
      }
    });

    it(`${variant}: the email header exists and is under ${EMAIL_BUDGET_KB} KB`, () => {
      const file = join(APP_DIR, "public", "email", `${variant}-1200x400.png`);
      const bytes = statSync(file).size;
      expect(bytes).toBeGreaterThan(0);
      expect(bytes).toBeLessThanOrEqual(EMAIL_BUDGET_KB * 1024);
    });
  }

  it("the export sheet's own email budget was raised to match", () => {
    const sheet = readFileSync(join(APP_DIR, "src/app/(export)/og-export/page.preview.tsx"), "utf8");
    expect(sheet).toContain("maxKb: 96");
  });

  it("a page's metadata points at the picture for its own mode", () => {
    for (const mode of MODES) {
      const metadata = pageMetadata({
        title: "A mode home",
        description: "A sentence.",
        path: `/${mode}`,
        share: mode,
      });
      expect(JSON.stringify(metadata.openGraph?.images)).toContain(
        `/og/${mode}-1200x630.jpg`,
      );
    }
    expect(shareImage("root").url).toBe(`${SITE_URL}/og/root-1200x630.jpg`);
  });
});

describe("the flat share-image twin", () => {
  /**
   * The locked geometry. These are the numbers the four approved pictures on
   * disk were drawn from. Changing one means re-running the export script and
   * changing it here, in that order — which is the point of writing them down.
   */
  const LOCKED = {
    og: { w: 1200, h: 630, photoW: 0.64, seam: 0.55, fieldX: 704, fieldW: 376 },
    email: { w: 600, h: 200, photoW: 0.56, seam: 0.45, fieldX: 318, fieldW: 258 },
    spotBodyOfFrame: 0.38,
  };

  it("draws from the same numbers as the approved pictures", () => {
    expect(OG_GEOMETRY.og).toMatchObject(LOCKED.og);
    expect(OG_GEOMETRY.email).toMatchObject(LOCKED.email);
    expect(SPOT_BODY_OF_FRAME).toBe(LOCKED.spotBodyOfFrame);
  });

  it("has not drifted from the composer those pictures were taken of", () => {
    // The composer is a browser component full of animation, so it cannot be
    // imported here. Its numbers are read out of the file instead: move one of
    // them and this fails, which is exactly when somebody needs to be told.
    const composer = readFileSync(
      join(APP_DIR, "src/components/visuals/brand/OgComposer.tsx"),
      "utf8",
    );
    expect(composer).toContain(
      `const photoW = isEmail ? ${OG_GEOMETRY.email.photoW} : ${OG_GEOMETRY.og.photoW};`,
    );
    expect(composer).toContain(
      `const seam = isEmail ? ${OG_GEOMETRY.email.seam} : ${OG_GEOMETRY.og.seam};`,
    );
    expect(composer).toContain(
      `const fieldX = isEmail ? ${OG_GEOMETRY.email.fieldX} : ${OG_GEOMETRY.og.fieldX};`,
    );
    expect(composer).toContain(
      `const fieldW = isEmail ? ${OG_GEOMETRY.email.fieldW} : ${OG_GEOMETRY.og.fieldW};`,
    );
    expect(composer).toContain(`const SPOT_BODY_OF_FRAME = ${SPOT_BODY_OF_FRAME};`);
    // And the headline the neutral card carries.
    expect(composer).toContain(`root: "${OG_HEADLINES.root}"`);
  });

  it("takes the three mode headlines from the mode registry, like the composer does", () => {
    for (const mode of MODES) expect(OG_HEADLINES[mode]).toBe(MODE_META[mode].tagline);
  });

  it("paints the neutral card on the same cream the approved picture shows", () => {
    // Measured from public/og/root-1200x630.jpg: the field is #f5f5f3.
    expect(OG_PALETTE.root.ground).toBe("#f5f5f3");
    for (const mode of MODES) expect(OG_PALETTE[mode].ground).toBe(MODE_META[mode].ground);
  });

  it("renders, at the exact size, and matches the approved picture where it can", async () => {
    const { ImageResponse } = await import("next/og");
    const sharp = (await import("sharp")).default;

    const drawn = new ImageResponse(ogTemplate({ variant: "root", format: "og" }), {
      width: OG_GEOMETRY.og.w,
      height: OG_GEOMETRY.og.h,
    });
    const bytes = Buffer.from(await drawn.arrayBuffer());

    const rendered = await sharp(bytes).raw().toBuffer({ resolveWithObject: true });
    expect(rendered.info.width).toBe(OG_GEOMETRY.og.w);
    expect(rendered.info.height).toBe(OG_GEOMETRY.og.h);

    const approved = await sharp(join(APP_DIR, "public", "og", "root-1200x630.jpg"))
      .raw()
      .toBuffer({ resolveWithObject: true });

    const pixel = (
      image: { data: Buffer; info: { width: number; channels: number } },
      x: number,
      y: number,
    ) => {
      const at = (y * image.info.width + x) * image.info.channels;
      return [image.data[at]!, image.data[at + 1]!, image.data[at + 2]!] as const;
    };

    // Four probes on the flat field — the part of the card the twin reproduces
    // exactly. If the field moved, narrowed or changed colour, these fail.
    const probes: Array<[number, number]> = [
      [1150, 20],
      [1150, 315],
      [1150, 610],
      [1000, 315],
    ];
    for (const [x, y] of probes) {
      const mine = pixel(rendered, x, y);
      const theirs = pixel(approved, x, y);
      for (let channel = 0; channel < 3; channel += 1) {
        // A JPEG is lossy, so a few counts of difference is the encoder, not us.
        expect(Math.abs(mine[channel] - theirs[channel])).toBeLessThanOrEqual(4);
      }
    }
  }, 30_000);

  it("puts a listing's own words on a per-item card without breaking the layout", () => {
    const card = ogTemplate({
      variant: "stay",
      format: "og",
      headline: "Bright single room with an attached bathroom",
      subline: "Gachibowli, Hyderabad · ₹12,000 all in",
    });
    const printed = JSON.stringify(card);
    expect(printed).toContain("Bright single room with an attached bathroom");
    expect(printed).toContain("Gachibowli, Hyderabad");
  });
});
