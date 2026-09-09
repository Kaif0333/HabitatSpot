import { describe, expect, it } from "vitest";

import {
  HELP_ANSWERS,
  HELP_SECTIONS,
  HELP_SLUGS,
  POPULAR_HELP_ANSWERS,
  helpAnswer,
  helpAnswerPath,
  helpHaystack,
  helpQueryTerms,
  helpSection,
  helpSectionAnchor,
  helpSectionFor,
  matchesHelpTerms,
  type HelpAnswer,
  type HelpClockId,
  type HelpSectionId,
} from "@/content/help";
import {
  IMPERSONATION_CLOCK,
  LAWFUL_ORDER_CLOCK,
  STANDARD_CLOCK,
  URGENT_CLOCK,
  hoursInWords,
  type Clock,
} from "@/server/tickets/clocks";
import { REPORT_SUBJECT_SPECS } from "@/server/tickets/reasons";

/**
 * The help centre, proved.
 *
 * Plain English, because a founder may read this. A help centre is the easiest
 * page on a website to pad out — twelve questions per section looks thorough,
 * so somebody writes twelve, and eight of them are questions nobody has ever
 * asked. These tests are what stop that happening quietly.
 *
 * What they check:
 *
 *  1. Every answer records where it came from, and the source is real: a rule
 *     in the product specification, a reason that is genuinely on the report
 *     form, a clock the grievance desk genuinely keeps, or a case in the
 *     edge-case register.
 *  2. An answer built on a clock prints the same number the server uses. If
 *     somebody shortens a promise in the code, this page cannot keep making the
 *     old one.
 *  3. Nothing here says a word the product rules ban from the interface, and
 *     nothing here quotes a price — prices live in one place.
 *  4. The search box behaves the way the page claims it does.
 */

/** The four clocks, by the name the content files use for them. */
const CLOCKS: Record<HelpClockId, Clock> = {
  standard: STANDARD_CLOCK,
  impersonation: IMPERSONATION_CLOCK,
  urgent: URGENT_CLOCK,
  "lawful-order": LAWFUL_ORDER_CLOCK,
};

/** Every reason that really is on the report form. */
const REAL_REPORT_CATEGORIES = new Set(
  REPORT_SUBJECT_SPECS.flatMap((subject) => subject.reasons.map((reason) => reason.category)),
);

/**
 * Everything on an answer that a visitor reads.
 *
 * The keywords are deliberately left out. They are the words a worried person
 * types — "verified", "guaranteed", "genuine" — and we match them precisely
 * because we refuse to say them ourselves.
 */
function printedText(answer: HelpAnswer): string {
  return [
    answer.question,
    answer.summary,
    ...answer.answer,
    ...(answer.points ?? []),
    ...(answer.seeAlso ?? []).map((link) => link.label),
  ].join("\n");
}

describe("the help centre's shape", () => {
  it("has the five parts the site plan asks for, in order", () => {
    const ids: HelpSectionId[] = ["stay", "buy", "jobs", "account", "payments"];
    expect(HELP_SECTIONS.map((section) => section.id)).toEqual(ids);
    for (const id of ids) {
      expect(helpSection(id)?.id).toBe(id);
    }
  });

  it("ties the three mode parts to their mode, and leaves the other two without one", () => {
    expect(helpSection("stay")?.mode).toBe("stay");
    expect(helpSection("buy")?.mode).toBe("buy");
    expect(helpSection("jobs")?.mode).toBe("jobs");
    expect(helpSection("account")?.mode).toBeUndefined();
    expect(helpSection("payments")?.mode).toBeUndefined();
  });

  it("gives every part a heading and a line saying what is in it", () => {
    for (const section of HELP_SECTIONS) {
      expect(section.title.length).toBeGreaterThan(2);
      expect(section.blurb.length).toBeGreaterThan(20);
      expect(section.answers.length).toBeGreaterThan(0);
      expect(helpSectionAnchor(section.id)).toBe(`section-${section.id}`);
    }
  });

  it("gives every answer one address, and finds it again by that address", () => {
    expect(new Set(HELP_SLUGS).size).toBe(HELP_SLUGS.length);
    for (const answer of HELP_ANSWERS) {
      expect(answer.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(helpAnswer(answer.slug)).toBe(answer);
      expect(helpSectionFor(answer.slug)?.answers).toContain(answer);
      expect(helpAnswerPath(answer.slug)).toBe(`/help/${answer.slug}`);
    }
    expect(helpAnswer("a-question-nobody-wrote")).toBeUndefined();
  });

  it("keeps the start-here list short enough to be a starting point", () => {
    expect(POPULAR_HELP_ANSWERS.length).toBeGreaterThan(2);
    expect(POPULAR_HELP_ANSWERS.length).toBeLessThanOrEqual(6);
    for (const answer of POPULAR_HELP_ANSWERS) {
      expect(answer.popular).toBe(true);
    }
  });
});

describe("every answer is one somebody would actually ask", () => {
  it("records at least one real source, and never an empty one", () => {
    for (const answer of HELP_ANSWERS) {
      expect(answer.sources.length, `${answer.slug} has no source`).toBeGreaterThan(0);
      for (const source of answer.sources) {
        expect(source.where.length, `${answer.slug} has an empty source`).toBeGreaterThan(20);
      }
    }
  });

  it("only names reasons that really are on the report form", () => {
    const used = HELP_ANSWERS.flatMap((answer) =>
      answer.sources.filter((source) => source.kind === "reason"),
    );
    expect(used.length).toBeGreaterThan(0);
    for (const source of used) {
      expect(REAL_REPORT_CATEGORIES.has(source.category), `${source.category} is not on the form`).toBe(
        true,
      );
    }
  });

  it("only names clocks the grievance desk really keeps", () => {
    const used = HELP_ANSWERS.flatMap((answer) =>
      answer.sources.filter((source) => source.kind === "clock"),
    );
    expect(used.length).toBeGreaterThan(0);
    for (const source of used) {
      expect(CLOCKS[source.clock]).toBeDefined();
    }
  });

  it("prints the same waiting times the server works to", () => {
    for (const answer of HELP_ANSWERS) {
      const text = printedText(answer);
      for (const source of answer.sources) {
        if (source.kind !== "clock") continue;
        const clock = CLOCKS[source.clock];
        expect(
          text,
          `${answer.slug} claims a different wait from the ${source.clock} clock`,
        ).toContain(hoursInWords(clock.resolveHours));
      }
    }
  });

  it("asks a question, and answers it in one sentence a search result can print", () => {
    for (const answer of HELP_ANSWERS) {
      expect(answer.question.length).toBeGreaterThan(10);
      expect(answer.summary.length).toBeGreaterThan(40);
      expect(answer.summary.length, `${answer.slug} has a summary too long to print`).toBeLessThan(
        200,
      );
      expect(answer.answer.length).toBeGreaterThan(0);
      expect(answer.keywords.length).toBeGreaterThan(2);
      for (const keyword of answer.keywords) {
        expect(keyword).toBe(keyword.toLowerCase());
      }
      expect(new Set(answer.keywords).size).toBe(answer.keywords.length);
    }
  });
});

describe("what the help centre never says", () => {
  // Straight from the product rules: words banned from the interface because
  // they claim something we have not checked.
  const BANNED = [
    /\bverified\b/i,
    /\bguaranteed\b/i,
    /\bcertified\b/i,
    /\bsafe\b/i,
    /\btrusted owner\b/i,
    /\bclear title\b/i,
  ];

  it("never claims something we have not checked", () => {
    for (const answer of HELP_ANSWERS) {
      const text = printedText(answer);
      for (const banned of BANNED) {
        expect(banned.test(text), `${answer.slug} uses ${banned}`).toBe(false);
      }
    }
  });

  it("never quotes a price, because prices live on the pricing page", () => {
    for (const answer of HELP_ANSWERS) {
      expect(printedText(answer)).not.toMatch(/[₹$€£]\s?\d/);
    }
  });
});

describe("the search box", () => {
  const entries = HELP_ANSWERS.map((answer) => ({
    slug: answer.slug,
    haystack: helpHaystack(answer),
  }));

  function search(query: string): string[] {
    const terms = helpQueryTerms(query);
    if (terms.length === 0) return entries.map((entry) => entry.slug);
    return entries.filter((entry) => matchesHelpTerms(entry.haystack, terms)).map((e) => e.slug);
  }

  it("shows everything when nothing has been typed", () => {
    expect(search("")).toHaveLength(HELP_ANSWERS.length);
    expect(search("   ")).toHaveLength(HELP_ANSWERS.length);
  });

  it("ignores capitals and punctuation", () => {
    expect(search("Brokerage")).toEqual(search("brokerage"));
    expect(search("owner-declared")).toEqual(search("owner declared"));
    expect(search("owner declared")).toContain("what-owner-declared-means");
  });

  it("matches a part of a word, so it filters while somebody is still typing", () => {
    expect(search("depos")).toContain("token-amount-to-hold-a-room");
  });

  it("narrows when a second word is typed, and never widens", () => {
    const one = search("fee");
    const two = search("fee registration");
    expect(two.length).toBeLessThan(one.length);
    expect(two).toContain("employer-asked-for-a-registration-fee");
  });

  it("finds an answer by a word people type but the page does not print", () => {
    // "dalali" is nowhere on the page. It is in the keywords precisely so that
    // somebody who thinks in that word still lands on the brokerage answer.
    expect(search("dalali")).toEqual(["brokerage-fee-to-see-a-room"]);
  });

  it("returns nothing at all for a question we have not answered, which is what puts the contact form on screen", () => {
    expect(search("aeroplane hangar")).toEqual([]);
  });
});
