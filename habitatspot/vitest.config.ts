import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

/**
 * Unit tests.
 *
 * Plain English: these are the fast tests. They run plain functions with no
 * browser at all — the message redactor, the rate limiter, the money formatter
 * and the area converter (build plan, Part 7.3). Anything that needs a real
 * page belongs in `tests/e2e/`, which Playwright runs instead.
 *
 * Run them with `npm run test:unit`.
 */
export default defineConfig({
  resolve: {
    alias: {
      // Same shortcut the app uses: `@/lib/money` means `src/lib/money`.
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    // No browser needed, so no browser is started.
    environment: "node",
    include: ["tests/**/*.{test,spec}.{ts,tsx}"],
    // Browser flows live next door and are Playwright's job.
    exclude: ["tests/e2e/**", "node_modules/**", ".next/**"],
    globals: false,
    // A hung test should fail, not stall the pipeline.
    testTimeout: 10_000,
    reporters: ["default"],
    coverage: {
      provider: "v8",
      reportsDirectory: "reports/coverage",
      reporter: ["text-summary", "lcov"],
      // Only the pure functions we deliberately cover are measured, so the
      // number means something instead of drowning in untested page code.
      include: ["src/lib/**", "src/server/**"],
    },
  },
});
