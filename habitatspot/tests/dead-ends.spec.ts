import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { MODES } from "@/lib/mode";

/**
 * Every dead end has a screen, and the mode survives one.
 *
 * Plain English: there are four ways to end up nowhere — a page that does not
 * exist, a page that threw, the whole frame falling over, and no connection at
 * all. Each one has to show our own screen with Spot on it, never the browser's
 * grey default. That is easy to write once and easy to lose later, so this test
 * reads the files on disk and fails if any of the four goes missing or stops
 * using a Spot scene.
 *
 * It reads files and nothing else: no server, no database, no browser.
 */

const app = (path: string) => fileURLToPath(new URL(`../src/app/${path}`, import.meta.url));

/** The four dead ends, and what each one has to be. */
const DEAD_ENDS = [
  {
    what: "a page that does not exist",
    file: "not-found.tsx",
    // the shared scene component, or (for the crash screen) its flat twin
    needsScene: true,
  },
  { what: "a page that threw", file: "error.tsx", needsScene: true },
  { what: "the whole frame falling over", file: "global-error.tsx", needsScene: false },
  { what: "no connection", file: "offline/page.tsx", needsScene: false },
  { what: "a mode page that threw", file: "(mode)/[mode]/error.tsx", needsScene: true },
] as const;

describe("the four dead ends", () => {
  for (const end of DEAD_ENDS) {
    it(`${end.what} has its own screen (src/app/${end.file})`, () => {
      expect(existsSync(app(end.file)), `src/app/${end.file} is missing`).toBe(true);
    });
  }

  it("each one draws Spot rather than leaving the browser to it", () => {
    // The four page files, plus the small client part the offline page uses.
    const drawsSpot = [
      "not-found.tsx",
      "error.tsx",
      "global-error.tsx",
      "offline/OfflineScene.tsx",
      "(mode)/[mode]/error.tsx",
    ];
    for (const file of drawsSpot) {
      const source = readFileSync(app(file), "utf8");
      expect(
        /visuals\/spot/.test(source),
        `src/app/${file} does not use one of the eight Spot scenes`,
      ).toBe(true);
    }
  });

  it("each one offers exactly one primary action", () => {
    // A dead end with no way out is the thing this whole ticket exists to stop.
    const withActions: Record<string, RegExp> = {
      "not-found.tsx": /action=\{\{/,
      "error.tsx": /action=\{\{/,
      "offline/OfflineScene.tsx": /action=\{\{/,
      "(mode)/[mode]/error.tsx": /action=\{\{/,
      // the crash screen is hand-built, because it cannot rely on anything
      "global-error.tsx": /onClick=\{\(\) => retry\(\)\}/,
    };
    for (const [file, pattern] of Object.entries(withActions)) {
      const source = readFileSync(app(file), "utf8");
      const hits = source.match(new RegExp(pattern, "g")) ?? [];
      expect(hits.length, `src/app/${file} should offer one action, found ${hits.length}`).toBe(1);
    }
  });
});

describe("a broken mode page keeps the mode usable", () => {
  const errorFile = "(mode)/[mode]/error.tsx";

  it("sits below the mode layout, so the frame and its toggle survive", () => {
    // The framework's own rule: an error screen replaces the page it guards and
    // never the layout above it in the same folder. So the mode's frame — and
    // the docked toggle that ticket HS-017 puts in it — is still on screen.
    expect(existsSync(app("(mode)/layout.tsx"))).toBe(true);
    expect(existsSync(app("(mode)/[mode]/layout.tsx"))).toBe(true);
    expect(existsSync(app(errorFile))).toBe(true);
  });

  it("does not draw a second page frame over the one that survived", () => {
    const source = readFileSync(app(errorFile), "utf8");
    expect(source).not.toContain("<main");
  });

  it("offers every mode itself, so the way out never depends on the toggle", () => {
    const source = readFileSync(app(errorFile), "utf8");
    // It walks the one list of modes rather than naming three by hand, so a
    // fourth mode would appear here without anybody remembering to add it.
    expect(source).toContain("MODES.map");
    expect(source).toContain('aria-label="Switch mode"');
    expect(MODES.length).toBeGreaterThan(1);
  });
});
