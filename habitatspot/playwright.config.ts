import { existsSync } from "node:fs";

import { defineConfig, devices, webkit, type Project } from "@playwright/test";

/**
 * Browser flows.
 *
 * Plain English: these tests drive a real browser through real pages — sign
 * up, post a listing, send a masked message, switch mode. They live in
 * `tests/e2e/` and are the only browser tests we write; unit tests for
 * presentation components are deliberately not written (build plan, Part 7.3).
 *
 * Run them with `npm run test:e2e`.
 */

// Where the tests point. Set PLAYWRIGHT_BASE_URL to test a preview deployment,
// or the copy the gate line starts for itself, instead of the one below.
//
// Port 3101 rather than 3000 on purpose: 3000 is where somebody's `npm run dev`
// is almost always sitting, and a test run that quietly measured a development
// build would be worse than no test run at all.
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3101";
const isCI = Boolean(process.env.CI);

/**
 * Whether Safari's engine is actually on this machine.
 *
 * Every browser this runner drives is a separate download, and a machine that
 * has never been asked for Safari's does not have it. Rather than fail the
 * whole run with "browser not installed" — which reads like a broken test
 * suite and is nothing of the kind — the Safari run is simply left out, and
 * says so once, plainly. Install it with `npx playwright install webkit` and
 * it comes back on its own.
 */
function safariEngineInstalled(): boolean {
  try {
    return existsSync(webkit.executablePath());
  } catch {
    return false;
  }
}

const projects: Project[] = [
  {
    name: "desktop-chromium",
    use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
  },
  {
    name: "mobile-chromium",
    use: { ...devices["Pixel 7"] },
  },
  {
    // The speed measurement (a throttled phone profile) runs on its own, after
    // every other browser test has finished, so nothing else on this machine
    // is competing for the processor while a page is being timed. Only the
    // speed tests run here; every other test skips this project.
    name: "speed-phone",
    dependencies: ["desktop-chromium", "mobile-chromium"],
    testMatch: /s1\.spec\.ts/,
    grep: /speed on a phone/,
    use: { ...devices["Pixel 7"] },
  },
];

if (safariEngineInstalled()) {
  projects.push({
    name: "desktop-webkit",
    use: { ...devices["Desktop Safari"], viewport: { width: 1440, height: 900 } },
  });
} else if (!process.env.PLAYWRIGHT_QUIET) {
  console.log(
    "playwright: Safari's engine is not on this machine, so the desktop-webkit run is left out.\n" +
      "           Add it with: npx playwright install webkit",
  );
}

export default defineConfig({
  testDir: "./tests/e2e",
  // Anything left in `.only` would quietly skip the rest of the suite.
  forbidOnly: isCI,
  fullyParallel: true,
  retries: isCI ? 1 : 0,
  // Two workers everywhere: the browser tests share one copy of the site,
  // and more workers than that only make the slowest page time out.
  workers: 2,
  // The suite now reads every S1 page with an accessibility checker in two
  // screens, so several browsers are working hard on one machine at once. These
  // are how long a true statement is given to become true, not how strict any
  // test is: no assertion is loosened by them, and a real fault still fails.
  timeout: 60_000,
  expect: { timeout: 10_000 },
  outputDir: "reports/e2e/artifacts",
  reporter: isCI
    ? [["github"], ["html", { outputFolder: "reports/e2e/html", open: "never" }]]
    : [["list"], ["html", { outputFolder: "reports/e2e/html", open: "never" }]],
  use: {
    baseURL,
    // Keep the evidence only for a failure, so `reports/` stays small.
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "off",
    // British English, and the pilot country, so dates and money read the way
    // a visitor here would see them.
    locale: "en-GB",
    timezoneId: "Asia/Kolkata",
  },
  projects,
  // Start the site if nothing is already running on that port.
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: "npm run build && npx next start -p 3101",
        url: baseURL,
        reuseExistingServer: !isCI,
        timeout: 180_000,
      },
});
