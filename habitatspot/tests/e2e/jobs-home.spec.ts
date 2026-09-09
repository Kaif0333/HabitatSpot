import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * `/jobs` — the Jobs home page.
 *
 * Plain English: every test below is one of the promises the ticket for this
 * page was written against, checked in a real browser rather than argued
 * about. Where a promise is about something NOT happening — the backdrop not
 * starting while the film is still loading, the safety band not moving, the
 * icons not leaning on a touch screen — the test proves the absence, because
 * those are the promises that quietly rot.
 *
 * Where a promise is about where things sit — the phone's hero picture
 * filling its card, the objects never meeting a word, the drawing never being
 * cut by a card's edge — the test measures the real boxes on the screen. A
 * class name can say anything; a bounding box cannot.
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

/** The boxes of every element a locator finds, as plain numbers. */
async function boxesOf(locator: Locator) {
  return locator.evaluateAll((nodes) =>
    nodes.map((node) => {
      const box = node.getBoundingClientRect();
      return { left: box.left, top: box.top, right: box.right, bottom: box.bottom };
    }),
  );
}

type Box = { left: number; top: number; right: number; bottom: number };

/** True when two boxes share any area at all. */
function touches(a: Box, b: Box) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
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
      const still = page.locator('img[src*="jobs-hero-first-9x16"]');
      await expect(still).toBeVisible();

      // The still is a 4:5 picture at the full width of the card's inside,
      // set square under the words: the same air on both sides of it, and
      // no dead column beside it. The box is measured, not the picture — the
      // picture inside it is being slowly pushed in.
      const hero = page.locator("section").filter({ has: page.locator("h1") }).first();
      const frame = still.locator("xpath=ancestor::div[1]");
      const [card, box] = await Promise.all([hero.boundingBox(), frame.boundingBox()]);
      expect(card).not.toBeNull();
      expect(box).not.toBeNull();
      const airStart = box!.x - card!.x;
      const airEnd = card!.x + card!.width - (box!.x + box!.width);
      expect(Math.abs(airStart - airEnd)).toBeLessThan(2);
      expect(box!.width).toBeGreaterThan(card!.width * 0.8);
      expect(Math.abs(box!.width / box!.height - 0.8)).toBeLessThan(0.02);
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

    // The moving backdrop, if the film gets going, brings a sheet of frost
    // with it. The objects are checked once it is up, because that is the
    // state in which they were once being painted underneath it.
    await hero
      .locator("canvas")
      .first()
      .waitFor({ state: "attached", timeout: 15_000 })
      .catch(() => undefined);

    // Each object is drawn at its full size — between 48 and 64 px across —
    // at full strength, and nothing in the backdrop is painted over it: in
    // the pile of things drawn at its centre, the object comes before the
    // bands, the moving backdrop and every sheet of frost. (The words are
    // above it on purpose, and are not part of the question.) The layer is
    // invisible to the pointer by design, so it is let through for the
    // length of the question and then closed again.
    const drawn = await icons.evaluateAll((nodes) => {
      const layer = nodes[0]?.closest<HTMLElement>("[data-hs-icons-layer]");
      const stage = layer?.parentElement;
      if (!layer || !stage) return [];
      const veils = new Set<Element>();
      for (const child of Array.from(stage.children)) {
        if (child === layer || child.getAttribute("aria-hidden") !== "true") continue;
        veils.add(child);
        for (const inner of Array.from(child.querySelectorAll("*"))) veils.add(inner);
      }
      const was = layer.style.pointerEvents;
      layer.style.pointerEvents = "auto";
      const answer = nodes.map((node) => {
        const rect = node.getBoundingClientRect();
        const pile = document.elementsFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
        const mine = pile.indexOf(node);
        const veil = pile.findIndex((el) => veils.has(el));
        const faded = [node, node.parentElement, layer].some(
          (el) => el && getComputedStyle(el).opacity !== "1",
        );
        return { width: Math.round(rect.width), onTop: mine !== -1 && (veil === -1 || mine < veil), faded };
      });
      layer.style.pointerEvents = was;
      return answer;
    });
    expect(drawn).toHaveLength(9);
    for (const object of drawn) {
      expect(object.width).toBeGreaterThanOrEqual(48);
      expect(object.width).toBeLessThanOrEqual(64);
      expect(object.faded).toBe(false);
      expect(object.onTop).toBe(true);
    }

    // They lean toward the pointer.
    const before = await icons.first().evaluate((node) => getComputedStyle(node.parentElement!).transform);
    await page.mouse.move(box!.x + box!.width * 0.2, box!.y + box!.height * 0.3);
    await page.mouse.move(box!.x + box!.width * 0.8, box!.y + box!.height * 0.7, { steps: 12 });
    await page.waitForTimeout(600);
    const after = await icons.first().evaluate((node) => getComputedStyle(node.parentElement!).transform);
    expect(after).not.toBe(before);

    // And they never touch a word, even at full lean: with the pointer in
    // each far corner of the hero, no object's box shares any area with the
    // small line, the headline, the paragraph or the link.
    const words = hero.locator("h1, p");
    const objects = hero.locator("[data-hs-lean]");
    for (const [fx, fy] of [
      [0.01, 0.01],
      [0.99, 0.99],
      [0.99, 0.01],
      [0.01, 0.99],
    ] as const) {
      await page.mouse.move(box!.x + box!.width * fx, box!.y + box!.height * fy, { steps: 6 });
      await page.waitForTimeout(800);
      const [text, leaned] = await Promise.all([boxesOf(words), boxesOf(objects)]);
      expect(text.length).toBeGreaterThan(0);
      const meeting = leaned.filter((object) => text.some((word) => touches(object, word)));
      expect(meeting).toEqual([]);
      // Nor does an object cross the card's own edge.
      for (const object of leaned) {
        expect(object.top).toBeGreaterThanOrEqual(box!.y - 0.5);
        expect(object.bottom).toBeLessThanOrEqual(box!.y + box!.height + 0.5);
      }
    }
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
  test("writes the three steps out, and the phone beside them keeps its own time", async ({
    page,
    isMobile,
  }) => {
    await page.goto(HOME);

    const section = page.locator("#jobs-apply").locator("xpath=ancestor::section[1]");
    await section.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);

    // The three steps are ordinary text, in order, whether or not the phone
    // is ever watched.
    const steps = section.getByRole("listitem");
    await expect(steps).toHaveCount(3);
    await expect(steps.nth(0)).toContainText("Open the job.");
    await expect(steps.nth(1)).toContainText("Send your profile.");
    await expect(steps.nth(2)).toContainText("Answer in chat.");

    // The phone moves its story on by itself. Nothing is scrolled between the
    // two readings, and the longest it holds any one screen is under three
    // seconds, so what is written on its screen has changed by the second.
    const before = await section.innerText();
    await page.waitForTimeout(3_200);
    const after = await section.innerText();
    expect(after).not.toBe(before);

    // Nothing is pinned: scroll the page and the whole block travels with it,
    // by about as far as the page was scrolled.
    const first = await section.boundingBox();
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(400);
    const second = await section.boundingBox();
    expect((first?.y ?? 0) - (second?.y ?? 0)).toBeGreaterThan(200);

    // The screens inside the phone are our own interface, drawn in code. The
    // step labels under the phone are its real controls: pick the first and
    // the job card is on the screen, with its real Apply button.
    await section.getByRole("tab", { name: "Step 1: Apply" }).click();
    await expect(section.getByText("Barista, morning shift").first()).toBeVisible();
    await expect(section.getByRole("button", { name: "Apply", exact: true }).first()).toBeVisible();

    // On a desktop the whole section — the steps and the phone side by side —
    // fits inside one screen, so there is no empty page under it.
    if (!isMobile) {
      const box = await section.boundingBox();
      const viewport = page.viewportSize();
      expect(box).not.toBeNull();
      expect(viewport).not.toBeNull();
      expect(box!.height).toBeLessThanOrEqual(viewport!.height);
    }
  });
});

test.describe("post a job in 60 seconds", () => {
  test("fills the stopwatch as the section passes, and the claim is checkable", async ({
    page,
    isMobile,
  }) => {
    await page.goto(HOME);
    const section = page.locator("#jobs-post-speed").locator("xpath=ancestor::section[1]");
    const ring = section.locator("[data-hs-track]");

    // The overline is the first thing the section shows: nothing — not the
    // watch — sits above it, at any width. And the watch is held to a size:
    // the one phone size every section illustration on this site takes on a
    // phone, and no more than 320 px anywhere else. Measured before any
    // scrolling, so the boxes are the page's own layout.
    const overline = section.getByText("Posting", { exact: true });
    const watch = section.getByRole("img", { name: /^Stopwatch/ });
    // Laid out and on the page before it is measured — a slow machine can
    // answer the address before the section has a size.
    await expect(overline).toBeVisible();
    await expect(watch).toBeVisible();
    const [head, dial] = await Promise.all([overline.boundingBox(), watch.boundingBox()]);
    expect(head).not.toBeNull();
    expect(dial).not.toBeNull();
    expect(dial!.y).toBeGreaterThanOrEqual(head!.y - 1);
    expect(Math.round(dial!.width)).toBeLessThanOrEqual(isMobile ? 160 : 320);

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

    // Now bring the watch onto the screen and stop there. The ring fills on its
    // own clock once it has arrived — it is never dragged by the scrollbar, so
    // a reader who stops here sees the whole sixty seconds run to the end
    // rather than a watch frozen part way round.
    await section.evaluate((node) => {
      const top = node.getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0, Math.max(0, top - window.innerHeight * 0.3));
    });

    // A smaller gap left in the ring means more of it is filled: it starts
    // filling by itself, and within a few seconds it is all but full.
    expect(start).toBeGreaterThan(0);
    await expect.poll(gapLeft, { timeout: 8_000 }).toBeLessThan(start);
    await expect.poll(gapLeft, { timeout: 8_000 }).toBeLessThan(start * 0.1);
    const later = await gapLeft();
    expect(later).toBeLessThan(start);

    // The claim is checkable: the five questions the posting flow asks are on
    // the page, in the order it asks them — one stride across a wide screen,
    // one under another on a phone.
    const questions = section.getByRole("listitem");
    await expect(questions).toHaveCount(5);
    const tops = (await boxesOf(questions)).map((box) => Math.round(box.top));
    expect(new Set(tops).size).toBe(isMobile ? 5 : 1);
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

test.describe("for employers", () => {
  test("keeps the whole drawing inside the band, with the ask beside it", async ({ page }) => {
    await page.goto(HOME);
    const section = page.locator("#jobs-employers").locator("xpath=ancestor::section[1]");
    const briefcase = section.locator('img[src*="briefcase"]');

    // The drawing rises into place once it is on the screen; bring it on and
    // let it settle before measuring anything.
    await briefcase.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1_500);

    // The briefcase on one side and the "Live" pill on the other are the
    // drawing's outer marks. Both sit inside the band with room to spare —
    // the briefcase used to run off the card's edge on a phone.
    const band = await section.boundingBox();
    expect(band).not.toBeNull();
    for (const mark of [briefcase, section.getByText("Live", { exact: true })]) {
      const box = await mark.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(band!.x + 16);
      expect(box!.x + box!.width).toBeLessThanOrEqual(band!.x + band!.width - 16);
    }

    // The ask is a real link to the posting flow, and the second door is the
    // prices page.
    // Both are anchors dressed as buttons, so they announce as buttons; they
    // are found by where they go.
    await expect(section.locator('a[href="/jobs/post"]')).toHaveText("Post a job");
    await expect(section.locator('a[href="/pricing"]')).toHaveText("See what Premium adds");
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

    // The page is judged at rest. The phone in "Apply in three taps" plays its
    // story once on its own clock, and a frame caught between two of its
    // screens is a colour nobody ever reads — so wait for the story to reach
    // its last screen, and then for every finite movement on the page to end.
    await expect(page.getByText("Hi Aarav, can you start Monday at 7?")).toBeVisible({ timeout: 15_000 });
    await page.waitForFunction(
      () =>
        document.getAnimations().every((animation) => {
          if (animation.playState !== "running") return true;
          return animation.effect?.getComputedTiming().iterations === Infinity;
        }),
      undefined,
      { timeout: 10_000 },
    );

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
