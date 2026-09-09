import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * The three plain information pages, driven in a real browser.
 *
 * Plain English: /how-it-works, /about and /contact are the pages somebody
 * reads when they are deciding whether to trust this site at all, so every test
 * here runs with no account — that is how most people will meet them. What is
 * proved:
 *
 *  · How it works has one tab per mode, the tabs are real links that survive a
 *    reload, and each one shows that mode's three steps;
 *  · "what we never do" is written as a promise ("We never …"), not as a
 *    disclaimer, and it is in the page the server sends;
 *  · About carries the brand sentence and the advertising-medium sentence word
 *    for word, names the founder and the city, and prints the company details
 *    without inventing one of them;
 *  · Contact works signed out, its reasons are picked rather than typed, and it
 *    posts to the one ticket desk rather than to a mailbox;
 *  · none of the three pages has a single accessibility violation.
 *
 * The two fixed sentences are asserted here as literals on purpose. They are
 * imported from one file in the site's own code, so the point of repeating them
 * in a test is to catch the day somebody edits that file without meaning to.
 */

/** Somebody who has never signed in, on every test in this file. */
test.use({ storageState: { cookies: [], origins: [] } });

const BRAND_SENTENCE =
  "HabitatSpot is a zero-brokerage marketplace where owners, sellers and employers deal directly with seekers — no brokers, no consultancy fees, with on-site chat and contact masking.";

const ADVERTISING_MEDIUM_SENTENCE =
  "HabitatSpot is an advertising medium. We are not a broker, agent, promoter or employer, we never take a commission, and money never moves between users through this site.";

test.describe("how it works", () => {
  test("opens with a plain answer and one tab per mode", async ({ page }) => {
    await page.goto("/how-it-works");

    await expect(page.getByRole("heading", { level: 1 })).toContainText("Three steps");

    const tabs = page.getByRole("navigation", { name: "Choose a mode for these steps" });
    for (const label of ["Stay & Rentals", "Buy & Sell Property", "Jobs"]) {
      await expect(tabs.getByRole("link", { name: label })).toBeVisible();
    }
    // Stay is the one you land on, and it says so to a screen reader.
    await expect(tabs.getByRole("link", { name: "Stay & Rentals" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  test("each tab is a real address showing that mode's three steps", async ({ page }) => {
    await page.goto("/how-it-works");

    await page.getByRole("navigation", { name: "Choose a mode for these steps" }).getByRole("link", { name: "Jobs" }).click();
    await expect(page).toHaveURL(/mode=jobs/);
    await expect(page.getByText("Employer and candidate, direct.")).toBeVisible();

    // The address alone is enough: reloading keeps the same tab, so the link
    // can be sent to somebody.
    await page.reload();
    await expect(page.getByText("Employer and candidate, direct.")).toBeVisible();

    await page.goto("/how-it-works?mode=buy");
    await expect(page.getByText("Walk it before you decide.")).toBeVisible();
  });

  test("states what we never do as a promise, not a disclaimer", async ({ page }) => {
    await page.goto("/how-it-works");

    for (const promise of [
      "We never take a cut",
      "We never hold your money",
      "We never give your number away",
      "We never charge a candidate",
    ]) {
      await expect(page.getByText(promise, { exact: true })).toBeVisible();
    }
  });

  test("has no accessibility violations", async ({ page }) => {
    await page.goto("/how-it-works");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe("about", () => {
  test("carries both fixed sentences word for word", async ({ page }) => {
    await page.goto("/about");

    // Both sentences are asserted inside the page body: the brand sentence
    // appears twice there on purpose (the lead, and the quotable paragraph for
    // press), and the advertising-medium sentence is also in the footer of
    // every page, which is not what this test is about.
    const body = page.locator("#main");
    await expect(body.getByText(BRAND_SENTENCE).first()).toBeVisible();
    await expect(body.getByText(ADVERTISING_MEDIUM_SENTENCE)).toBeVisible();
  });

  test("names the founder and the city, and invents nothing", async ({ page }) => {
    await page.goto("/about");

    await expect(page.getByRole("heading", { name: "Who is behind it" })).toBeVisible();
    await expect(page.getByText("Kaif", { exact: false }).first()).toBeVisible();
    await expect(page.getByText("Hyderabad", { exact: false }).first()).toBeVisible();

    // Nothing on this page pretends a fact we do not have. The registered name
    // is genuinely not issued yet, so the page says so rather than showing a
    // dash or a made-up company.
    await expect(page.getByText("Registered name of the business")).toBeVisible();
    await expect(page.getByText("Not registered yet.", { exact: false })).toBeVisible();
    await expect(page.getByText("to be confirmed", { exact: false })).toHaveCount(0);
  });

  test("offers the real logo files for press", async ({ page }) => {
    await page.goto("/about");

    const wordmark = page.getByRole("link", { name: "Wordmark, scalable (SVG)" });
    await expect(wordmark).toHaveAttribute("href", "/logo.svg");

    const response = await page.request.get("/logo.svg");
    expect(response.status()).toBe(200);
  });

  test("has no accessibility violations", async ({ page }) => {
    await page.goto("/about");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe("contact", () => {
  // These flows write a real ticket, so they need a database with write access
  // and the bot-check secret. The local gate line sets E2E_DATABASE_WRITES when
  // both are present in .env.local; the pipeline deliberately holds neither, so
  // there the group is skipped rather than failed.
  test.skip(!process.env.E2E_DATABASE_WRITES, "needs a database with write access and the bot-check secret (set by the local gate line)");
  test("works signed out, and picks the reason rather than typing it", async ({ page }) => {
    await page.goto("/contact");

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    // Six fixed reasons, all of them radio buttons.
    const reasons = page.getByRole("radio");
    expect(await reasons.count()).toBe(6);
    await expect(page.getByRole("radio", { name: /Press, or writing about us/ })).toBeVisible();

    // Nowhere to type a reason of your own.
    await expect(page.locator('input[name="subject"][type="text"]')).toHaveCount(0);
  });

  test("posts to the one ticket desk rather than to a mailbox", async ({ page }) => {
    await page.goto("/contact");

    const form = page.locator('form[action="/api/tickets/contact"]');
    await expect(form).toHaveCount(1);
    await expect(form).toHaveAttribute("method", /post/i);

    // The three things a ticket needs, and nothing optional pretending to be
    // required.
    for (const field of ["name", "email", "body"]) {
      await expect(form.locator(`[name="${field}"]`)).toHaveAttribute("required", "");
    }
  });

  test("sends a safety problem and a complaint somewhere faster", async ({ page }) => {
    await page.goto("/contact");

    await expect(page.getByRole("link", { name: "Use the report form" })).toHaveAttribute(
      "href",
      "/trust/report",
    );
    await expect(
      page.getByRole("link", { name: "Write to the grievance officer" }),
    ).toHaveAttribute("href", "/trust/grievance");
  });

  test("has no accessibility violations", async ({ page }) => {
    await page.goto("/contact");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });
});

/**
 * The one thing this file cannot prove yet.
 *
 * The contact form posts to `/api/tickets/contact`. That route handler, and the
 * two server pieces behind it, are not in this ticket's files — they are listed
 * in the handover so that the ticket that owns `src/server/dal/tickets.ts`,
 * `src/server/tickets/intake.ts` and `src/app/api/tickets/**` can add them. The
 * test below is the one to switch on the day they land: it is written out here
 * rather than left as a note, so nobody has to work out afterwards what "it
 * creates a real ticket" was supposed to mean.
 */
test.skip("a contact message creates a real ticket with a number", async ({ page }) => {
  await page.goto("/contact");

  await page.getByRole("radio", { name: /A question about using HabitatSpot/ }).check();
  await page.getByLabel("Your name").fill("Test Reader");
  await page.getByLabel("Your email").fill("reader@example.com");
  await page
    .getByLabel("In your own words")
    .fill("I cannot see the availability dates on a listing I saved.");
  await page.getByRole("button", { name: "Send this message" }).click();

  // The tracker, with the reference in the address and nothing about who sent it.
  await expect(page).toHaveURL(/\/trust\/grievance\/[A-Za-z0-9-]+/);
  await expect(page.getByText(/HS-/).first()).toBeVisible();
});
