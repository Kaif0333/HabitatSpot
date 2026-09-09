import { describe, expect, it } from "vitest";

import { UnauthenticatedError } from "@/server/auth/errors";
import {
  addTicketNote,
  createGrievanceTicket,
  createReportTicket,
  findTicketByReference,
} from "@/server/dal/tickets";
import {
  NEVER_RECORDED,
  allowedPropertyNames,
  forbiddenPropertiesIn,
} from "@/lib/analytics/catalogue";
import {
  IMPERSONATION_CLOCK,
  STANDARD_CLOCK,
  URGENT_CLOCK,
  clockForReportCategory,
  dueDatesFrom,
  hoursInWords,
} from "@/server/tickets/clocks";
import {
  grievanceAcknowledgementEmail,
  reportAcknowledgementEmail,
} from "@/server/tickets/emails";
import { GRIEVANCE_CATEGORIES, isGrievanceCategory } from "@/server/tickets/grievance";
import { HONEYPOT_FIELD, honeypotTripped } from "@/server/tickets/honeypot";
import {
  REPORT_SUBJECTS,
  REPORT_SUBJECT_SPECS,
  isReasonAllowedFor,
  isReportSubject,
  reportSubjectSpec,
} from "@/server/tickets/reasons";
import { normaliseTicketReference } from "@/server/tickets/reference";
import { extractTargetId } from "@/server/tickets/target";
import { publicTimeline, ticketCategoryLabel } from "@/server/tickets/timeline";
import type { PublicTicket } from "@/server/tickets/timeline";

/**
 * The trust desk, proved.
 *
 * Plain English: these are the promises the Trust & Safety pages make, written
 * as tests so that breaking one breaks the build rather than quietly breaking a
 * complaint. Six of them matter more than the rest:
 *
 *  1. reasons are a fixed list, and a reason from one list cannot be used on
 *     another;
 *  2. a reference that was mistyped and a reference that never existed give the
 *     same answer, so nobody can find out which ones exist;
 *  3. the words somebody types are never allowed anywhere near counting;
 *  4. the clocks on a page are the clocks the server uses;
 *  5. every signed-out write refuses without a caller;
 *  6. the acknowledgement email carries the reference and nothing private.
 */

/** The ten reasons the database itself allows. Copied from migration 001. */
const DATABASE_CATEGORIES = [
  "not_the_real_owner",
  "already_rented_or_sold",
  "wrong_price",
  "duplicate",
  "photos_not_of_this_place",
  "asked_me_for_money",
  "abusive_or_threatening",
  "discriminatory_wording",
  "appears_under_18",
  "illegal_content",
];

describe("the reasons somebody may pick", () => {
  it("offers reasons for all four things a person may report", () => {
    expect(REPORT_SUBJECT_SPECS.map((spec) => spec.subject)).toEqual([...REPORT_SUBJECTS]);
    for (const spec of REPORT_SUBJECT_SPECS) {
      expect(spec.reasons.length, `${spec.subject} has no reasons`).toBeGreaterThan(3);
    }
  });

  it("only ever uses reasons the database will accept", () => {
    for (const spec of REPORT_SUBJECT_SPECS) {
      for (const reason of spec.reasons) {
        expect(DATABASE_CATEGORIES, `${reason.category} is not a database category`).toContain(
          reason.category,
        );
      }
    }
  });

  it("offers 'this user appears to be under 18' on every one of them", () => {
    for (const subject of REPORT_SUBJECTS) {
      expect(isReasonAllowedFor(subject, "appears_under_18")).toBe(true);
    }
  });

  it("refuses a reason that belongs to a different list", () => {
    // "The photos are not of this place" makes no sense about a chat message.
    expect(isReasonAllowedFor("place", "photos_not_of_this_place")).toBe(true);
    expect(isReasonAllowedFor("message", "photos_not_of_this_place")).toBe(false);
    expect(isReasonAllowedFor("person", "wrong_price")).toBe(false);
  });

  it("refuses a reason that was made up", () => {
    expect(isReasonAllowedFor("place", "i_do_not_like_them")).toBe(false);
    expect(isReportSubject("everything")).toBe(false);
  });

  it("writes every reason as words a person would use, not a category name", () => {
    for (const spec of REPORT_SUBJECT_SPECS) {
      for (const reason of spec.reasons) {
        expect(reason.label).not.toMatch(/_/);
        expect(reason.help.length).toBeGreaterThan(10);
      }
    }
  });

  it("keeps every reason list short enough to read", () => {
    for (const spec of REPORT_SUBJECT_SPECS) {
      expect(spec.reasons.length).toBeLessThanOrEqual(10);
    }
  });

  it("maps a job advert and a room onto the same database table", () => {
    expect(reportSubjectSpec("place").targetType).toBe("listing");
    expect(reportSubjectSpec("job").targetType).toBe("listing");
    expect(reportSubjectSpec("message").targetType).toBe("message");
    expect(reportSubjectSpec("person").targetType).toBe("account");
  });
});

describe("a ticket reference", () => {
  it("reads the reference back however a person typed it", () => {
    expect(normaliseTicketReference("HS-3F9A1C7B2D")).toBe("HS-3F9A1C7B2D");
    expect(normaliseTicketReference("hs-3f9a1c7b2d")).toBe("HS-3F9A1C7B2D");
    expect(normaliseTicketReference("  HS-3F9A 1C7B2D  ")).toBe("HS-3F9A1C7B2D");
    // People leave the prefix off because it is on every line of the email.
    expect(normaliseTicketReference("3f9a1c7b2d")).toBe("HS-3F9A1C7B2D");
  });

  it("gives one answer — nothing — to everything that is not a reference", () => {
    for (const rubbish of [
      "",
      "   ",
      "HS-",
      "HS-3F9A1C7B2",
      "HS-3F9A1C7B2DD",
      "HS-ZZZZZZZZZZ",
      "'; drop table ticket; --",
      "../../etc/passwd",
      undefined,
      null,
      42,
      { reference: "HS-3F9A1C7B2D" },
    ]) {
      expect(normaliseTicketReference(rubbish), `${String(rubbish)} was accepted`).toBeNull();
    }
  });
});

describe("the clocks", () => {
  it("puts a report of somebody under 18, and unlawful content, in the fast lane", () => {
    expect(clockForReportCategory("appears_under_18")).toBe(URGENT_CLOCK);
    expect(clockForReportCategory("illegal_content")).toBe(URGENT_CLOCK);
  });

  it("gives impersonation 72 hours and everything else 15 days", () => {
    expect(clockForReportCategory("not_the_real_owner")).toBe(IMPERSONATION_CLOCK);
    expect(IMPERSONATION_CLOCK.resolveHours).toBe(72);
    expect(clockForReportCategory("wrong_price")).toBe(STANDARD_CLOCK);
    expect(STANDARD_CLOCK.acknowledgeHours).toBe(24);
    expect(STANDARD_CLOCK.resolveHours).toBe(15 * 24);
  });

  it("turns a clock into the two moments a ticket row stores", () => {
    const from = new Date("2026-09-08T10:00:00.000Z");
    const due = dueDatesFrom(STANDARD_CLOCK, from);
    expect(due.acknowledgeDueAt).toBe("2026-09-09T10:00:00.000Z");
    expect(due.resolveDueAt).toBe("2026-09-23T10:00:00.000Z");
  });

  it("says the wait in words a person uses", () => {
    expect(hoursInWords(1)).toBe("1 hour");
    expect(hoursInWords(3)).toBe("3 hours");
    expect(hoursInWords(24)).toBe("24 hours");
    expect(hoursInWords(72)).toBe("72 hours");
    expect(hoursInWords(360)).toBe("15 days");
  });
});

describe("free text and counting", () => {
  it("counts only the kind of thing and the reason", () => {
    expect([...allowedPropertyNames("report_submitted")].sort()).toEqual(["reason", "target_type"]);
  });

  it("refuses the reporter's own words if anything ever tried to send them", () => {
    for (const name of ["detail", "report_text", "free_text", "reason_text", "email", "body"]) {
      const forbidden = forbiddenPropertiesIn("report_submitted", {
        target_type: "listing",
        reason: "wrong_price",
        [name]: "they asked me for 5000 rupees",
      });
      expect(forbidden, `${name} was allowed through`).toContain(name);
    }
  });

  it("accepts the one shape the report intake actually sends", () => {
    expect(
      forbiddenPropertiesIn("report_submitted", {
        target_type: "listing",
        reason: "appears_under_18",
      }),
    ).toEqual([]);
  });

  it("keeps free text on the never-recorded list", () => {
    for (const name of ["report_text", "free_text", "reason_text", "email", "phone"]) {
      expect(NEVER_RECORDED as readonly string[]).toContain(name);
    }
  });
});

describe("the public timeline", () => {
  const ticket: PublicTicket = {
    reference: "HS-3F9A1C7B2D",
    kind: "report",
    categoryLabel: "They asked me for money",
    status: "acknowledged",
    createdAt: "2026-09-08T10:00:00.000Z",
    acknowledgedAt: "2026-09-08T10:00:00.000Z",
    resolveDueAt: "2026-09-23T10:00:00.000Z",
    resolvedAt: null,
    outcome: null,
  };

  it("shows four steps with a real moment on the ones that happened", () => {
    const steps = publicTimeline(ticket);
    expect(steps.map((step) => step.key)).toEqual([
      "received",
      "acknowledged",
      "reviewing",
      "decided",
    ]);
    expect(steps[0]?.at).toBe(ticket.createdAt);
    expect(steps[3]?.at).toBeNull();
    expect(steps[3]?.state).toBe("waiting");
  });

  it("marks the decision done once the complaint is settled", () => {
    const settled = publicTimeline({
      ...ticket,
      status: "resolved",
      resolvedAt: "2026-09-10T09:00:00.000Z",
      outcome: "The listing was taken down.",
    });
    expect(settled[3]?.state).toBe("done");
    expect(settled[3]?.at).toBe("2026-09-10T09:00:00.000Z");
  });

  it("never carries anything that identifies anybody", () => {
    const written = JSON.stringify(publicTimeline(ticket));
    for (const secret of ["@", "reporter", "raised_by", "email"]) {
      expect(written.toLowerCase()).not.toContain(secret);
    }
  });

  it("reads a category back in the words of whichever desk it came from", () => {
    expect(ticketCategoryLabel("report", "asked_me_for_money")).toBe("They asked me for money");
    expect(ticketCategoryLabel("grievance", "payment_or_refund")).toContain("payment");
  });
});

describe("every signed-out write refuses without a caller", () => {
  const writes = {
    createReportTicket,
    createGrievanceTicket,
    addTicketNote,
  };

  for (const [name, write] of Object.entries(writes)) {
    it(`${name} refuses when no gateway is handed to it`, async () => {
      await expect(write()).rejects.toBeInstanceOf(UnauthenticatedError);
    });
  }
});

describe("the tracker read is public by design", () => {
  // A person who holds a reference may look it up signed out; the reference is
  // the secret. The read goes through the database's own public-status
  // function, which returns the nine tracker columns and nothing more, so it
  // needs neither a caller nor the full-rights key.
  it("findTicketByReference answers nothing for no reference at all, without touching the database", async () => {
    await expect(findTicketByReference()).resolves.toBeNull();
    await expect(findTicketByReference(undefined, "not-a-reference")).resolves.toBeNull();
  });
});

describe("the acknowledgement email", () => {
  const message = reportAcknowledgementEmail({
    reference: "HS-3F9A1C7B2D",
    reasonLabel: "They asked me for money",
    clock: STANDARD_CLOCK,
  });

  it("puts the reference in the subject, where a mail app shows it", () => {
    expect(message.subject).toContain("HS-3F9A1C7B2D");
  });

  it("carries the tracker address so nobody has to find it again", () => {
    expect(message.text).toContain("/trust/grievance/HS-3F9A1C7B2D");
  });

  it("states the clock it is promising", () => {
    expect(message.text).toContain("15 days");
    expect(message.text).toContain("24 hours");
  });

  it("says plainly that money never moves between users", () => {
    expect(message.text.toLowerCase()).toContain("never takes money between two users");
  });

  it("names the officer on a grievance, because the law asks for a name", () => {
    const grievance = grievanceAcknowledgementEmail({
      reference: "HS-3F9A1C7B2D",
      categoryLabel: "How HabitatSpot itself behaved",
      clock: STANDARD_CLOCK,
    });
    expect(grievance.text).toContain("Grievance Officer");
    expect(grievance.text).toContain("30 days");
  });
});

describe("the grievance desk", () => {
  it("offers a fixed list of complaint types, picked and not typed", () => {
    expect(GRIEVANCE_CATEGORIES.length).toBeGreaterThan(4);
    for (const category of GRIEVANCE_CATEGORIES) {
      expect(isGrievanceCategory(category.value)).toBe(true);
      // The database column holds sixty characters at most.
      expect(category.value.length).toBeLessThanOrEqual(60);
    }
  });

  it("refuses a complaint type that was made up", () => {
    expect(isGrievanceCategory("something_i_invented")).toBe(false);
    expect(isGrievanceCategory(undefined)).toBe(false);
  });
});

describe("the small guards", () => {
  it("reads the identifier out of whatever somebody pasted", () => {
    const id = "3f0f8a2e-7d61-4c9b-8b4a-2f6f0f1a9c33";
    expect(extractTargetId(id)).toBe(id);
    expect(extractTargetId(`https://habitatspot.com/stay/listing/sunny-room-${id}`)).toBe(id);
    expect(extractTargetId(`  ${id.toUpperCase()}.`)).toBe(id);
    expect(extractTargetId("the flat near the station")).toBeNull();
    expect(extractTargetId(undefined)).toBeNull();
  });

  it("spots a form where the invisible field was filled in", () => {
    expect(honeypotTripped({})).toBe(false);
    expect(honeypotTripped({ [HONEYPOT_FIELD]: "   " })).toBe(false);
    expect(honeypotTripped({ [HONEYPOT_FIELD]: "https://example.com" })).toBe(true);
  });
});
