import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * `/jobs` — the Jobs home page.
 *
 * Plain English: every test below is one of the promises the ticket for this
 * page was written against, checked in a real browser rather than argued
 * about. Where a promise is about something NOT happening — the backdrop not
 * starting while the film is still loading, the safety band not moving, the
 * icons not leaning on a touch screen — the test proves the absence, because
 * those are the promises that quietly rot.
 */

/** The page under test. */
const HOME = "/jobs";

/** The eight sections, in the order the site plan fixes them (row 21). */
const SECTIONS = [
  "jobs-hero",
  "jobs-search",
  "jobs-apply",
  "jobs-post-speed",
  "categories-jobs",
  "safety-jobs",
  "jobs-hired",
  "jobs-employers",
] as const;

/** Scroll to the bottom in steps, so every scroll-driven scene gets its turn. */
async function scrollThrough(page: Page, steps = 14) {
  for (let step = 0; step < steps; step += 1) {
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(120);
  }
}

test.describe("the eight sections", () => {
  test("are all present, in the order the site plan fixes", async ({ page }) => {
    await page.goto(HOME);

    const ids = await page
      .locator("h1[id], h2[id]")
      .evaluateAll((nodes) => nodes.map((node) => node.id));

    expect(ids).toEqual([...SECTIONS]);
  });

  test("each section says one thing, and says it in real words", async ({ page }) => {
    await page.goto(HOME);

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Every kind of work, on one street.",
    );
    // One h1 and one only.
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);

    // Nothing on the page pretends to be finished when it is not.
    const body = (await page.locator("body").innerText()).toLowerCase();
    for (const tell of ["lorem", "placeholder", "coming soon", "your text here"]) {
      expect(body).not.toContain(tell);
    }
  });
});

test.describe("the hero", () => {
  test("plays the story once and holds it, and never loops", async ({ page, isMobile }) => {
    await page.goto(HOME);
    const video = page.locator("[data-story-video] video");

    if (isMobile) {
      // There is no tall cut of the film, so a phone gets the tall still with
      // a slow push instead — and downloads no video at all.
      await expect(video).toHaveCount(0);
      await expect(page.locator('img[src*="jobs-hero-first-9x16"]')).toBeVisible();
      return;
    }

    await expect(video).toHaveCount(1);
    await expect(video).toHaveJSProperty("loop", false);
    await expect(video).toHaveJSProperty("muted", true);
    // It holds its last frame: the box says so, and the file is not rewound.
    await expect(page.locator("[data-story-video]").first()).toHaveAttribute(
      "data-story-video",
      /playing|ended/,
      { timeout: 15_000 },
    );
  });

  test("paints a still backdrop first, and only then the moving one", async ({ page, isMobile }) => {
    test.skip(isMobile, "the film, and so the backdrop it waits for, is the wide cut");
    await page.goto(HOME);

    const hero = page.locator("section:has(h1)");
    // Before anything has played there is no 3D at all: the bands are painted
    // by the stylesheet, so the film has the connection to itself.
    expect(await hero.locator("canvas").count()).toBe(0);

    // Once the film is really running, the moving backdrop is asked for.
    await expect(page.locator("[data-story-video] video")).toHaveJSProperty("paused", false, {
      timeout: 15_000,
    });
    await expect(hero.locator("canvas")).toHaveCount(1, { timeout: 15_000 });
  });

  test("falls back to the static wash when the graphics card refuses", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the moving backdrop only ever starts beside the wide cut");

    // No WebGL anywhere on this page, at all.
    await page.addInitScript(() => {
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function patched(
        this: HTMLCanvasElement,
        kind: string,
        ...rest: unknown[]
      ) {
        if (kind === "webgl" || kind === "webgl2" || kind === "experimental-webgl") return null;
        return (real as (...args: unknown[]) => unknown).call(this, kind, ...rest);
      } as typeof HTMLCanvasElement.prototype.getContext;
    });

    await page.goto(HOME);
    const hero = page.locator("section:has(h1)");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForTimeout(2_000);

    // Nothing drawn in 3D, and the hero still has a painted backdrop.
    expect(await hero.locator("canvas").count()).toBe(0);
    const painted = await hero.evaluate((node) => {
      const layer = node.querySelector<HTMLElement>("[aria-hidden='true']");
      return layer ? getComputedStyle(layer).backgroundImage : "";
    });
    expect(painted).toContain("linear-gradient");
  });

  test("floats the nine Jobs objects, and leaves them alone on a touch screen", async ({
    page,
    isMobile,
  }) => {
    await page.goto(HOME);
    const icons = page.locator('img[src*="jobs-icon-"]');

    if (isMobile) {
      // A finger has nothing to lean toward, so the whole layer is left out.
      await expect(icons.first()).toBeHidden();
      return;
    }

    await expect(icons).toHaveCount(9);

    // The hero is the section that holds the page's one h1. Make sure it is
    // laid out and on screen before measuring it: on a slow machine the
    // headline can be announced before the section has a size.
    const hero = page.locator("section").filter({ has: page.locator("h1") }).first();
    await expect(hero).toBeVisible();
    await hero.scrollIntoViewIfNeeded();
    await page.waitForLoadState("networkidle");
    const box = await hero.boundingBox();
    expect(box).not.toBeNull();
    const before = await icons.first().evaluate((node) => getComputedStyle(node.parentElement!).transform);

    await page.mouse.move(box!.x + box!.width * 0.2, box!.y + box!.height * 0.3);
    await page.mouse.move(box!.x + box!.width * 0.8, box!.y + box!.height * 0.7, { steps: 12 });
    await page.waitForTimeout(600);

    const after = await icons.first().evaluate((node) => getComputedStyle(node.parentElement!).transform);
    expect(after).not.toBe(before);
  });
});

test.describe("the search", () => {
  test("is a real form that works without any scripting", async ({ page }) => {
    await page.goto(HOME);
    const form = page.getByRole("search", { name: "Search jobs" });

    await expect(form).toHaveAttribute("method", "get");
    await expect(form).toHaveAttribute("action", "/jobs/search");
    // Three fields, and three only.
    await expect(form.getByLabel("Role or keyword")).toBeVisible();
    await expect(form.getByLabel("Where")).toBeVisible();
    await expect(form.getByLabel("Job type")).toBeVisible();
  });

  test("opens with whatever the address already carried", async ({ page }) => {
    await page.goto(`${HOME}?role=electrician`);
    await expect(page.getByRole("search", { name: "Search jobs" }).getByLabel("Role or keyword")).toHaveValue(
      "electrician",
    );
  });
});

test.describe("apply in three taps", () => {
  test("pins the phone and shows the real screens, never a drawing of one", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the pin is a desktop scroll scene; the steps are read as text on a phone");
    await page.goto(HOME);

    const section = page.locator("#jobs-apply").locator("xpath=ancestor::section[1]");
    await section.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);

    const first = await section.boundingBox();
    await page.mouse.wheel(0, 800);
    await page.waitForTimeout(400);
    const second = await section.boundingBox();

    // Pinned: the block does not travel up the screen while the story steps.
    expect(Math.abs((second?.y ?? 0) - (first?.y ?? 0))).toBeLessThan(40);

    // The screens inside the phone are our own interface, drawn in code.
    await expect(section.getByText("Barista, morning shift")).toBeVisible();
  });
});

test.describe("post a job in 60 seconds", () => {
  test("fills the stopwatch as the section passes, and the claim is checkable", async ({ page }) => {
    await page.goto(HOME);
    const section = page.locator("#jobs-post-speed").locator("xpath=ancestor::section[1]");
    const ring = section.locator("[data-hs-track]");

    /** How much of the ring is still EMPTY, in pixels. Smaller means fuller. */
    const gapLeft = () =>
      ring.evaluate((node) => Number(getComputedStyle(node).strokeDashoffset.replace("px", "")));

    // Park the section just below the fold, so the ring has not begun to fill.
    await section.evaluate((node) => {
      const top = node.getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0, Math.max(0, top - window.innerHeight * 0.95));
    });
    await page.waitForTimeout(700);
    const start = await gapLeft();

    // Now scroll to the far end of the section's own range — the point where
    // its bottom is 40 % up the screen, which is where the fill finishes. The
    // ring follows the scrollbar rather than playing a little film of its own,
    // so this is what fills it, at any window size.
    await section.evaluate((node) => {
      const bottom = node.getBoundingClientRect().bottom + window.scrollY;
      window.scrollTo(0, bottom - window.innerHeight * 0.4);
    });
    await page.waitForTimeout(1_500);
    const later = await gapLeft();

    // A smaller gap left in the ring means more of it is filled.
    expect(start).toBeGreaterThan(0);
    expect(later).toBeLessThan(start);

    // The claim is checkable: the five questions the posting flow asks are on
    // the page, in the order it asks them.
    await expect(section.getByRole("listitem")).toHaveCount(5);
  });
});

test.describe("every kind of work", () => {
  test("shows eight tiles with nothing ranked above anything, and remote as a plain link", async ({
    page,
  }) => {
    await page.goto(HOME);
    const section = page.locator("#categories-jobs").locator("xpath=ancestor::section[1]");

    const tiles = section.getByRole("listitem");
    await expect(tiles).toHaveCount(8);

    // No tile is bigger or otherwise marked out: they all share one size, so a
    // trade and a software role read as equals.
    const sizes = await tiles.evaluateAll((nodes) =>
      nodes.map((node) => Math.round(node.getBoundingClientRect().width)),
    );
    expect(new Set(sizes).size).toBe(1);

    // Remote has no photograph, so it is offered as a plain link instead of an
    // empty box.
    await expect(section.getByRole("link", { name: "Remote roles" })).toHaveAttribute(
      "href",
      "/jobs/categories/remote",
    );
  });
});

test.describe("never pay to get a job", () => {
  test("is in the page the server sent, and never moves", async ({ page }) => {
    await page.goto(HOME);
    const band = page.locator("#safety-jobs").locator("xpath=ancestor::section[1]");

    await band.scrollIntoViewIfNeeded();
    const first = await band.boundingBox();
    const opacity = await band.evaluate((node) => getComputedStyle(node).opacity);
    await page.waitForTimeout(800);
    const second = await band.boundingBox();

    expect(opacity).toBe("1");
    expect(Math.abs((second?.y ?? 0) - (first?.y ?? 0))).toBeLessThan(2);

    // The scam scripts are named. A general warning is forgettable; the exact
    // sentence somebody is about to be sent is not.
    await expect(band.getByText("Pay the registration fee to confirm your interview slot.")).toBeVisible();
  });

  // Scripting off, so nothing in this page can have been added afterwards:
  // whatever is here came down the wire from the server. Set this way rather
  // than by opening a browser window by hand, so the phone run stays a phone.
  test.describe("scripting off", () => {
    test.use({ javaScriptEnabled: false });

    test("arrives in the page the server sends, with no scripting at all", async ({ page }) => {
      await page.goto(HOME);
      const html = await page.content();

      expect(html).toContain("Never pay to get a job.");
      expect(html).toContain("Pay the registration fee to confirm your interview slot.");
      expect(html).toContain("Report a job that asks for money");
      // And the headline, which the reading gate in scripts/audit.mjs also checks.
      expect(html).toContain("Every kind of work, on one street.");
    });
  });
});

test.describe("hired here", () => {
  test("never shows a count it has not earned", async ({ page }) => {
    await page.goto(HOME);
    const section = page.locator("#jobs-hired").locator("xpath=ancestor::section[1]");
    const words = await section.innerText();

    // No number anywhere in this section: no count, no badge.
    expect(words).not.toMatch(/\d/);
    await expect(section.getByText("Hired here", { exact: true })).toBeVisible();
  });
});

test.describe("reduced motion", () => {
  // Asked for the same way Stay and Buy ask for it. Opening a browser window
  // by hand instead would throw away this run's screen size, so the phone run
  // would quietly become a desktop one and then look for the phone artwork.
  test.use({ reducedMotion: "reduce" });

  test("is a calmer page, not a broken one", async ({ page, isMobile }) => {
    await page.goto(HOME);

    // Every section is still there. The wait matters: the page arrives in
    // pieces, and for a moment both the piece and its replacement are in the
    // document, so counting before it has settled counts everything twice.
    await expect(page.locator("h2#jobs-employers")).toHaveCount(1);
    const ids = await page.locator("h1[id], h2[id]").evaluateAll((nodes) => nodes.map((n) => n.id));
    expect(ids).toEqual([...SECTIONS]);

    // The hero is the mid still of the same shot, and nothing is running.
    const still = isMobile ? "jobs-hero-mid-9x16" : "jobs-hero-mid-16x9";
    await expect(page.locator(`img[src*="${still}"]`).first()).toBeVisible();
    expect(await page.locator("section:has(h1) canvas").count()).toBe(0);
  });
});

test.describe("the whole page", () => {
  test("has no accessibility violations, and none appear as it is scrolled", async ({ page }) => {
    await page.goto(HOME);
    await scrollThrough(page);

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });

  test("fetches nothing from a domain that is not ours", async ({ page }) => {
    const strangers: string[] = [];
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (url.hostname !== "127.0.0.1" && url.hostname !== "localhost") strangers.push(request.url());
    });

    await page.goto(HOME);
    await scrollThrough(page, 8);

    expect(strangers).toEqual([]);
  });
});
