import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * `/stay` — the Stay home page and its choreography.
 *
 * Plain English: each test below is one of the promises the ticket for this
 * page was written against, checked in a real browser rather than argued about.
 * They are grouped the way the page reads: the running order, the film and what
 * hangs off it, the search, the two things that need an account, and the two
 * promises that must never move.
 */

/** How long the hero film runs, with room to spare. It is nine seconds. */
const STORY_TIMEOUT = 20_000;

/**
 * Where a piece of the page sits on the screen, read straight from the
 * browser. Read this way rather than through the test runner's own box, so a
 * panel that is still waiting to rise — hidden, but laid out — measures the
 * same as one that has arrived.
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

/**
 * The nine sections of the page, in the order the Blueprint's page map gives
 * them, plus the two promise strips. Each entry is the section's own heading,
 * which is also what a screen reader announces when it reaches it.
 */
const RUNNING_ORDER = [
  "A room of your own, talked over with the owner.", // 1 · the film
  "Find a place to stay.", // 2 · the search
  "Rooms near your campus, or near your work.", // 3 · near you
  "One night, or one year.", // 4 · how long
  "You talk to the owner. Nobody stands in between.", // 5 · the owner
  "Search, message the owner, go and see it.", // 6 · how it works
  "Owner-declared, and we say so on the listing.", // 7 · trust
  "Never pay before visiting.", // - · the safety strip
  "One bed, or the whole house.", // 8 · categories
  "Parents visiting? Short stays near campus.", // 9 · guides
  "The promise", // - · zero brokerage
];

test.describe("the running order", () => {
  test("the nine sections are on the page, in the order the page map gives", async ({ page }) => {
    await page.goto("/stay");

    // The written text, not the drawn text: one heading is there for a screen
    // reader only, and another is drawn in capitals by the stylesheet. Both are
    // read as they are written, so that is what is compared.
    const headings = await page
      .locator("main h1, main h2")
      .evaluateAll((nodes) => nodes.map((node) => (node.textContent ?? "").replace(/\s+/g, " ").trim()));

    expect(headings).toEqual(RUNNING_ORDER);
  });

  test("every section is announced by its own heading", async ({ page }) => {
    await page.goto("/stay");

    const sections = page.locator("main section[aria-labelledby]");
    expect(await sections.count()).toBeGreaterThanOrEqual(RUNNING_ORDER.length - 1);
  });
});

test.describe("the hero story", () => {
  test("paints its first frame before anything plays, and never loops", async ({ page }) => {
    await page.goto("/stay");

    const film = page.locator("[data-story-video]");
    await expect(film).toHaveCount(1);

    // The poster is a plain picture the server sent, so it is on the screen
    // before any code has run.
    const poster = film.locator("img").first();
    await expect(poster).toHaveAttribute("src", /\/media\/stay\/hero-story(-9x16)?\/poster/);

    // A story, not a loop: the player is asked to stop at the end.
    const loops = await film.locator("video").first().evaluate((v) => (v as HTMLVideoElement).loop);
    expect(loops).toBe(false);
  });

  test("plays once, holds its last frame, and stays the only film on the page", async ({ page }) => {
    await page.goto("/stay");

    // One film, and only one, from the moment the player is on the page.
    await expect(page.locator("video")).toHaveCount(1);

    const film = page.locator("[data-story-video]");
    await expect(film).toHaveAttribute("data-story-video", "ended", { timeout: STORY_TIMEOUT });

    // Nothing joins it when the story ends. There is no second film to fade in
    // over the held frame — no loop player anywhere on the page — so the count
    // is still exactly one.
    await expect(page.locator("video")).toHaveCount(1);
    await expect(page.locator("[data-loop-video]")).toHaveCount(0);

    // And the one film is at rest: it has either reached its end or was never
    // allowed to start. Either way nothing is playing over the hero.
    const atRest = await film
      .locator("video")
      .first()
      .evaluate((v) => (v as HTMLVideoElement).ended || (v as HTMLVideoElement).paused);
    expect(atRest).toBe(true);
  });

  test("the headline and the search panel are both there once the story ends", async ({ page }) => {
    await page.goto("/stay");

    const film = page.locator("[data-story-video]");
    await expect(film).toHaveAttribute("data-story-video", "ended", { timeout: STORY_TIMEOUT });

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("search")).toBeVisible();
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
      await page.goto("/stay");
      // The page streams in behind a loading shell; measure it once the words
      // and the film are really drawn, not the shell.
      await expect(page.locator("h1")).toBeVisible();
      await expect(page.locator("[data-story-video]")).toBeVisible();

      const headline = await rect(page, "h1");
      const film = await rect(page, "[data-story-video]");
      const panel = await rect(page, "[data-hero-panel]");

      // The film stands beside the words, in the end column, and takes the
      // wider share of the row.
      expect(film.left, `${screen.width}px: the film is beside the words`).toBeGreaterThan(
        headline.right,
      );
      expect(film.width, `${screen.width}px: the film has the wider column`).toBeGreaterThan(
        headline.width,
      );
      expect(film.width / film.height).toBeCloseTo(16 / 9, 1);

      // Both the headline and the whole film are on the first screen, and
      // the search panel's top edge is on it too, under both columns.
      expect(headline.bottom, `${screen.width}px: the headline is complete`).toBeLessThanOrEqual(
        screen.height,
      );
      expect(film.top).toBeGreaterThanOrEqual(0);
      expect(film.bottom, `${screen.width}px: the film is complete`).toBeLessThanOrEqual(
        screen.height,
      );
      expect(panel.top, `${screen.width}px: the search starts on screen`).toBeLessThan(
        screen.height,
      );
      expect(panel.top).toBeGreaterThanOrEqual(film.bottom);
    }
  });

  test("on a phone the words come first, then the film, then the search", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile-chromium", "The stacked order is a phone's.");

    await page.goto("/stay");

    const headline = await rect(page, "h1");
    const film = await rect(page, "[data-story-video]");
    const panel = await rect(page, "[data-hero-panel]");

    expect(film.top).toBeGreaterThanOrEqual(headline.bottom);
    expect(panel.top).toBeGreaterThanOrEqual(film.bottom);
    // One column: the film starts where the headline starts.
    expect(Math.abs(film.left - headline.left)).toBeLessThanOrEqual(1);
  });
});

test.describe("one night, or one year", () => {
  test("the three lengths share one short row, and nothing is held in place", async ({ page }, info) => {
    test.skip(
      info.project.name !== "desktop-chromium",
      "The three lengths only sit in a row at laptop widths; on a phone they stack under the object.",
    );

    await page.goto("/stay");

    const section = page.locator("section[aria-labelledby='stay-duration']");
    await section.scrollIntoViewIfNeeded();

    // All three lengths are on the page and visible, each under its own heading.
    const terms = section.getByRole("heading", { level: 3 });
    await expect(terms).toHaveCount(3);
    for (const term of ["One night", "One month", "One year"]) {
      await expect(section.getByRole("heading", { level: 3, name: term })).toBeVisible();
    }

    // Side by side, not one under another: once they have finished arriving,
    // the three headings sit on the same line.
    await expect
      .poll(async () => {
        const tops = await terms.evaluateAll((nodes) =>
          nodes.map((node) => Math.round(node.getBoundingClientRect().top)),
        );
        return new Set(tops).size;
      })
      .toBe(1);

    // Nothing in the section is stuck to the screen: no pin, no sticking. The
    // object sits at the start of the row and scrolls with everything else.
    const stuck = await section.evaluate((el) =>
      Array.from(el.querySelectorAll("*")).filter((node) => {
        const position = getComputedStyle(node).position;
        return position === "sticky" || position === "fixed";
      }).length,
    );
    expect(stuck).toBe(0);

    // And the whole section — heading, object and the three lengths — fits on
    // one screen, rather than stretching the lengths out to fill a screen and
    // a half.
    const fits = await section.evaluate((el) => el.getBoundingClientRect().height <= window.innerHeight);
    expect(fits).toBe(true);
  });

  test("on a tablet the object is left out, and the three lengths take the row", async ({
    page,
  }, info) => {
    test.skip(info.project.name === "mobile-chromium", "A tablet is measured from the desktop run.");

    await page.setViewportSize({ width: 834, height: 1112 });
    await page.goto("/stay");

    const section = page.locator("section[aria-labelledby='stay-duration']");
    await section.scrollIntoViewIfNeeded();

    // The object is not drawn: on a tablet it would stand alone, centred,
    // above the three columns — an orphan row — so the row is the three
    // lengths on their own.
    await expect(page.locator("[data-duration-object]")).toBeHidden();

    // Side by side, on one line.
    const terms = section.getByRole("heading", { level: 3 });
    await expect(terms).toHaveCount(3);
    await expect
      .poll(async () => {
        const tops = await terms.evaluateAll((nodes) =>
          nodes.map((node) => Math.round(node.getBoundingClientRect().top)),
        );
        return new Set(tops).size;
      })
      .toBe(1);
  });

  test("the object plays its story once, as it comes into view", async ({ page }) => {
    await page.goto("/stay");

    const object = page.locator("[data-duration-object]");
    await expect(object).toHaveCount(1);

    // The object rests as a moon with its five stars until it is on the screen.
    // The stars are the night; the two fanned pages are the year. Reading those
    // two opacities before and after the arrival is the plainest proof that the
    // story is played by the arrival, once, to its end — not scrubbed by the
    // scroll bar and left half-formed wherever the reader happens to stop.
    const star = page.locator("[data-duration-object] [data-star]").first();
    const yearPage = page.locator("[data-duration-object] [data-page-l]").first();
    await expect(star).toBeAttached();
    await expect(yearPage).toBeAttached();

    const opacity = (locator: typeof star) =>
      locator.evaluate((el) => Number(getComputedStyle(el as HTMLElement).opacity));

    // Above the fold nothing has happened yet: a moon, no year.
    expect(await opacity(star)).toBeGreaterThan(0.9);
    expect(await opacity(yearPage)).toBeLessThan(0.1);

    // Bring the object into the middle of the screen and stop there.
    await object.scrollIntoViewIfNeeded();
    await page.evaluate(() => {
      const target = document.querySelector("[data-duration-object]");
      if (!target) return;
      const box = target.getBoundingClientRect();
      window.scrollBy(0, box.top + box.height / 2 - window.innerHeight / 2);
    });

    // The story plays to its end on its own clock: the moon is gone and the
    // year is fully up, with the reader having scrolled nothing further.
    await expect.poll(() => opacity(yearPage), { timeout: 8_000 }).toBeGreaterThan(0.9);
    await expect.poll(() => opacity(star), { timeout: 8_000 }).toBeLessThan(0.1);
  });
});

test.describe("the owner and the photograph", () => {
  test("on a tablet the photograph stands beside the conversation, four by three", async ({
    page,
  }, info) => {
    test.skip(info.project.name === "mobile-chromium", "A tablet is measured from the desktop run.");

    await page.setViewportSize({ width: 834, height: 1112 });
    await page.goto("/stay");

    const section = page.locator("section[aria-labelledby='stay-owner-chat']");
    await section.scrollIntoViewIfNeeded();

    // The handover photograph fills its frame, so its box is the frame's. It
    // is found by its file, because the chat drawing beside the words is a
    // picture too.
    const photo = await section.locator('img[src*="handover"]').first().evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, left: r.left, width: r.width, height: r.height };
    });
    const message = await section.locator("[data-chat-line]").first().evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, right: r.right };
    });
    const actions = await section
      .getByRole("button", { name: "Message the owner" })
      .evaluate((el) => el.getBoundingClientRect().top);

    // Beside the words, not under the calls to action.
    expect(photo.left).toBeGreaterThanOrEqual(message.right);
    expect(photo.top).toBeLessThan(actions);
    // The landscape crop on a tablet; the portrait is for the laptop column.
    expect(photo.width / photo.height).toBeCloseTo(4 / 3, 1);
  });
});

test.describe("the sample conversation", () => {
  test("arrives once and is still there when you come back to it", async ({ page }) => {
    await page.goto("/stay");

    const lines = page.locator("[data-chat-line]");
    await expect(lines).toHaveCount(2);

    await lines.first().scrollIntoViewIfNeeded();
    await expect(lines.first()).toHaveCSS("opacity", "1");
    await expect(lines.last()).toHaveCSS("opacity", "1");

    // Away, and back. It never types itself out a second time, so both messages
    // are simply there.
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);
    await lines.first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);

    await expect(lines.first()).toHaveCSS("opacity", "1");
    await expect(lines.last()).toHaveCSS("opacity", "1");
  });
});

test.describe("how it works", () => {
  test("the three tiles fill the width of the page, in equal shares, with the drawings capped", async ({
    page,
  }, info) => {
    test.skip(info.project.name === "mobile-chromium", "On a phone the steps are a list, not a row.");

    await page.goto("/stay");

    const section = page.locator("section[aria-labelledby='how-it-works-stay']");
    await section.scrollIntoViewIfNeeded();

    const edges = await section.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right };
    });
    const tiles = await section.locator("[data-hs-step]").evaluateAll((nodes) =>
      nodes.map((node) => {
        const r = node.getBoundingClientRect();
        return { left: r.left, right: r.right, width: r.width };
      }),
    );
    const drawings = await section
      .locator("[data-hs-step-art]")
      .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().width));

    // The row runs from the page's start edge to its end edge, with no
    // third of the page left empty, and each share is the same width.
    expect(tiles).toHaveLength(3);
    expect(Math.abs(tiles[0].left - edges.left)).toBeLessThanOrEqual(1);
    expect(Math.abs(tiles[2].right - edges.right)).toBeLessThanOrEqual(1);
    expect(Math.abs(tiles[0].width - tiles[1].width)).toBeLessThanOrEqual(1);
    expect(Math.abs(tiles[1].width - tiles[2].width)).toBeLessThanOrEqual(1);

    // The clay objects do not grow with the page: each drawing is capped, and
    // sits centred in its share.
    for (const width of drawings) expect(width).toBeLessThanOrEqual(361);
  });
});

test.describe("the categories on a phone", () => {
  test("slide as a row: three fifths of the screen each, the next one showing, a gutter after the last", async ({
    page,
  }, info) => {
    test.skip(
      info.project.name !== "mobile-chromium",
      "The row is a phone's; from a small tablet up the tiles are a grid.",
    );

    await page.goto("/stay");

    const rail = page.locator("section[aria-labelledby='categories-stay'] ul");
    await rail.scrollIntoViewIfNeeded();
    const width = page.viewportSize()?.width ?? 0;
    const tiles = rail.locator("li");

    const before = await tiles.evaluateAll((nodes) =>
      nodes.map((node) => {
        const r = node.getBoundingClientRect();
        return { left: r.left, right: r.right, width: r.width };
      }),
    );
    expect(before.length).toBeGreaterThan(1);
    // The first tile starts on the page gutter and is three fifths of the
    // screen wide; the second starts on the screen, so the row itself says
    // there is more, and is not cut flush at the edge.
    const gutter = before[0].left;
    expect(gutter).toBeGreaterThan(0);
    expect(Math.abs(before[0].width - width * 0.6)).toBeLessThanOrEqual(1);
    expect(before[1].left).toBeGreaterThan(before[0].right);
    expect(before[1].left).toBeLessThan(width);

    // Slid to the end, the last tile ends a gutter short of the edge rather
    // than against it.
    await rail.evaluate((el) => {
      el.scrollLeft = el.scrollWidth;
    });
    const last = await tiles.last().evaluate((node) => node.getBoundingClientRect().right);
    expect(Math.abs(width - last - gutter)).toBeLessThanOrEqual(1);
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the mid still is the hero, and no film is fetched at all", async ({ page }) => {
    await page.goto("/stay");

    const film = page.locator("[data-story-video]");
    await expect(film.locator("img").first()).toHaveAttribute(
      "src",
      /\/assets\/stay\/hero\/stay-hero-mid-(16x9|9x16)\.webp/,
    );

    // Nothing plays, so nothing is downloaded to play.
    expect(await page.locator("video").count()).toBe(0);
  });

  test("the headline and the search panel are simply there, with nothing missing", async ({
    page,
  }) => {
    await page.goto("/stay");

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("search")).toBeVisible();
  });
});

test.describe("the search", () => {
  test("opens with the answers that were in the address", async ({ page }) => {
    await page.goto("/stay?where=Kothrud&budget=12000");

    const search = page.getByRole("search");
    await expect(search.locator('input[name="where"]')).toHaveValue("Kothrud");
  });

  test("is a real form that points at the results page", async ({ page }) => {
    await page.goto("/stay");
    // Found by its markup rather than by its role, so this holds whether or not
    // the panel has finished rising — it is the form's address that is on trial
    // here, not its timing.
    await expect(page.locator("form[role='search']")).toHaveAttribute("action", "/stay/search");
  });
});

test.describe("with no scripting at all", () => {
  test.use({ javaScriptEnabled: false });

  test("the headline, the search and both promises are in the page the server sent", async ({
    page,
  }) => {
    await page.goto("/stay");

    // `toBeAttached` rather than `toBeVisible` on purpose. Everything below is
    // in the markup the server wrote, which is what "readable with no
    // scripting" and "a search engine sees every sentence" both mean. Whether a
    // streamed part of the page has been swapped into view is a different
    // question, and it is not this test's.
    await expect(page.locator("h1")).toBeAttached();
    await expect(page.locator("h1")).toContainText("A room of your own");
    await expect(page.locator("form[role='search']")).toHaveAttribute("action", "/stay/search");
    await expect(page.locator("#safety-stay")).toContainText("Never pay before visiting.");
    await expect(page.locator("#promise-stay")).toContainText("The promise");
  });
});

test.describe("Save and Message", () => {
  test("ask for an account on the tap, and never before it", async ({ page }) => {
    await page.goto("/stay");
    // Under a busy gate run the page can still be hydrating when the test
    // reaches the button; a tap before hydration is lost, which is not a
    // defect in the page. Wait for the network to settle first.
    await page.waitForLoadState("networkidle");

    const prompt = page.getByText("Sign in to carry on");
    await expect(prompt).toHaveCount(0);

    await page.getByRole("button", { name: "Message the owner" }).click();

    await expect(prompt).toBeVisible();
    // The shared button draws a link as a button, so that is the role it has.
    await expect(page.getByRole("button", { name: "Log in" })).toBeVisible();
  });

  test("the same is true of Save", async ({ page }) => {
    await page.goto("/stay");
    // Under a busy gate run the page can still be hydrating when the test
    // reaches the button; a tap before hydration is lost, which is not a
    // defect in the page. Wait for the network to settle first.
    await page.waitForLoadState("networkidle");

    await expect(page.getByText("Sign in to carry on")).toHaveCount(0);
    const save = page.getByRole("button", { name: "Save it for later" });
    await expect(save).toBeVisible();
    await save.click();
    await expect(page.getByText("Sign in to carry on")).toBeVisible();
  });
});

test.describe("the two promises never move", () => {
  test("neither strip is inside anything that animates them in", async ({ page }) => {
    await page.goto("/stay");

    // The reveal wrapper stamps every block it animates with the name of the
    // tool that owns it. Neither of these two may ever carry that stamp.
    for (const id of ["safety-stay", "promise-stay"]) {
      const section = page.locator(`section:has(> [id="${id}"]), section:has([id="${id}"])`).first();
      await expect(section).toBeVisible();
      expect(await section.getAttribute("data-hs-anim")).toBeNull();
    }
  });
});

test.describe("accessibility", () => {
  test("has no accessibility violations at all", async ({ page }) => {
    await page.goto("/stay");
    // Wait for the story to finish so the page is checked in the state a
    // reader actually sits with, rather than mid-choreography.
    await expect(page.locator("[data-story-video]")).toHaveAttribute(
      "data-story-video",
      "ended",
      { timeout: STORY_TIMEOUT },
    );

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });
});
