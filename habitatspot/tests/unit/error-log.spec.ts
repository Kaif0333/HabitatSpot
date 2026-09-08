import { afterEach, describe, expect, it, vi } from "vitest";

import {
  ERROR_LOG_TABLE,
  installErrorLog,
  toErrorLogRow,
  uninstallErrorLog,
  type ErrorLogRow,
} from "@/server/log/error-log";
import { getErrorCaptureService, type CapturedError } from "@/server/services/errorCapture";

/**
 * The error log, and the fence around what may go in it.
 *
 * Plain English: when something breaks on our server we write down what broke,
 * in our own database, so somebody can fix it. The promise on the privacy page
 * is that three things never go in that note, no matter what the code that
 * reported the fault passed along:
 *
 *   1. chat text — a message between two people;
 *   2. a contact detail — a phone number, an email address, a street address;
 *   3. a free-text report reason — what somebody typed when reporting a listing.
 *
 * A promise nobody checks is a wish. These tests are the check. They were
 * handed over by the ticket that wrote `src/server/log/error-log.ts` and are
 * run by `npx vitest run`, so the promise is kept by the build rather than by
 * somebody remembering.
 */

/** A captured error, with only the parts a test cares about spelled out. */
function captured(overrides: Partial<CapturedError> = {}): CapturedError {
  return {
    severity: "error",
    where: "api/tiles/map",
    message: "TypeError: the tile service refused us",
    at: "2026-09-08T12:00:00.000Z",
    ...overrides,
  };
}

afterEach(() => {
  // Put the plain server log back, so one test cannot leave a writer behind
  // for the next one.
  uninstallErrorLog();
  vi.restoreAllMocks();
});

describe("what the error log refuses to write down", () => {
  it("drops every fact whose name says a person wrote it", () => {
    const row = toErrorLogRow(
      captured({
        facts: {
          message: "are you still holding the room for Friday?",
          phone: "9876543210",
          email: "priya@example.com",
          reason: "the photos are not of this flat",
        },
      }),
    );

    // All four are gone, and the row says how many were refused, so a developer
    // wondering where their fact went can see it was on purpose.
    expect(row.facts).toEqual({ facts_not_recorded: 4 });
  });

  it("keeps facts that are short, plainly not personal, and innocently named", () => {
    const row = toErrorLogRow(
      captured({ facts: { status: 502, service: "map tiles", retried: true } }),
    );

    expect(row.facts).toEqual({ status: 502, service: "map tiles", retried: true });
  });

  it("drops a long sentence even when its name looks innocent", () => {
    const sentence = "The visitor said the flat was nothing like the photographs and asked for the deposit back.";
    const row = toErrorLogRow(captured({ facts: { summary: sentence, status: 500 } }));

    expect(row.facts).toEqual({ status: 500, facts_not_recorded: 1 });
  });

  it("blanks a contact detail that arrived inside the message itself", () => {
    const row = toErrorLogRow(
      captured({ message: "Error: could not email priya@example.com about 9876543210" }),
    );

    expect(row.message).not.toContain("priya@example.com");
    expect(row.message).not.toContain("9876543210");
    expect(row.message).toContain("[address removed]");
  });

  it("writes exactly six fields, and no account, visitor address or session", () => {
    const row = toErrorLogRow(captured({ stack: "Error: at one place\n  at another" }));

    expect(Object.keys(row).sort()).toEqual(
      ["facts", "message", "occurred_at", "severity", "stack", "where"].sort(),
    );
  });

  it("names the table once, so nothing else has to guess it", () => {
    expect(ERROR_LOG_TABLE).toBe("error_log");
  });
});

describe("wiring the log up to a writer", () => {
  it("hands the writer the scrubbed row and nothing else", async () => {
    const written: ErrorLogRow[] = [];
    installErrorLog(async (row) => {
      written.push(row);
    });

    await getErrorCaptureService().capture({
      where: "api/tiles/map",
      error: new Error("could not reach priya@example.com"),
      facts: { status: 502, reason: "the reporter typed this" },
    });

    expect(written).toHaveLength(1);
    expect(written[0]?.message).not.toContain("priya@example.com");
    expect(written[0]?.facts).toEqual({ status: 502, facts_not_recorded: 1 });
    expect(written[0]?.where).toBe("api/tiles/map");
  });

  it("never throws when the write fails, because recording a fault must not cause one", async () => {
    const complaint = vi.spyOn(console, "error").mockImplementation(() => {});
    installErrorLog(async () => {
      throw new Error("the table is not there yet");
    });

    await expect(
      getErrorCaptureService().capture({ where: "api/tiles/map", error: new Error("something") }),
    ).resolves.toMatchObject({ where: "api/tiles/map" });

    // It stays quiet in the database and loud in the server's own log.
    expect(complaint).toHaveBeenCalled();
  });
});
