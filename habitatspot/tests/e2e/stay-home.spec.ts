import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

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

  test("plays once, holds its last frame, and the second film joins it — never a third", async ({
    page,
  }) => {
    await page.goto("/stay");

    const film = page.locator("[data-story-video]");
    await expect(film).toHaveAttribute("data-story-video", "ended", { timeout: STORY_TIMEOUT });

    // The quieter curtain loop cross-fades in over the held frame.
    await expect(page.locator("[data-loop-video]")).toHaveCount(1);

    // Two films on the page is the limit, and it is never exceeded.
    expect(await page.locator("video").count()).toBeLessThanOrEqual(2);
  });

  test("the headline and the search panel are both there once the story ends", async ({ page }) => {
    await page.goto("/stay");

    const film = page.locator("[data-story-video]");
    await expect(film).toHaveAttribute("data-story-video", "ended", { timeout: STORY_TIMEOUT });

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("search")).toBeVisible();
  });
});

test.describe("the second film", () => {
  test("comes up to forty per cent and no further", async ({ page }) => {
    await page.goto("/stay");

    const film = page.locator("[data-story-video]");
    await expect(film).toHaveAttribute("data-story-video", "ended", { timeout: STORY_TIMEOUT });

    // The loop is put inside a wrapper whose only job is to hold it at the
    // agreed level. Reading the wrapper is reading the decision itself.
    const wrapper = page.locator("[data-loop-video]").locator("xpath=..");
    await expect(wrapper).toHaveCSS("opacity", "0.4");
  });
});

test.describe("one night, or one year", () => {
  test("the object is held beside the words, and the scroll drives it", async ({ page }, info) => {
    test.skip(
      info.project.name !== "desktop-chromium",
      "The object is only held beside the words at desktop widths; on a phone it plays through once above them.",
    );

    await page.goto("/stay");

    const pin = page.locator("[data-duration-pin]");
    await pin.scrollIntoViewIfNeeded();
    // Held in place by the browser's own sticking, which is what "pinned" means
    // here: one element, one tool.
    await expect(pin).toHaveCSS("position", "sticky");

    // Driven by the reader's own scrolling. The clay calendar is invisible while
    // the object is still a moon and fades up as the morph runs, so walking the
    // page down through the section and watching that one number is the
    // plainest proof the scroll — and not a timer — is what moves it.
    const clay = page.locator("[data-duration-pin] [data-clay]");
    await expect(clay).toBeAttached();

    // Start from above the section, with the object still below the fold, so
    // the walk down covers the morph from its first frame to its last.
    await page.evaluate(() => {
      const pinned = document.querySelector("[data-duration-pin]");
      if (!pinned) return;
      const top = pinned.getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0, Math.max(0, top - window.innerHeight));
    });
    await page.waitForTimeout(600);

    let highest = 0;
    for (let step = 0; step < 24; step += 1) {
      await page.mouse.wheel(0, 80);
      await page.waitForTimeout(140);
      const now = Number(
        await clay.evaluate((el) => getComputedStyle(el as HTMLElement).opacity),
      );
      if (Number.isFinite(now) && now > highest) highest = now;
    }

    expect(highest).toBeGreaterThan(0.2);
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
