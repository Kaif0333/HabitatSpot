import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * The Trust & Safety Centre, driven in a real browser.
 *
 * Plain English: everything on these four pages has to work for somebody who is
 * not signed in — that is the whole point of them — so every test here runs
 * with no account at all. What is proved:
 *
 *  · the centre explains each badge and says what nobody checked, and states
 *    plainly that money never passes between two users;
 *  · the report form works signed out, reasons are picked from radio buttons
 *    and never typed, and a reference appears at once with the page to follow
 *    it on;
 *  · the grievance page names a real officer, a role, an address line and the
 *    real clocks, and is readable with no account;
 *  · an unknown reference gives nothing away — the same screen and the same
 *    ordinary status code as a mistyped one;
 *  · none of the four pages has a single accessibility violation.
 */

/**
 * A visitor's address, made up fresh for this run.
 *
 * Reporting is limited to ten a day per visitor, counted from the address the
 * platform in front of the site reports. A run that filed its reports as
 * "whoever this machine is" would spend the real daily allowance and then start
 * failing — not because anything is broken, but because the limit did its job.
 * Giving the run its own address is the same idea as giving it its own empty
 * browser. It only works on a machine with nothing in front of it: the hosting
 * platform overwrites this header, so nobody can do it to the live site.
 */
const OWN_ADDRESS = `10.${Math.floor(Math.random() * 254)}.${Math.floor(Math.random() * 254)}.${
  Math.floor(Math.random() * 254) + 1
}`;

/** Somebody who has never signed in, on every test in this file. */
test.use({
  storageState: { cookies: [], origins: [] },
  extraHTTPHeaders: { "x-forwarded-for": OWN_ADDRESS },
});

test.describe("the Trust & Safety Centre", () => {
  test("explains every badge and says what we did not check", async ({ page }) => {
    await page.goto("/trust");

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    // Each badge is named, and each one carries the honest half.
    for (const badge of ["Direct Owner", "Registered agent", "Operator", "Hired here", "Premium"]) {
      await expect(page.getByText(badge, { exact: false }).first()).toBeVisible();
    }
    const notChecked = page.getByText("What we did not check:");
    await expect(notChecked.first()).toBeVisible();
    expect(await notChecked.count()).toBeGreaterThanOrEqual(5);
  });

  test("states that we never handle money between users", async ({ page }) => {
    await page.goto("/trust");
    await expect(
      page.getByRole("heading", { name: "We never handle money between users" }),
    ).toBeVisible();
    await expect(page.getByText("no escrow", { exact: false }).first()).toBeVisible();
  });

  test("prints the real clocks rather than 'as soon as possible'", async ({ page }) => {
    await page.goto("/trust");
    await expect(page.getByText("15 days").first()).toBeVisible();
    await expect(page.getByText("72 hours").first()).toBeVisible();
    await expect(page.getByText("3 hours").first()).toBeVisible();
  });
});

test.describe("reporting something", () => {
  // These flows write a real ticket, so they need a database with write access
  // and the bot-check secret. The local gate line sets E2E_DATABASE_WRITES when
  // both are present in .env.local; the pipeline deliberately holds neither, so
  // there the group is skipped rather than failed.
  test.skip(!process.env.E2E_DATABASE_WRITES, "needs a database with write access and the bot-check secret (set by the local gate line)");
  test("works signed out, and picks the reason rather than typing it", async ({ page }) => {
    await page.goto("/trust/report");

    // Step one: what are you reporting.
    await page.getByRole("radio", { name: /job advert/i }).check();
    await page.getByRole("button", { name: "Carry on" }).click();

    await expect(page).toHaveURL(/subject=job/);

    // Step two: the reasons are radio buttons, and one of them is the under-18
    // reason the specification names. The form streams in under its own
    // boundary, so the first assertion is the one that waits.
    await expect(page.getByRole("radio", { name: /under 18/i })).toBeVisible();
    expect(await page.getByRole("radio").count()).toBeGreaterThan(5);

    // There is no box anybody can type a reason into.
    await expect(page.getByRole("textbox", { name: /reason/i })).toHaveCount(0);
    await expect(page.getByRole("combobox", { name: /reason/i })).toHaveCount(0);
  });

  test("issues a reference at once, on a page that follows it", async ({ page }) => {
    // A fresh stand-in identifier each run: listings arrive in a later stage,
    // and a report is taken about anything without ever saying whether it
    // exists. It has to be fresh because the rule below is real — the same
    // thing may only be reported once in thirty days.
    const target = crypto.randomUUID();
    await page.goto(`/trust/report?subject=place&target=${target}`);

    await page.getByRole("radio", { name: /asked me for money/i }).check();
    await page.getByLabel(/in your own words/i).fill("They wanted a deposit before any visit.");
    await page.getByRole("button", { name: "Send this report" }).click();

    // The reference is on the screen, and the address bar is the tracker page.
    await expect(page).toHaveURL(/\/trust\/grievance\/HS-[0-9A-F]{10}\?new=1/);
    await expect(page.getByText(/Your reference is HS-[0-9A-F]{10}/)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Where it has got to" })).toBeVisible();
    await expect(page.getByText("Received")).toBeVisible();
  });

  test("never shows the reporter's own words back on the tracker page", async ({ page }) => {
    const target = crypto.randomUUID();
    const secret = "my number is 98765 43210";
    await page.goto(`/trust/report?subject=place&target=${target}`);
    await page.getByRole("radio", { name: /already rented or sold/i }).check();
    await page.getByLabel(/in your own words/i).fill(secret);
    await page.getByRole("button", { name: "Send this report" }).click();

    await expect(page).toHaveURL(/\/trust\/grievance\/HS-/);
    await expect(page.locator("body")).not.toContainText(secret);
    await expect(page.locator("body")).not.toContainText("98765");
  });

  test("refuses a second report about the same thing, quietly", async ({ page }) => {
    const target = crypto.randomUUID();

    for (const attempt of [1, 2]) {
      await page.goto(`/trust/report?subject=place&target=${target}`);
      await page.getByRole("radio", { name: /price is not the price/i }).check();
      await page.getByRole("button", { name: "Send this report" }).click();

      if (attempt === 1) {
        await expect(page).toHaveURL(/\/trust\/grievance\/HS-/);
      } else {
        // Not "you have hit a limit" — the rule refuses quietly, in words that
        // reassure rather than scold.
        await expect(page).toHaveURL(/problem=limit/);
        await expect(page.getByText("we are looking at it", { exact: false })).toBeVisible();
      }
    }
  });
});

test.describe("the ticket tracker", () => {
  test("gives nothing away about a reference that does not exist", async ({ page }) => {
    const answer = await page.goto("/trust/grievance/HS-0000000000");
    // The same ordinary status code as any other tracker page: a 404 here would
    // itself say which references exist.
    expect(answer?.status()).toBe(200);
    await expect(page.getByText("We have nothing to show for that reference")).toBeVisible();
  });

  test("answers a mistyped reference exactly the same way", async ({ page }) => {
    const answer = await page.goto("/trust/grievance/not-a-reference");
    expect(answer?.status()).toBe(200);
    await expect(page.getByText("We have nothing to show for that reference")).toBeVisible();
  });

  test("says the same thing through the route handler, with the same status", async ({
    request,
  }) => {
    const missing = await request.get("/api/tickets/HS-0000000000", {
      headers: { accept: "application/json" },
    });
    const rubbish = await request.get("/api/tickets/not-a-reference", {
      headers: { accept: "application/json" },
    });

    expect(missing.status()).toBe(200);
    expect(rubbish.status()).toBe(200);
    expect(await missing.json()).toEqual({ found: false });
    expect(await rubbish.json()).toEqual({ found: false });
  });
});

test.describe("the grievance desk", () => {
  test("names the officer, a role and an address line, signed out", async ({ page }) => {
    await page.goto("/trust/grievance");

    await expect(page.getByText("Kaif", { exact: false }).first()).toBeVisible();
    await expect(page.getByText("Founder and Grievance Officer").first()).toBeVisible();
    await expect(page.getByText("Address for complaints")).toBeVisible();
    await expect(page.getByText("Registered address")).toBeVisible();
  });

  test("prints the real clocks and the appeal route", async ({ page }) => {
    await page.goto("/trust/grievance");
    await expect(page.getByText("15 days").first()).toBeVisible();
    await expect(page.getByText("Grievance Appellate Committee").first()).toBeVisible();
    await expect(page.getByText("30 days").first()).toBeVisible();
  });

  test("takes a complaint and issues a reference", async ({ page }) => {
    // Writes a real ticket: needs the database and the bot-check secret, which
    // only the local gate line has (E2E_DATABASE_WRITES); the pipeline skips it.
    test.skip(!process.env.E2E_DATABASE_WRITES, "needs a database with write access and the bot-check secret (set by the local gate line)");
    await page.goto("/trust/grievance");

    await page.getByRole("radio", { name: /how HabitatSpot itself behaved/i }).check();
    await page.getByLabel("Your name").fill("A Test Person");
    await page.getByLabel("Your email").fill("trust-e2e@example.com");
    await page.getByLabel("What happened?").fill("This is an automated check of the desk.");
    await page.getByRole("button", { name: "Send this complaint" }).click();

    await expect(page).toHaveURL(/\/trust\/grievance\/HS-[0-9A-F]{10}\?new=1/);
    await expect(page.getByText(/Your reference is HS-[0-9A-F]{10}/)).toBeVisible();
  });
});

test.describe("accessibility", () => {
  for (const path of ["/trust", "/trust/report", "/trust/report?subject=place", "/trust/grievance"]) {
    test(`${path} has no accessibility violations`, async ({ page }) => {
      await page.goto(path);
      // The information pages stream under the shared loading screen, so wait
      // for the real heading before looking at anything.
      await page.getByRole("heading", { level: 1 }).waitFor();
      const result = await new AxeBuilder({ page }).analyze();
      expect(result.violations).toEqual([]);
    });
  }
});
