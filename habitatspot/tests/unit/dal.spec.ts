import { readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { beforeAll, describe, expect, it, vi } from "vitest";

import { UnauthenticatedError } from "@/server/auth/errors";

/**
 * The data layer's one promise, proved.
 *
 * Plain English: every function in `src/server/dal/` must start by working out
 * who is asking. This test signs nobody in, then calls **every exported
 * function in every file in that folder** and insists each one refuses.
 *
 * It reads the folder itself rather than working from a list, so a file added
 * next month is covered the moment it is saved — nobody has to remember to add
 * it here. That is the point: a check somebody must remember is a check that
 * will eventually be forgotten.
 *
 * A second block proves the runtime guard on the full-rights database client:
 * this file is not `src/app/api/**` or `src/server/jobs/**`, so asking for that
 * client from here must fail.
 */

// No request is in flight, so there are no cookies and therefore no session.
vi.mock("next/headers", () => ({
  cookies: () =>
    Promise.resolve({
      getAll: () => [],
      get: () => undefined,
      set: () => {},
      delete: () => {},
    }),
}));

// Stand-in settings, so a client can be built without a real project. They are
// set before any module under test is loaded — every import below is dynamic
// for exactly that reason.
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://unit-test.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "unit-test-publishable-key";
process.env.SUPABASE_SERVICE_ROLE_KEY = "unit-test-service-role-key";

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
/**
 * Reads that are public by design, per file. Everything else in the data
 * layer must refuse a signed-out caller before doing anything at all.
 */
const PUBLIC_READS: Record<string, readonly string[]> = {
  "tickets.ts": ["findTicketByReference"],
};

const DAL_DIR = resolve(TEST_DIR, "..", "..", "src", "server", "dal");

/** Every file in the data-access layer, in a stable order. */
const dalFiles = readdirSync(DAL_DIR)
  .filter((name) => name.endsWith(".ts") && !name.endsWith(".d.ts"))
  .sort();

describe("the data-access layer", () => {
  it("has at least one file to check", () => {
    // If this ever fails, the folder read above has stopped finding anything
    // and every other test here would be passing on an empty list.
    expect(dalFiles.length).toBeGreaterThan(0);
  });

  describe.each(dalFiles)("%s", (file) => {
    let exported: Record<string, unknown>;

    beforeAll(async () => {
      exported = (await import(
        pathToFileURL(join(DAL_DIR, file)).href
      )) as Record<string, unknown>;
    });

    it("exports at least one function", () => {
      const functions = Object.entries(exported).filter(
        ([, value]) => typeof value === "function",
      );
      expect(functions.length).toBeGreaterThan(0);
    });

    it("refuses every call when nobody is signed in", async () => {
      const functions = Object.entries(exported).filter(
        ([, value]) => typeof value === "function",
      ) as [string, () => unknown][];

      const wrong: string[] = [];

      for (const [name, fn] of functions) {
        // The few reads that are public by design: a stranger holding a ticket
        // reference may look it up signed out, through the database's own
        // public-status function, which returns only the tracker columns.
        // Each one must answer "nothing" for no input rather than refuse.
        if (PUBLIC_READS[file]?.includes(name)) {
          const answer = await fn();
          if (answer !== null) wrong.push(`${name} is a public read and must answer null for no input`);
          continue;
        }
        try {
          // Called with no arguments on purpose: the session check has to come
          // first, before anything looks at what was passed in.
          await fn();
          wrong.push(`${name} returned a value instead of refusing`);
        } catch (error) {
          if (!(error instanceof UnauthenticatedError)) {
            const thrown = error as Error | undefined;
            wrong.push(
              `${name} threw ${thrown?.name ?? "something"} ` +
                `("${thrown?.message ?? ""}") instead of UnauthenticatedError`,
            );
          }
        }
      }

      expect(wrong).toEqual([]);
    });
  });
});

describe("the full-rights database client", () => {
  it("refuses to be used from outside the API routes and the nightly jobs", async () => {
    const { getServiceDbClient } = await import("@/server/db/service");

    expect(() => getServiceDbClient()).toThrowError(/may not use it/);
  });
});
