import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * `/buy` — the Buy home page and its choreography.
 *
 * Plain English: every promise the ticket for this page was written against is
 * checked here in a real browser instead of being argued about. The groups
 * below read in the order the page does — the running order, the aerial film
 * and the boundary drawn on it, the search, the deed card, the slabs, the
 * papers, the map, and the two states the page has to survive (no scripting at
 * all, and a reader who has asked for less movement).
 */

/**
 * The hero film runs ten seconds. The budget here is far longer than that on
 * purpose: a first visit fetches the clip and the code for three heavy visuals
 * at once, and on a slow machine that queue is what is being waited on, not the
 * film. Anything that actually stops the film failing fails long before this.
 */
const STORY_TIMEOUT = 45_000;

/** How long a piece of the page that is fetched on approach may take to land. */
const APPROACH_TIMEOUT = 30_000;

/**
 * The eight sections of the page, in the order the Blueprint's page map gives
 * them (row 13), plus the two shared promise strips that ride alongside them
 * exactly as they do on `/stay` and `/jobs`. Each line is the heading a screen
 * reader announces when it reaches that section.
 */
const RUNNING_ORDER = [
  "Land, direct from the owner.", // 1 · the aerial film
  "Where, how big, and your top figure.", // 2 · the search
  "The owner draws the plot on the map.", // 3 · outline your plot
  "Price per unit, on every listing.", // 4 · the deed card
  "The owner first. An agent only if you ask.", // 5 · owner against agent
  "Two acres is hard to picture. Three plots side by side is not.", // 6 · the slabs
  "The papers, as the owner declares them.", // 7 · the documents
  "Never pay before visiting.", // - · the safety strip
  "Land, plots and built property.", // 8 · categories
  "The promise", // - · zero brokerage
];

/** Scroll a section into view and let anything held back for it arrive. */
async function reach(page: Page, headingId: string) {
  const heading = page.locator(`#${headingId}`);
  await heading.scrollIntoViewIfNeeded();
  await expect(heading).toBeVisible();
}

/** Where an element sits on screen, or a plain failure if it was never laid out. */
async function box(target: ReturnType<Page["locator"]>) {
  const rect = await target.boundingBox();
  if (!rect) throw new Error("the element is not laid out on the page");
  return rect;
}

/**
 * Where a piece of the page sits on the screen, read straight from the
 * browser rather than through the runner's own box, so a piece that is laid
 * out but not yet shown measures the same as one that is.
 */
async function rect(page: Page, selector: string) {
  return page.locator(selector).first().evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height };
  });
}

/** The two laptop-and-up screens the hero is designed to fit. */
const WIDE_SCREENS = [
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
] as const;

test.describe("the running order", () => {
  test("the eight sections and both promises are on the page, in order", async ({ page }) => {
    await page.goto("/buy");

    const headings = await page
      .locator("main h1, main h2")
      .evaluateAll((nodes) =>
        nodes.map((node) => (node.textContent ?? "").replace(/\s+/g, " ").trim()),
      );

    expect(headings).toEqual(RUNNING_ORDER);
  });

  test("every section is announced by its own heading", async ({ page }) => {
    await page.goto("/buy");

    const sections = page.locator("main section[aria-labelledby]");
    expect(await sections.count()).toBeGreaterThanOrEqual(RUNNING_ORDER.length);
  });

  test("no section shape is used twice: only one search, one film, one map", async ({ page }) => {
    await page.goto("/buy");

    await expect(page.locator("[data-story-video]")).toHaveCount(1);
    await expect(page.locator("form[role='search']")).toHaveCount(1);
    // The aerial hero is the only film on `/buy`; nothing else here is video.
    expect(await page.locator("video").count()).toBeLessThanOrEqual(1);
  });
});

test.describe("the hero story", () => {
  // Watching a ten-second film to its end does not fit the suite's ordinary
  // half-minute, so these three ask for their own.
  test.setTimeout(120_000);

  test("paints its first frame before anything plays, and never loops", async ({ page }) => {
    await page.goto("/buy");

    const film = page.locator("[data-story-video]");
    await expect(film).toHaveCount(1);

    // The poster is a plain picture the server sent, on screen before any code
    // has run.
    await expect(film.locator("img").first()).toHaveAttribute(
      "src",
      /\/media\/buy\/hero-story(-9x16)?\/poster/,
    );

    const loops = await film
      .locator("video")
      .first()
      .evaluate((v) => (v as HTMLVideoElement).loop);
    expect(loops).toBe(false);
  });

  test("plays once and then holds its last frame", async ({ page }) => {
    await page.goto("/buy");

    const film = page.locator("[data-story-video]");
    await expect(film).toHaveAttribute("data-story-video", "ended", { timeout: STORY_TIMEOUT });

    // Held, not rewound: the playhead is left at the end of the clip.
    const atEnd = await film.locator("video").first().evaluate((node) => {
      const v = node as HTMLVideoElement;
      return Number.isFinite(v.duration) ? v.duration - v.currentTime < 0.5 : true;
    });
    expect(atEnd).toBe(true);
  });

  test("the boundary is drawn by the film's own playhead, and only in the last third", async ({
    page,
  }) => {
    await page.goto("/buy");

    const film = page.locator("[data-story-video]");
    const line = page.locator("[data-hs-boundary-line]");

    // Nothing is drawn on the opening frame.
    await expect(line).toHaveAttribute("points", "");

    // Wait for the film to actually start. Drawing does not begin until two
    // thirds of the way through it, so nothing that matters is missed — and a
    // page that is still fetching is not evidence about the choreography.
    await expect(film).toHaveAttribute("data-story-video", /playing|ended/, {
      timeout: STORY_TIMEOUT,
    });

    // Sample the film as it runs: at every moment, how far through the clip we
    // are, how many points of the boundary have been drawn, and how far up the
    // caveat is. This is the evidence for the next two tests as well.
    const samples: { played: number; points: number; caveat: number }[] = [];
    const deadline = Date.now() + STORY_TIMEOUT;
    for (;;) {
      const shot = await page.evaluate(() => {
        const video = document.querySelector("[data-story-video] video") as HTMLVideoElement | null;
        const polyline = document.querySelector("[data-hs-boundary-line]");
        const caveat = document.querySelector("[data-hs-boundary-caveat]") as HTMLElement | null;
        const points = polyline?.getAttribute("points") ?? "";
        return {
          played:
            video && Number.isFinite(video.duration) && video.duration > 0
              ? video.currentTime / video.duration
              : 0,
          points: points === "" ? 0 : points.trim().split(/\s+/).length,
          caveat: caveat ? Number(caveat.style.opacity || "0") : 0,
          ended: document.querySelector("[data-story-video]")?.getAttribute("data-story-video") === "ended",
        };
      });
      samples.push({ played: shot.played, points: shot.points, caveat: shot.caveat });
      if (shot.ended || Date.now() > deadline) break;
      await page.waitForTimeout(60);
    }

    // Something was actually watched, rather than the film failing silently.
    expect(samples.some((s) => s.played > 0.1)).toBe(true);

    // Nothing is drawn before two thirds of the way through. One point is the
    // starting corner the line always carries, so "drawn" means more than one.
    const early = samples.filter((s) => s.played > 0.05 && s.played < 0.6);
    expect(early.every((s) => s.points <= 1)).toBe(true);

    // By the end the boundary is a closed four-cornered ring: five points.
    await expect(film).toHaveAttribute("data-story-video", "ended", { timeout: STORY_TIMEOUT });
    const finalPoints = await line.evaluate((el) =>
      (el.getAttribute("points") ?? "").trim().split(/\s+/).length,
    );
    expect(finalPoints).toBe(5);

    // The caveat rises WITH the line and never after it: there is no moment at
    // which the boundary is being drawn and the words are not yet arriving.
    const whileDrawing = samples.filter((s) => s.points > 1);
    expect(whileDrawing.length).toBeGreaterThan(0);
    expect(whileDrawing.every((s) => s.caveat > 0)).toBe(true);
  });

  test("“indicative boundary, not a survey” is on the film, and fully up by the end", async ({
    page,
  }) => {
    await page.goto("/buy");

    const caveat = page.locator("[data-hs-boundary-caveat]");
    await expect(caveat).toHaveText("Indicative boundary, not a survey");

    await expect(page.locator("[data-story-video]")).toHaveAttribute(
      "data-story-video",
      "ended",
      { timeout: STORY_TIMEOUT },
    );
    await expect(caveat).toHaveCSS("opacity", "1");
  });
});

test.describe("the hero fits the screen", () => {
  test("from a laptop up the words and the film share one row, and the search starts on the first screen", async ({
    page,
  }, info) => {
    test.skip(
      info.project.name === "mobile-chromium",
      "Two columns only from a laptop up; a phone stacks the words, the film and the search.",
    );

    for (const screen of WIDE_SCREENS) {
      await page.setViewportSize(screen);
      await page.goto("/buy");
      // The page streams in behind a loading shell, and the boxes behind their
      // own boundary; measure each once it is really drawn.
      await expect(page.locator("h1")).toBeVisible();
      await expect(page.locator("[data-story-video]")).toBeVisible();
      await expect(page.locator("form[role='search']")).toBeVisible();

      const headline = await rect(page, "h1");
      const film = await rect(page, "[data-story-video]");
      const search = await rect(page, "form[role='search']");

      // The film stands beside the words, in the end column, with the wider
      // share of the row, and keeps the film's own shape — which is what the
      // boundary drawn on it depends on.
      expect(film.left, `${screen.width}px: the film is beside the words`).toBeGreaterThan(
        headline.right,
      );
      expect(film.width, `${screen.width}px: the film has the wider column`).toBeGreaterThan(
        headline.width,
      );
      expect(film.width / film.height).toBeCloseTo(16 / 9, 1);

      // The headline and the whole film are on the first screen, and the
      // search bar's top edge is on it too, under both columns.
      expect(headline.bottom, `${screen.width}px: the headline is complete`).toBeLessThanOrEqual(
        screen.height,
      );
      expect(film.top).toBeGreaterThanOrEqual(0);
      expect(film.bottom, `${screen.width}px: the film is complete`).toBeLessThanOrEqual(
        screen.height,
      );
      expect(search.top, `${screen.width}px: the search starts on screen`).toBeLessThan(
        screen.height,
      );
      expect(search.top).toBeGreaterThanOrEqual(film.bottom);
    }
  });

  test("on a phone the two ways on are the same width as each other", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile-chromium", "The equal pair is a phone's rule.");

    await page.goto("/buy");

    const hero = page.locator("section[aria-labelledby='buy-hero-heading']");
    const search = await box(hero.getByRole("link", { name: "Search land and property" }));
    const post = await box(hero.getByRole("link", { name: "Post a property" }));

    // Equal, not a long button over a short one — and either side by side on
    // one line or one under the other at the full width of the words.
    expect(Math.abs(search.width - post.width)).toBeLessThanOrEqual(1);
    const sideBySide = Math.abs(search.y - post.y) <= 1;
    const stacked = Math.abs(search.x - post.x) <= 1 && post.y >= search.y + search.height;
    expect(sideBySide || stacked).toBe(true);
    if (stacked) {
      // Stacked, each is as wide as the column — the width the film takes.
      const film = await box(hero.locator("[data-story-video]"));
      expect(Math.abs(search.width - film.width)).toBeLessThanOrEqual(1);
    }

    // And the stacked order underneath: the film after the words, the search
    // after the film.
    const headline = await rect(page, "h1");
    const film = await rect(page, "[data-story-video]");
    expect(film.top).toBeGreaterThanOrEqual(headline.bottom);
    await expect(page.locator("form[role='search']")).toBeAttached();
    const bar = await rect(page, "form[role='search']");
    expect(bar.top).toBeGreaterThanOrEqual(film.bottom);
  });
});

test.describe("the search", () => {
  test("is a real form pointing at the Buy results page", async ({ page }) => {
    await page.goto("/buy");
    await expect(page.locator("form[role='search']")).toHaveAttribute("action", "/buy/search");
  });

  test("opens with the answers that were already in the address", async ({ page }) => {
    await page.goto("/buy?where=Shamirpet");

    const search = page.getByRole("search");
    await expect(search.locator('input[name="where"]')).toHaveValue("Shamirpet");
  });
});

test.describe("the deed card", () => {
  // The card's code is fetched on approach, and on a cold start that fetch is
  // what this test spends its time on.
  test.setTimeout(120_000);

  test("turns itself over once, and stays turned", async ({ page }) => {
    await page.goto("/buy");
    // The card is fetched only when the reader is near it; under a busy gate
    // run that fetch competes with every other test, so let the network
    // settle before measuring how long it takes to arrive.
    await page.waitForLoadState("networkidle");
    await reach(page, "buy-price-heading");

    const card = page.locator('[role="button"][aria-pressed]').first();
    await expect(card).toBeVisible({ timeout: APPROACH_TIMEOUT });
    // On a phone the words above the card push it below the fold, so a reader
    // scrolls on to look at it; do the same, rather than judge a card nobody
    // has seen yet.
    await card.scrollIntoViewIfNeeded();

    // The flip IS the explanation, so it happens on its own, once.
    await expect(card).toHaveAttribute("aria-pressed", "true", { timeout: APPROACH_TIMEOUT });

    // Scrolling away and back does not turn it again.
    await reach(page, "buy-hero-heading");
    await reach(page, "buy-price-heading");
    await expect(card).toHaveAttribute("aria-pressed", "true");
  });

  test("the invitation to turn it sits directly under the card, at the card's own width", async ({
    page,
  }) => {
    await page.goto("/buy");
    await page.waitForLoadState("networkidle");
    await reach(page, "buy-price-heading");

    const card = page.locator('[role="button"][aria-pressed]').first();
    await expect(card).toBeVisible({ timeout: APPROACH_TIMEOUT });
    const cardBox = await box(card);
    const hintBox = await box(page.getByText("Turn the card over for the arithmetic."));

    // The card is a portrait object, four wide by five tall, never wider than
    // 420 pixels; the space the page keeps for it is exactly that shape.
    expect(cardBox.width).toBeLessThanOrEqual(421);
    expect(cardBox.height / cardBox.width).toBeCloseTo(5 / 4, 1);

    // The words are a caption: directly under the card, starting where the
    // card starts, with only the block's one small gap between them.
    const gap = hintBox.y - (cardBox.y + cardBox.height);
    expect(gap).toBeGreaterThanOrEqual(0);
    expect(gap).toBeLessThanOrEqual(12);
    expect(Math.abs(hintBox.x - cardBox.x)).toBeLessThanOrEqual(1);
  });

  test("the arithmetic is readable whichever way the card is facing", async ({ page }) => {
    await page.goto("/buy");
    await reach(page, "buy-price-heading");

    // The breakdown is always in the page for a screen reader, on the back of
    // the card or beside it.
    await expect(page.getByText("One plot, worked through").first()).toBeAttached({
      timeout: APPROACH_TIMEOUT,
    });
    await expect(page.getByText("Price per sq ft").first()).toBeAttached();
  });
});

test.describe("the slabs", () => {
  test("are drawn to true relative scale from the real areas", async ({ page }) => {
    await page.goto("/buy");
    await reach(page, "buy-compare-heading");

    const slabs = page.locator('[role="list"][aria-label="Plots compared by area"] [role="listitem"]');
    await expect(slabs).toHaveCount(3, { timeout: APPROACH_TIMEOUT });

    // Each slab's top face is laid out at its own width; four times the land is
    // twice the side, which is the whole claim the section makes.
    const sides = await slabs.evaluateAll((items) =>
      items.map((item) => {
        const face = item.querySelector('[style*="rotateX"]') as HTMLElement | null;
        return face ? face.offsetWidth : 0;
      }),
    );

    expect(sides.every((s) => s > 0)).toBe(true);
    // 1,200 · 2,400 · 4,800 sq ft → sides in the ratio 1 : √2 : 2.
    expect(sides[1] / sides[0]).toBeCloseTo(Math.SQRT2, 1);
    expect(sides[2] / sides[0]).toBeCloseTo(2, 1);

    // And the areas under them are the ones the ratio was worked out from.
    await expect(slabs.nth(0)).toHaveAttribute("aria-label", /1,200 square feet/);
    await expect(slabs.nth(2)).toHaveAttribute("aria-label", /4,800 square feet/);
  });
});

test.describe("the papers", () => {
  test("every tab is owner-declared, and none of them claims a check", async ({ page }) => {
    await page.goto("/buy");
    await reach(page, "buy-documents-heading");

    const tabs = page.locator("[data-hs-tab]");
    await expect(tabs).toHaveCount(3);

    for (let i = 0; i < 3; i += 1) {
      await expect(tabs.nth(i)).toContainText("Owner-declared");
    }

    await expect(tabs.nth(0)).toContainText("Title deed");
    await expect(tabs.nth(1)).toContainText("Encumbrance certificate");
    await expect(tabs.nth(2)).toContainText("Tax receipts");
  });

  test("they fan open and end up fully in place", async ({ page }) => {
    await page.goto("/buy");
    await reach(page, "buy-documents-heading");

    const tabs = page.locator("[data-hs-tab]");
    for (let i = 0; i < 3; i += 1) {
      await expect(tabs.nth(i)).toHaveCSS("opacity", "1", { timeout: 10_000 });
    }
  });
});

test.describe("the map", () => {
  test("asks for its tiles through our own address, and not before it is approached", async ({
    page,
  }) => {
    const tileRequests: string[] = [];
    page.on("request", (request) => {
      const url = request.url();
      if (url.includes("/tiles/") || url.includes("arcgisonline") || url.includes("basemaps")) {
        tileRequests.push(url);
      }
    });

    await page.goto("/buy");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // Nothing has been asked for while the reader is still at the top.
    expect(tileRequests).toEqual([]);

    await reach(page, "buy-outline-heading");
    await expect(page.locator("[data-hs-map]")).toBeVisible({ timeout: APPROACH_TIMEOUT });
    await page.waitForTimeout(2_000);

    // Every tile came from us. No picture company is told which patch of ground
    // this reader is looking at.
    expect(tileRequests.length).toBeGreaterThan(0);
    for (const url of tileRequests) {
      expect(new URL(url).pathname.startsWith("/api/tiles/")).toBe(true);
    }
  });

  test("is a wide strip on a phone and four by three above it, with the statutory sentence under it on a phone and beside it from a laptop up", async ({
    page,
  }) => {
    await page.goto("/buy");
    await reach(page, "buy-outline-heading");

    const map = page.locator("[data-hs-map]");
    await expect(map).toBeVisible({ timeout: APPROACH_TIMEOUT });
    const mapBox = await box(map);

    // The shape is this page's rule for the map: sixteen by nine on a phone,
    // four by three from the small-tablet width (640 pixels) up.
    const width = page.viewportSize()?.width ?? 0;
    const tabletUp = width >= 640;
    expect(mapBox.width / mapBox.height).toBeCloseTo(tabletUp ? 4 / 3 : 16 / 9, 1);
    expect(mapBox.width).toBeLessThanOrEqual(921);

    // The sentence the specification requires. On a phone (and a tablet) it
    // sits UNDER the map, in the map's own column, starting where the map
    // starts. From a laptop up (1024 pixels) it sits BESIDE the map, at the
    // top of the side rail, level with the map's top edge — so the map's
    // column is not left with an empty third of the page beside it.
    const sentenceBox = await box(
      page.getByText(
        "Indicative boundary drawn by the owner. Not a survey. Verify title and encumbrance through the official land records before any payment.",
      ),
    );
    const laptopUp = width >= 1024;
    if (laptopUp) {
      expect(sentenceBox.x).toBeGreaterThanOrEqual(mapBox.x + mapBox.width);
      expect(sentenceBox.y).toBeGreaterThanOrEqual(mapBox.y - 1);
      expect(sentenceBox.y).toBeLessThan(mapBox.y + mapBox.height / 4);
    } else {
      expect(sentenceBox.y).toBeGreaterThanOrEqual(mapBox.y + mapBox.height);
      expect(Math.abs(sentenceBox.x - mapBox.x)).toBeLessThanOrEqual(1);
    }
  });

  test("a tile failure leaves a readable still, not a grey hole", async ({ page }) => {
    await page.route("**/api/tiles/**", (route) => route.abort());

    await page.goto("/buy");
    // The map's code is fetched only once the reader is near it; on a busy gate
    // run that fetch competes with every other test, so let the page settle
    // before walking down to it — the same courtesy the map's other tests show.
    await page.waitForLoadState("networkidle");
    await reach(page, "buy-outline-heading");

    const map = page.locator("[data-hs-map]");
    await expect(map).toHaveAttribute("data-hs-map", "failed", { timeout: APPROACH_TIMEOUT });

    // The boundary is still drawn, the imagery is honestly explained, and the
    // sentence the product specification requires is exactly where it was.
    await expect(map.locator("polygon")).toBeVisible();
    await expect(map).toContainText("Imagery unavailable");
    await expect(
      page.getByText(
        "Indicative boundary drawn by the owner. Not a survey. Verify title and encumbrance through the official land records before any payment.",
      ),
    ).toBeVisible();
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the mid still is the hero, with the boundary already on it and no film fetched", async ({
    page,
  }) => {
    await page.goto("/buy");

    await expect(page.locator("[data-story-video] img").first()).toHaveAttribute(
      "src",
      /\/assets\/buy\/hero\/buy-hero-mid-(16x9|9x16)\.webp/,
    );
    expect(await page.locator("video").count()).toBe(0);

    // Nothing to watch, so the story is already at its end: the ring is closed
    // and the caveat is fully up from the first paint. While the page is still
    // streaming in, the hero's stand-in and the hero itself can both be in the
    // document for a moment; wait until exactly one boundary is left.
    const boundary = page.locator("[data-hs-boundary-line]");
    await expect(boundary).toHaveCount(1);
    const points = await boundary.evaluate((el) => (el.getAttribute("points") ?? "").trim().split(/\s+/).length);
    expect(points).toBe(5);
    await expect(page.locator("[data-hs-boundary-caveat]")).toHaveCSS("opacity", "1");
  });

  test("nothing is missing: the headline, the search and both promises are all there", async ({
    page,
  }) => {
    await page.goto("/buy");

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("search")).toBeVisible();
    await expect(page.locator("#safety-buy")).toContainText("Never pay before visiting.");
    await expect(page.locator("#promise-buy")).toContainText("The promise");
  });
});

test.describe("with no scripting at all", () => {
  test.use({ javaScriptEnabled: false });

  test("the headline, the search, the caveat and both promises are in the page the server sent", async ({
    page,
  }) => {
    await page.goto("/buy");

    // `toBeAttached`, not `toBeVisible`: what is on trial is the markup the
    // server wrote, which is what "readable with scripting off" means and what
    // a search engine reads.
    await expect(page.locator("h1")).toBeAttached();
    await expect(page.locator("h1")).toContainText("Land, direct from the owner.");
    await expect(page.locator("form[role='search']")).toHaveAttribute("action", "/buy/search");
    await expect(page.locator("#safety-buy")).toContainText("Never pay before visiting.");
    await expect(page.locator("#promise-buy")).toContainText("The promise");
    await expect(page.locator("#buy-outline-heading")).toBeAttached();

    // The honest half of the boundary sentence never depends on scripting.
    expect(await page.content()).toContain("Indicative boundary, not a survey");
  });
});

test.describe("the promises never move", () => {
  test("neither strip is inside anything that animates it in", async ({ page }) => {
    await page.goto("/buy");

    for (const id of ["safety-buy", "promise-buy"]) {
      const section = page.locator(`section:has(> [id="${id}"]), section:has([id="${id}"])`).first();
      await expect(section).toBeVisible();
      expect(await section.getAttribute("data-hs-anim")).toBeNull();
    }
  });
});

test.describe("accessibility", () => {
  test.setTimeout(120_000);

  test("has no accessibility violations at all", async ({ page }) => {
    await page.goto("/buy");
    // Checked in the state a reader actually sits with, rather than
    // mid-choreography.
    await expect(page.locator("[data-story-video]")).toHaveAttribute(
      "data-story-video",
      "ended",
      { timeout: STORY_TIMEOUT },
    );

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });
});
