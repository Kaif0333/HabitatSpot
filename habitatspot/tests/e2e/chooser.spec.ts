import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * The front door, '/'.
 *
 * Plain English: every line below is one of the promises the ticket for this
 * page was written against, checked in a real browser rather than argued about.
 * The two that matter most are the ones a person would never notice until they
 * cost something: at most two of the three films may play at once, and a search
 * engine must always be shown the chooser rather than being sent through to one
 * mode.
 */

const MODES = [
  { mode: "stay", label: "Stay & Rentals", sixWords: "Rooms and homes to rent, direct." },
  { mode: "buy", label: "Buy & Sell Property", sixWords: "Land, plots and homes to buy." },
  { mode: "jobs", label: "Jobs", sixWords: "Work near you, no placement fee." },
] as const;

/** The three tall panels. */
function panels(page: Page) {
  return page.getByRole("group", { name: "Choose what you are here for" }).getByRole("link");
}

/** The three plain rows underneath — the second, readable way in. */
function rows(page: Page) {
  return page.getByRole("region", { name: "Pick a door." }).getByRole("listitem").getByRole("link");
}

/** How many <video> elements exist, and how many of them are set to play. */
async function videoCount(page: Page) {
  return page.evaluate(() => {
    const all = [...document.querySelectorAll("video")];
    return {
      total: all.length,
      playable: all.filter((v) => v.autoplay || !v.paused).length,
      withoutPoster: all.filter((v) => !v.getAttribute("poster")).length,
    };
  });
}

/**
 * Is the stage fully drawn — every door cell and the paragraph opaque, every
 * headline word in its resting place? This is what the page must settle to
 * however it got there: after the entrance, at once under reduced motion, and
 * from the very first paint with scripting off.
 */
async function stageIsFullyDrawn(page: Page) {
  return page.evaluate(() => {
    const opaque = (selector: string) =>
      [...document.querySelectorAll<HTMLElement>(selector)].every(
        (node) => parseFloat(getComputedStyle(node).opacity) === 1,
      );
    const wordsAtRest = [...document.querySelectorAll<HTMLElement>(".hs-front-door-word > span")].every(
      (word) => getComputedStyle(word).transform === "none",
    );
    return (
      document.querySelectorAll("[data-hs-door-cell]").length === 3 &&
      opaque("[data-hs-door-cell]") &&
      opaque("[data-hs-lead]") &&
      wordsAtRest
    );
  });
}

test.describe("the three doors", () => {
  test("the panels and the plain rows both lead into every mode", async ({ page }) => {
    await page.goto("/");

    await expect(panels(page)).toHaveCount(3);
    // The plain rows are a second, separate way in — the one a keyboard, a
    // screen reader and a search engine all read.
    await expect(rows(page)).toHaveCount(3);
    for (const { mode, label } of MODES) {
      await expect(panels(page).filter({ hasText: label })).toHaveCount(1);
      await expect(rows(page).filter({ hasText: label })).toHaveCount(1);
      // Both go to the same address, and both are in the page the server sent.
      // (The footer links there too, so this counts at least the two doors.)
      expect(await page.locator(`a[href="/${mode}"]`).count()).toBeGreaterThanOrEqual(2);
    }
  });

  test("each row says what its mode is in six words", async ({ page }) => {
    await page.goto("/");
    for (const { sixWords } of MODES) {
      await expect(page.getByText(sixWords, { exact: true })).toBeVisible();
      // Six, counted the way a reader would count them.
      expect(sixWords.split(/\s+/).filter(Boolean)).toHaveLength(6);
    }
  });

  test("the zero-brokerage promise is on the page", async ({ page }) => {
    await page.goto("/");
    const promise = page.getByRole("heading", { name: "The promise" });
    await expect(promise).toBeVisible();
    await expect(page.getByRole("heading", { name: "No brokerage." })).toBeVisible();
    await expect(page.getByRole("heading", { name: "No money between users." })).toBeVisible();
    await expect(page.getByRole("heading", { name: "You talk to the owner yourself." })).toBeVisible();
  });

  test("the footer offers the three modes, not one mode's own pages", async ({ page }) => {
    await page.goto("/");
    // This page belongs to no mode, so its footer must not carry a Stay column
    // — it lists the three doors once more, by their full names.
    const modes = page.getByRole("navigation", { name: "Modes" });
    await expect(modes.getByRole("link")).toHaveCount(3);
    for (const { mode, label } of MODES) {
      await expect(modes.getByRole("link", { name: label })).toHaveAttribute("href", `/${mode}`);
    }
    await expect(page.getByRole("navigation", { name: "Stay & Rentals" })).toHaveCount(0);
  });
});

test.describe("arriving", () => {
  test("the entrance is held from the first paint, then everything settles fully drawn", async ({
    page,
  }) => {
    await page.goto("/");
    // The boot script's mark is what lets the stylesheet hold the entrance
    // before any script has run; without it the pieces would be drawn, hidden
    // and drawn again on a slow connection.
    await expect(page.locator("html")).toHaveAttribute("data-hs-js", "1");
    // The scene takes over on its first frame and says so on the stage.
    await expect(page.locator(".hs-front-door")).toHaveAttribute("data-hs-arrived", "1");
    // And once the entrance has played, nothing is left held or translated.
    await expect.poll(() => stageIsFullyDrawn(page), { timeout: 5_000 }).toBe(true);
  });

  test("under reduced motion the stage is fully drawn at once", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator(".hs-front-door")).toHaveAttribute("data-hs-arrived", "1");
    expect(await stageIsFullyDrawn(page)).toBe(true);
  });

  test("the page the server sends holds nothing back", async ({ page }) => {
    // The site streams its pages behind a loading shell, so a browser with
    // scripting off never sees past that shell — which makes the honest test
    // the page as the server sends it. In it the three doors are complete,
    // and the boot mark that lets the entrance be held is absent, so nothing
    // in that page is hidden by the holding rules.
    const sent = await (await page.request.get("/")).text();
    expect(sent).not.toMatch(/<html[^>]*data-hs-js/);
    expect(sent).toContain('aria-label="Choose what you are here for"');
    for (const mode of ["stay", "buy", "jobs"]) {
      expect(sent).toMatch(new RegExp(`<a[^>]*href="/${mode}"[^>]*data-hs-door="${mode}"|<a[^>]*data-hs-door="${mode}"[^>]*href="/${mode}"`));
    }
    // The stage's own stylesheet names the mark in a selector, which is not
    // the same as the stage carrying it; only the attribute with a value is.
    expect(sent).not.toContain('data-hs-arrived="');
  });
});

test.describe("the films behind the panels", () => {
  test("never more than two can play at once, and each keeps its poster", async ({ page }) => {
    await page.goto("/");
    // Give the panels a moment to decide which of them is allowed to move.
    await page.waitForTimeout(1200);

    const before = await videoCount(page);
    expect(before.playable).toBeLessThanOrEqual(2);
    expect(before.withoutPoster).toBe(0);

    // Wake one panel with the pointer; the budget still holds.
    const box = await panels(page).nth(0).boundingBox();
    if (box) await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(1200);

    const after = await videoCount(page);
    expect(after.playable).toBeLessThanOrEqual(2);
    expect(after.withoutPoster).toBe(0);
  });

  test("with reduce-motion asked for, nothing moves at all", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.waitForTimeout(800);
    const videos = await videoCount(page);
    expect(videos.total).toBe(0);
    // And the page is still entirely usable — and entirely drawn: a
    // reduced-motion visitor never looks at a blank stage.
    await expect(panels(page)).toHaveCount(3);
    expect(await stageIsFullyDrawn(page)).toBe(true);
  });
});

test.describe("keyboard and choosing", () => {
  test("the arrow keys walk across the panels", async ({ page }) => {
    await page.goto("/");
    await panels(page).nth(0).focus();
    await expect(panels(page).nth(0)).toBeFocused();

    await page.keyboard.press("ArrowRight");
    await expect(panels(page).nth(1)).toBeFocused();
    await page.keyboard.press("End");
    await expect(panels(page).nth(2)).toBeFocused();
    await page.keyboard.press("Home");
    await expect(panels(page).nth(0)).toBeFocused();
  });

  test("pressing Enter on a panel opens that mode", async ({ page }) => {
    await page.goto("/");
    await panels(page).nth(1).focus();
    await page.keyboard.press("Enter");
    await page.waitForURL("**/buy");
    await expect(page.locator("html")).toHaveAttribute("data-mode", "buy");
  });
});

test.describe("what a crawler sees", () => {
  test("'/' answers with the chooser and never a redirect", async ({ page }) => {
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    expect(new URL(page.url()).pathname).toBe("/");
  });

  test("a returning visitor gets the 'chose wrong?' line, and it is not in the sent page", async ({
    page,
  }) => {
    // Nothing remembered yet: no line.
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Chose wrong? Forget it." })).toHaveCount(0);

    // Choose a mode, which is what makes somebody a returning visitor, and come back.
    await panels(page).nth(2).click();
    await page.waitForURL("**/jobs");
    await page.goto("/");
    await expect(page.getByText("Last time you were in Jobs.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Carry on in Jobs" })).toBeVisible();

    // It is added by the browser, so it is not in what the server sent.
    const sent = await page.request.get("/");
    expect(await sent.text()).not.toContain("Last time you were in");

    // And it can be forgotten.
    await page.getByRole("button", { name: "Chose wrong? Forget it." }).click();
    await expect(page.getByText("Last time you were in Jobs.")).toHaveCount(0);
  });

  test("the search action is on the front door, with the site's own identity", async ({ page }) => {
    await page.goto("/");
    const raw = await page.locator("script#hs-search-action").textContent();
    expect(raw).toBeTruthy();
    const data = JSON.parse(raw!);
    expect(data["@type"]).toBe("WebSite");
    expect(data.potentialAction[0]["@type"]).toBe("SearchAction");

    // The same identity as the block the root layout prints on every page.
    const site = JSON.parse((await page.locator("script#hs-site-schema").textContent())!);
    const website = site.find((block: { "@type": string }) => block["@type"] === "WebSite");
    expect(data["@id"]).toBe(website["@id"]);
  });

  test("it carries a canonical link and a share picture", async ({ page }) => {
    await page.goto("/");
    // The front door's canonical is the site root itself, with or without the
    // closing slash — never a filtered or tracked copy of it.
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /^https?:\/\/[^/]+\/?$/,
    );
    await expect(page.locator('meta[property="og:image"]').first()).toHaveAttribute(
      "content",
      /\/og\//,
    );
  });
});

test("the front door has no accessibility violations", async ({ page }) => {
  await page.goto("/");
  // The page arrives in pieces, and the main content is one of the later
  // pieces. Reading the page before it is there would judge an empty shell —
  // which is why this waits for the headline first, and then judges everything.
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // And for the opening crossfade to finish: a colour on its way from one value
  // to another is a frame nobody ever reads, and judging it is how a contrast
  // check ends up passing or failing on how busy the machine happens to be.
  // Movement meant to go on for ever is left alone.
  await page.waitForFunction(
    () =>
      document
        .getAnimations()
        .every(
          (animation) =>
            animation.playState !== "running" ||
            animation.effect?.getComputedTiming().iterations === Infinity,
        ),
    undefined,
    { timeout: 5_000 },
  );
  // The three doors arrive as one block that fades up. That fade is driven
  // frame by frame by script rather than by the browser's own animation
  // list, so it is not covered by the wait above: on a slow machine the doors
  // can still be half-transparent when the reading starts, and a contrast
  // check on half-transparent text measures a colour nobody ever sees. Wait
  // until every door, and everything above it, is fully opaque.
  await page.waitForFunction(
    () =>
      [...document.querySelectorAll('main a[href^="/"]')].every((link) => {
        let node: Element | null = link;
        while (node) {
          if (parseFloat(getComputedStyle(node).opacity) < 1) return false;
          node = node.parentElement;
        }
        return true;
      }),
    undefined,
    { timeout: 10_000 },
  );
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});
