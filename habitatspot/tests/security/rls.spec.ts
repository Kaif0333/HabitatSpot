import { describe, expect, it } from "vitest";

import {
  anonymousClient,
  CHANNEL_TIMEOUT_MS,
  columnsOf,
  contactLookingColumns,
  databaseAvailability,
  describeLeaks,
  findContactLeaks,
  findContactLeaksInHtml,
  fullRightsClient,
  isChannelJoinRefused,
  KNOWN_TABLES,
  normaliseRowSecurityRow,
  publishedSurfaces,
  readTable,
  ROW_SECURITY_REPORT_RPC,
  tablesWithoutRowSecurity,
  type RowSecurityRow,
} from "./helpers";

/**
 * Row security, public surfaces and live channels.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * Plain English: the database is the last wall. If a page forgets a check, or
 * somebody calls the database directly with the public key that ships in every
 * browser, the database itself has to say no. The build plan's five row-security
 * rules (Part 4.2) are what say no, and three of the seven security tests check
 * them from the outside:
 *
 *   4 · list every table and check row security — none may have it switched off
 *   5 · fetch a public listing and its data signed out — no contact field may
 *       appear in either
 *   6 · join a live chat channel as somebody who is not in the conversation —
 *       the connection must be refused
 *
 * The other four are next door in `masking.spec.ts`.
 *
 * Written in stage S0, before any of those tables exist. Every skip names what
 * is missing, and the block at the bottom proves the checks bite.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/** The three views the public site is allowed to read from (build plan §4.2). */
const PUBLIC_VIEWS = ["listing_public", "job_public", "employer_public"] as const;

/** A conversation nobody is a participant of. */
const STRANGERS_CONVERSATION = "00000000-0000-4000-8000-000000000000";

describe("row security, checked from outside the code", () => {
  it("4 · no table has row security switched off, and no base table answers a stranger", async (ctx) => {
    const db = await databaseAvailability();
    if (!db.available) {
      ctx.skip(db.reason);
      return;
    }

    const findings: string[] = [];

    // ── The definitive half: ask the database about itself. ────────────────
    // Only the database can tell an empty table from a locked one, so this is
    // the half that really answers the question. It needs the report function
    // ticket HS-007 creates in migration 001.
    const privileged = fullRightsClient(db) ?? anonymousClient(db);
    const report = await privileged.rpc(ROW_SECURITY_REPORT_RPC);
    if (report.error) {
      await ctx.annotate(
        `the definitive sweep did not run: ${ROW_SECURITY_REPORT_RPC}() said "${report.error.message}". It arrives with HS-007, migration 001.`,
      );
    } else {
      const rows = (Array.isArray(report.data) ? report.data : [])
        .map(normaliseRowSecurityRow)
        .filter((row): row is RowSecurityRow => row !== null);
      await ctx.annotate(`row security checked on ${rows.length} table(s)`);
      findings.push(
        ...tablesWithoutRowSecurity(rows).map(
          (table) => `${table} has row security switched off`,
        ),
      );
    }

    // ── The outside half: try to read every table as a stranger. ───────────
    // Public reading never touches a base table — it goes through a view whose
    // columns cannot hold a secret. So a base table that hands a stranger a row
    // is a hole, whatever the policies say they do.
    const published = await publishedSurfaces(db);
    if (!published.read) await ctx.annotate(published.reason);

    const tables = new Set<string>(KNOWN_TABLES);
    if (published.read) {
      for (const name of Object.keys(published.surfaces)) tables.add(name);
    }
    // A view is meant to be readable; this half is about base tables.
    for (const view of PUBLIC_VIEWS) tables.delete(view);

    const stranger = anonymousClient(db);
    let reachable = 0;
    for (const table of [...tables].sort()) {
      const outcome = await readTable(stranger, table, 1);
      if (outcome.kind === "refused") continue;
      reachable += 1;
      if (outcome.rows.length > 0) {
        findings.push(`${table} handed a row to a stranger`);
      }
    }
    await ctx.annotate(
      `${tables.size} table name(s) tried as a stranger; ${reachable} answered, none with rows unless listed below`,
    );

    expect(findings).toEqual([]);
  });

  it("5 · a public listing, signed out, carries no contact field in its data or its page", async (ctx) => {
    const db = await databaseAvailability();
    if (!db.available) {
      ctx.skip(db.reason);
      return;
    }

    const findings: string[] = [];
    const stranger = anonymousClient(db);

    // ── The data half. ────────────────────────────────────────────────────
    // Columns first, rows second. The column list is published even when the
    // view is empty, so "the contact column is not there" is provable today —
    // and a column that does not exist cannot leak by accident tomorrow.
    const published = await publishedSurfaces(db);
    if (!published.read) await ctx.annotate(published.reason);

    for (const view of PUBLIC_VIEWS) {
      const columns = published.read ? published.surfaces[view] : undefined;
      if (columns) {
        findings.push(
          ...contactLookingColumns(columns).map(
            (column) => `the public view ${view} has a column called ${column}`,
          ),
        );
      } else {
        await ctx.annotate(
          `${view} is not published yet: the three public views arrive with migration 003 (stage S2)`,
        );
      }

      const outcome = await readTable(stranger, view, 20);
      if (outcome.kind === "refused") continue;
      if (outcome.rows.length === 0) {
        await ctx.annotate(`${view} is empty — passes with no rows to check`);
        continue;
      }
      findings.push(
        ...contactLookingColumns(columnsOf(outcome.rows)).map(
          (column) => `${view} returned a column called ${column}`,
        ),
      );
      const leaks = findContactLeaks(outcome.rows, view);
      if (leaks.length > 0) findings.push(describeLeaks(leaks));
    }

    // ── The page half. ────────────────────────────────────────────────────
    // Only when there is a published listing to fetch. The full browser
    // version of this — scripting off, real rendering — is HS-032's job.
    const listingUrl = process.env.HS_TEST_LISTING_URL?.trim();
    if (!listingUrl) {
      await ctx.annotate(
        "the page half did not run: set HS_TEST_LISTING_URL to a live listing address once listings exist (stage S2)",
      );
    } else {
      const response = await fetch(listingUrl, {
        headers: { "user-agent": "habitatspot-security-test" },
        signal: AbortSignal.timeout(CHANNEL_TIMEOUT_MS),
      });
      const html = await response.text();
      const leaks = findContactLeaksInHtml(html, listingUrl);
      if (leaks.length > 0) findings.push(describeLeaks(leaks));
    }

    expect(findings).toEqual([]);
  });

  it("6 · a live chat channel refuses somebody who is not in the conversation", async (ctx) => {
    const db = await databaseAvailability();
    if (!db.available) {
      ctx.skip(db.reason);
      return;
    }

    const conversation =
      process.env.HS_TEST_CONVERSATION_ID?.trim() ?? STRANGERS_CONVERSATION;
    const stranger = anonymousClient(db);
    const channel = stranger.channel(`conversation:${conversation}`, {
      config: { private: true },
    });

    let status: string;
    try {
      status = await new Promise<string>((resolve) => {
        // Never answering is a refusal too, and a test that hangs is a test
        // that stops the pipeline.
        const giveUp = setTimeout(() => resolve("NO_ANSWER"), CHANNEL_TIMEOUT_MS);
        channel.subscribe((state) => {
          clearTimeout(giveUp);
          resolve(String(state));
        });
      });
    } finally {
      await stranger.removeChannel(channel);
      stranger.realtime.disconnect();
    }

    await ctx.annotate(`the live channel answered: ${status}`);
    expect(
      isChannelJoinRefused(status),
      `a stranger was let into conversation:${conversation}`,
    ).toBe(true);
  });
});

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * The proof that this harness bites.
 *
 * Same idea as in `masking.spec.ts`: hand each check the answer it would get if
 * the guard were removed, and insist it objects.
 *
 * Switch row security off on one table and test 4 fails, because
 * `tablesWithoutRowSecurity` is proved here to name it. Put a contact column
 * back into a public view and test 5 fails, because `contactLookingColumns` is
 * proved here to spot it — by name, before a single row exists. Let a stranger
 * into a chat channel and test 6 fails, because `isChannelJoinRefused` is
 * proved here to accept only a refusal.
 * ─────────────────────────────────────────────────────────────────────────────
 */
describe("the harness itself bites", () => {
  it("names any table whose row security has been switched off", () => {
    const rows: RowSecurityRow[] = [
      { table: "ticket", rowSecurityEnabled: true, policyCount: 3 },
      // Row security on and no policy at all is the strictest state there is —
      // it is what `message_secret` is supposed to look like, not a fault.
      { table: "message_secret", rowSecurityEnabled: true, policyCount: 0 },
      // The mistake: somebody switched it off to get a query working.
      { table: "listing_contact", rowSecurityEnabled: false, policyCount: 1 },
    ];

    expect(tablesWithoutRowSecurity(rows)).toEqual(["listing_contact"]);
  });

  it("reads the database's report whatever the field names are", () => {
    expect(
      normaliseRowSecurityRow({
        tablename: "audit_log",
        rowsecurity: true,
        policy_count: "2",
      }),
    ).toEqual({ table: "audit_log", rowSecurityEnabled: true, policyCount: 2 });

    // A row with no table name in it cannot be checked, and is not silently
    // counted as a pass.
    expect(normaliseRowSecurityRow({ enabled: true })).toBeNull();
  });

  it("spots a contact column in a public view, with no rows in it at all", () => {
    const safe = [
      "id",
      "slug_id",
      "title",
      "rent_minor",
      "currency",
      "point_public",
      "micro_market",
    ];
    expect(contactLookingColumns(safe)).toEqual([]);

    // What the view looks like when somebody adds "just one more column".
    const leaky = [...safe, "owner_phone", "point_private", "contact_email"];
    expect(contactLookingColumns(leaky).sort()).toEqual([
      "contact_email",
      "owner_phone",
      "point_private",
    ]);
  });

  it("finds the columns a set of rows actually returned", () => {
    expect(columnsOf([{ id: 1, title: "A" }, { id: 2, owner_mobile: "…" }])).toEqual(
      ["id", "owner_mobile", "title"],
    );
  });

  it("counts only a genuine refusal as a refusal", () => {
    expect(isChannelJoinRefused("CHANNEL_ERROR")).toBe(true);
    expect(isChannelJoinRefused("TIMED_OUT")).toBe(true);
    expect(isChannelJoinRefused("CLOSED")).toBe(true);
    expect(isChannelJoinRefused("NO_ANSWER")).toBe(true);
    // The one answer that fails the build.
    expect(isChannelJoinRefused("SUBSCRIBED")).toBe(false);
  });

  it("reads a page the way a person or a scraper would", () => {
    const clean = `<main><h1>Two-bedroom flat</h1><p>Quiet lane, near the market. Ask through the chat.</p>
      <a href="mailto:hello@habitatspot.com">Contact HabitatSpot</a></main>`;
    expect(findContactLeaksInHtml(clean, "listing")).toEqual([]);

    // What the page looks like when the masking is taken out.
    const leaky = `<main><h1>Two-bedroom flat</h1><p>Owner: 98765 43210</p></main>`;
    expect(findContactLeaksInHtml(leaky, "listing").map((leak) => leak.kind)).toContain(
      "phone-number",
    );
  });
});
