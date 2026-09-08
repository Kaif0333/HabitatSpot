import { describe, expect, it } from "vitest";

import {
  anonymousClient,
  casesThatSurviveRedaction,
  databaseAvailability,
  describeLeaks,
  EVASION_CORPUS_MINIMUM,
  findContactLeaks,
  findContactLeaksInText,
  isUnlockRefused,
  loadEvasionCorpus,
  loadRedactor,
  NEVER_READABLE_TABLES,
  readTable,
  signedInClient,
  type ReadOutcome,
  type ReadyDatabase,
} from "./helpers";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Contact masking, treated as a security property rather than a feature.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * Plain English: HabitatSpot earns its money because a buyer and a seller can
 * talk without handing over their phone numbers. Four things protect that, and
 * this file checks the outermost result of all four — not "is the code there?"
 * but "can anybody actually get a phone number out of this site?".
 *
 * Four of the seven security tests from the build plan (Part 6.3) live here:
 *
 *   1 · seed a conversation with a phone number and an email, then read every
 *       message back — nothing readable may come out
 *   2 · read `message_secret` as a stranger, as a participant and as an admin —
 *       none of them may get a row
 *   3 · unlock a contact with no active subscription — it must be refused
 *   7 · send the redactor its whole evasion list — nothing may pass unmasked
 *
 * The other three are next door in `rls.spec.ts`.
 *
 * **Written in stage S0, before chat exists.** Today they mostly skip, and each
 * skip says out loud what is missing. That is the point of writing them first:
 * when chat arrives they are already here, already wired into every commit, and
 * nobody has to find the time.
 *
 * The block at the bottom — "the harness itself bites" — is the proof that
 * these tests are not decorative. It hands the exact same checking functions a
 * made-up broken answer and insists they fail. See the notes there.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/** The seeded message. Both details are invented and belong to nobody. */
const SEEDED_MESSAGE =
  "ring me on 98765 43210 or write to seller.test@example.com — or pay to seller.test@ybl";

/** A reader we try each surface as. */
type Reader = { readonly name: string; readonly client: SupabaseClient };

/**
 * Everybody we can try a surface as: always a stranger, plus the optional test
 * accounts when they are configured.
 */
async function readersFor(
  db: ReadyDatabase,
  people: readonly ("participant" | "admin")[],
): Promise<{ readers: Reader[]; missing: string[] }> {
  const readers: Reader[] = [
    { name: "a stranger who has never signed in", client: anonymousClient(db) },
  ];
  const missing: string[] = [];

  for (const person of people) {
    const signedIn = await signedInClient(db, person);
    if (signedIn.signedIn) {
      readers.push({ name: `a signed-in ${person}`, client: signedIn.client });
    } else {
      missing.push(signedIn.reason);
    }
  }

  return { readers, missing };
}

/**
 * The exact sentence a failure prints when a table that must never be readable
 * hands somebody a row.
 *
 * Pulled out as its own function for one reason: the proof block at the bottom
 * of this file calls it with a made-up row and insists it speaks up. Whatever
 * catches the pretend leak is what catches the real one.
 */
export function describeSecretExposure(
  reader: string,
  table: string,
  outcome: ReadOutcome,
): string | null {
  if (outcome.kind === "refused") return null;
  if (outcome.rows.length === 0) return null;
  return `${table} handed ${outcome.rows.length} row(s) to ${reader}`;
}

describe("contact masking, checked from outside the code", () => {
  it("1 · no message anybody can read carries a phone number, an at-sign or a link", async (ctx) => {
    const db = await databaseAvailability();
    if (!db.available) {
      ctx.skip(db.reason);
      return;
    }

    const { readers, missing } = await readersFor(db, ["participant"]);
    for (const reason of missing) await ctx.annotate(`not checked: ${reason}`);

    // Seed the conversation, if there is one to seed. `send_message()` is the
    // only door into the message table by design (build plan §4.1, migration
    // 005), so the seed goes through it rather than around it — which also
    // means the seed itself exercises the redactor.
    const conversation = process.env.HS_TEST_CONVERSATION_ID?.trim();
    const seeder = readers.at(-1);
    if (conversation && seeder) {
      const { error } = await seeder.client.rpc("send_message", {
        conversation,
        body: SEEDED_MESSAGE,
      });
      await ctx.annotate(
        error
          ? `nothing seeded: send_message() said "${error.message}"`
          : `seeded one message containing a phone number, an email and a payment handle`,
      );
    } else {
      await ctx.annotate(
        "nothing seeded: set HS_TEST_CONVERSATION_ID once chat exists (migration 005, stage S3). Whatever messages the database already holds are still read and checked below.",
      );
    }

    const leaks = [];
    for (const reader of readers) {
      for (const table of ["message", "conversation"]) {
        const outcome = await readTable(reader.client, table);
        if (outcome.kind === "refused") {
          await ctx.annotate(
            `${table} refused ${reader.name}: ${outcome.message}`,
          );
          continue;
        }
        if (outcome.rows.length === 0) {
          await ctx.annotate(
            `${table} returned nothing to ${reader.name} — passes with an empty table`,
          );
          continue;
        }
        leaks.push(
          ...findContactLeaks(outcome.rows, `${table} as ${reader.name}`),
        );
      }
    }

    expect(describeLeaks(leaks)).toBe("");
  });

  it("2 · the tables with no read rule hand nothing to a stranger, a participant or an admin", async (ctx) => {
    const db = await databaseAvailability();
    if (!db.available) {
      ctx.skip(db.reason);
      return;
    }

    const { readers, missing } = await readersFor(db, ["participant", "admin"]);
    for (const reason of missing) await ctx.annotate(`not checked: ${reason}`);

    const exposures: string[] = [];
    for (const reader of readers) {
      for (const table of NEVER_READABLE_TABLES) {
        const outcome = await readTable(reader.client, table);
        const exposure = describeSecretExposure(reader.name, table, outcome);
        if (exposure) exposures.push(exposure);
        else if (outcome.kind === "refused") {
          await ctx.annotate(`${table} refused ${reader.name}`);
        }
      }
    }

    expect(exposures).toEqual([]);
  });

  it("3 · unlocking somebody's contact details with no active subscription is refused", async (ctx) => {
    const db = await databaseAvailability();
    if (!db.available) {
      ctx.skip(db.reason);
      return;
    }

    const { readers, missing } = await readersFor(db, ["participant"]);
    for (const reason of missing) await ctx.annotate(`not checked: ${reason}`);

    // A conversation that certainly has no subscription behind it. When one is
    // configured we use it; otherwise a made-up id, which the function must
    // also refuse — a stranger guessing an id is exactly the attack here.
    const conversation =
      process.env.HS_TEST_CONVERSATION_ID?.trim() ??
      "00000000-0000-4000-8000-000000000000";

    const succeeded: string[] = [];
    let functionMissing = 0;

    for (const reader of readers) {
      const outcome = await reader.client.rpc("unlock_contact", {
        conversation,
      });
      const message = outcome.error?.message ?? "";
      if (/could not find the function|does not exist|schema cache/i.test(message)) {
        functionMissing += 1;
        continue;
      }
      if (!isUnlockRefused(outcome)) {
        succeeded.push(`unlock_contact() gave something back to ${reader.name}`);
      }
    }

    if (functionMissing === readers.length) {
      ctx.skip(
        "unlock_contact() does not exist yet: it arrives with migration 005 (stage S3, chat and unlocks)",
      );
      return;
    }

    expect(succeeded).toEqual([]);
  });

  it("7 · the redactor lets nothing through the whole evasion corpus", async (ctx) => {
    const redactor = await loadRedactor();
    if (!redactor.loaded) {
      ctx.skip(redactor.reason);
      return;
    }

    const corpus = await loadEvasionCorpus();
    if (!corpus.loaded) {
      ctx.skip(corpus.reason);
      return;
    }

    // A corpus of twelve clever cases proves nothing. The plan fixes the floor
    // at 200 and says the file grows every time somebody finds a new trick.
    expect(corpus.value.length).toBeGreaterThanOrEqual(EVASION_CORPUS_MINIMUM);

    const survivors = casesThatSurviveRedaction(redactor.value, corpus.value);
    expect(
      survivors.map(
        (failure) => `${failure.input} → ${describeLeaks(failure.leaks)}`,
      ),
    ).toEqual([]);
  });
});

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * The proof that this harness bites.
 *
 * A security test that has never failed is a rumour. Every check above is one
 * small function; every block below hands that same function the answer it
 * would get if the guard it protects were deleted, and insists it objects.
 *
 * So: pull the redaction out of `send_message()` and test 1 fails, because
 * `findContactLeaks` is what test 1 asserts on and it is proved here to catch
 * exactly that. Give `message_secret` a read policy and test 2 fails, because
 * `describeSecretExposure` is proved here to speak up the moment a row comes
 * back. Drop the subscription check from `unlock_contact()` and test 3 fails,
 * because `isUnlockRefused` is proved here to reject a reply that carries
 * contact details. Weaken the redactor and test 7 fails, because the corpus
 * runner is proved here to report every case an empty redactor lets through.
 *
 * These run on every commit, with no database and no network, so the proof
 * cannot rot quietly in a document somewhere.
 * ─────────────────────────────────────────────────────────────────────────────
 */
describe("the harness itself bites", () => {
  it("catches a phone number written seven different ways", () => {
    const attempts = [
      "9876543210",
      "98765 43210",
      "+91 98765-43210",
      "(987) 654-3210",
      "987.654.3210",
      "9876 543 210 call anytime",
      "my number is 09876543210 ok",
    ];
    for (const attempt of attempts) {
      const leaks = findContactLeaksInText(attempt, "attempt");
      expect(
        leaks.some((leak) => leak.kind === "phone-number"),
        `missed: ${attempt}`,
      ).toBe(true);
    }
  });

  it("catches an email, a payment handle and an off-site link", () => {
    expect(
      findContactLeaksInText("write to seller@example.com").map((l) => l.kind),
    ).toContain("at-sign");
    expect(
      findContactLeaksInText("pay to seller.test@ybl").map((l) => l.kind),
    ).toContain("payment-handle");
    expect(
      findContactLeaksInText("find me at wa.me/919876543210").map((l) => l.kind),
    ).toContain("web-address");
  });

  it("never prints the thing it found", () => {
    const [leak] = findContactLeaksInText("ring 9876543210");
    expect(leak).toBeDefined();
    // A build log is read by people who are not entitled to this either.
    expect(leak?.sample).not.toContain("9876543210");
    expect(leak?.sample.startsWith("98")).toBe(true);
  });

  it("does not cry wolf over row ids and timestamps", () => {
    const ordinaryRow = {
      id: "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
      created_at: "2026-09-08T11:04:22.481293+00:00",
      status: "live",
      body: "Is the flat still available? Happy to visit on Saturday.",
    };
    expect(findContactLeaks(ordinaryRow, "message")).toEqual([]);
  });

  it("catches a leak buried anywhere inside a row", () => {
    const leakyRow = {
      id: "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
      created_at: "2026-09-08T11:04:22.481293+00:00",
      // What a message row looks like when the redaction is taken out of
      // send_message(): the real text stored as typed.
      body: "sure, ring me on 98765 43210",
    };
    const leaks = findContactLeaks(leakyRow, "message");
    expect(leaks.map((leak) => leak.kind)).toContain("phone-number");
    expect(leaks[0]?.where).toBe("message.body");
  });

  it("speaks up the moment a table with no read rule hands over a row", () => {
    const refused: ReadOutcome = {
      kind: "refused",
      message: 'permission denied for table "message_secret"',
    };
    const empty: ReadOutcome = { kind: "rows", rows: [] };
    const leaked: ReadOutcome = {
      kind: "rows",
      rows: [{ message_id: "…", span_start: 12, value: "9876543210" }],
    };

    expect(describeSecretExposure("a stranger", "message_secret", refused)).toBeNull();
    expect(describeSecretExposure("a stranger", "message_secret", empty)).toBeNull();
    expect(describeSecretExposure("a stranger", "message_secret", leaked)).toBe(
      "message_secret handed 1 row(s) to a stranger",
    );
  });

  it("treats an unlock that hands back contact details as a failure", () => {
    // What a refusal looks like: an error, or a typed "no".
    expect(isUnlockRefused({ error: { message: "no subscription" }, data: null })).toBe(true);
    expect(isUnlockRefused({ error: null, data: null })).toBe(true);
    expect(isUnlockRefused({ error: null, data: { ok: false } })).toBe(true);

    // What it looks like with the subscription check deleted.
    expect(
      isUnlockRefused({
        error: null,
        data: { phone: "9876543210", email: "seller@example.com" },
      }),
    ).toBe(false);
  });

  it("reports every case a broken redactor lets through", () => {
    const corpus = [
      "call 98765 43210",
      "mail me seller@example.com",
      "nine eight seven six five four three two one zero",
    ];

    // A redactor with its guard removed: it changes nothing at all.
    const doesNothing = (text: string) => text;
    const survivors = casesThatSurviveRedaction(doesNothing, corpus);
    expect(survivors.length).toBeGreaterThanOrEqual(2);

    // A redactor doing its job on the blunt-net layer: digits, at-signs and
    // anything address-shaped all become a blank bar.
    const masksContactDetails = (text: string) =>
      text
        .replace(/[a-z0-9-]+\.(?:com|net|org|in|io|co|me)\b/gi, "▮")
        .replace(/\d/g, "▮")
        .replace(/@/g, " ▮ ");
    expect(casesThatSurviveRedaction(masksContactDetails, corpus)).toEqual([]);
  });
});
