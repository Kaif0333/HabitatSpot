import { defineConfig, devices } from "@playwright/test";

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

// Where the tests point. Set PLAYWRIGHT_BASE_URL to test a preview deployment
// instead of the copy running on this machine.
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000";
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./tests/e2e",
  // Anything left in `.only` would quietly skip the rest of the suite.
  forbidOnly: isCI,
  fullyParallel: true,
  retries: isCI ? 1 : 0,
  workers: isCI ? 2 : undefined,
  timeout: 30_000,
  expect: { timeout: 5_000 },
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
  projects: [
    {
      name: "desktop-chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    {
      name: "mobile-chromium",
      use: { ...devices["Pixel 7"] },
    },
    {
      name: "desktop-webkit",
      use: { ...devices["Desktop Safari"], viewport: { width: 1440, height: 900 } },
    },
  ],
  // Start the site if nothing is already running on that port.
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: "npm run build && npm run start",
        url: baseURL,
        reuseExistingServer: !isCI,
        timeout: 180_000,
      },
});
