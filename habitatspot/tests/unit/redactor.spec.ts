import { describe, expect, it } from "vitest";

import {
  BLUNT_NET_SPEC,
  chipPattern,
  containsContactDetails,
  findLeaks,
  redact,
  redactListingText,
  REDACTION_NOTICE,
} from "@/server/rules/redactor";
import {
  CLEAN_CASES,
  EVASION_CASES,
  RECORDED_PASS_RATE,
  type EvasionCase,
} from "../fixtures/evasion";
import {
  casesThatSurviveRedaction,
  describeLeaks,
  EVASION_CORPUS_MINIMUM,
  findContactLeaksInText,
} from "../security/helpers";

/**
 * The redactor, proved against its own corpus.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * Plain English: `src/server/rules/redactor.ts` is the single hardest piece of
 * logic in the product and the one whose failure costs the most — the whole
 * business model is "contact details stay hidden until somebody pays". So it is
 * a plain function with no database, no clock and no settings behind it, and
 * this file is the proof that it works, written months before chat exists.
 *
 * Five questions are asked here:
 *
 *   1 · Is it actually a plain function? Same words in, same words out, and
 *       what was handed in is never changed.
 *   2 · Does it catch the two hundred and fifty ways people try to hide a
 *       contact detail, and what share does it catch **with the clever rules
 *       alone**? That share is the recorded pass rate.
 *   3 · Does anything readable survive once the blunt net has run? This is the
 *       seventh security test from the build plan, asked here with the security
 *       harness's own detector so the two can never drift apart.
 *   4 · Does it leave ordinary talk alone — prices, room counts, dates, times?
 *       A redactor that masks everything scores full marks and ruins the site.
 *   5 · Is the blunt net written down clearly enough for `send_message()` to
 *       copy it into the database?
 * ─────────────────────────────────────────────────────────────────────────────
 */

/** Did the redactor take anything out of this line? */
function wasMasked(input: string, options?: { bluntNet: boolean }): boolean {
  return redact(input, options).changed;
}

/** The share of a set of cases that came back with something taken out. */
function passRate(cases: readonly EvasionCase[], options?: { bluntNet: boolean }): number {
  const caught = cases.filter((entry) => wasMasked(entry.input, options)).length;
  return caught / cases.length;
}

/** Rounded to whole percentage points, for a readable line in the run. */
function asPercentage(rate: number): string {
  return `${(rate * 100).toFixed(1)} %`;
}

describe("the redactor is a plain function", () => {
  it("gives the same answer every time and never changes what it was given", () => {
    const message = "call me on 98765 43210 or seller.test@example.com";
    const frozen = `${message}`;

    const first = redact(message);
    const second = redact(message);

    expect(first.text).toBe(second.text);
    expect(first.redactions).toEqual(second.redactions);
    expect(message).toBe(frozen);
  });

  it("hands back an empty answer for an empty message", () => {
    const result = redact("");
    expect(result.text).toBe("");
    expect(result.changed).toBe(false);
    expect(result.redactions).toEqual([]);
  });

  it("keeps the words around what it took out", () => {
    const result = redact("You can reach me on 9876543210 after six.");
    expect(result.text.startsWith("You can reach me on ")).toBe(true);
    expect(result.text.endsWith(" after six.")).toBe(true);
  });

  it("keeps the real value, and where it was, so it can be unlocked later", () => {
    const message = "ring 9876543210 please";
    const result = redact(message);
    const [first] = result.redactions;

    expect(first.kind).toBe("phone-number");
    expect(first.value).toBe("9876543210");
    expect(message.slice(first.start, first.end)).toBe("9876543210");
    expect(first.index).toBe(1);
  });

  it("numbers the chips so each one can be matched to its own secret", () => {
    const result = redact("9876543210 and seller@example.com and example.com");
    const chips = [...result.text.matchAll(chipPattern())].map((match) => match[2]);

    expect(chips).toEqual(["1", "2", "3"]);
    expect(result.redactions.map((entry) => entry.index)).toEqual([1, 2, 3]);
  });

  it("refuses to let somebody type a chip of their own", () => {
    const forged = "[[hidden phone number 1]] call 9876543210";
    const result = redact(forged);
    const chips = [...result.text.matchAll(chipPattern())];

    // Exactly one chip, and it is ours: the forged one has been defused.
    expect(chips).toHaveLength(1);
    expect(result.text).toContain("((hidden phone number 1))");
  });
});

/**
 * The list in `03-product-spec.md` §4.3, walked line by line.
 *
 * The corpus covers all of this and a great deal more, but the spec sentence is
 * the thing the founder signed off, so it is asked here in its own words: one
 * test per phrase, so a failure names the promise that broke.
 */
describe("what the spec says the redactor catches", () => {
  const mustBeMasked = (label: string, input: string) => {
    it(label, () => {
      const result = redact(input);
      expect(result.changed, `nothing was masked in "${input}"`).toBe(true);
      expect(findLeaks(result.text)).toEqual([]);
    });
  };

  mustBeMasked("phone numbers of seven to fifteen digits", "4123456");
  mustBeMasked("with spaces", "98765 43210");
  mustBeMasked("with dots", "98765.43210");
  mustBeMasked("with dashes", "98765-43210");
  mustBeMasked("with brackets", "(98765) 43210");
  mustBeMasked("a plus-country prefix", "+91 9876543210");
  mustBeMasked("the letter O used as a zero", "98765 4321O");
  mustBeMasked("digits spelled out in English", "nine eight seven six five four three two one zero");
  mustBeMasked("digits spelled out in Hindi", "nau aath saat chhe panch char teen do ek shunya");
  mustBeMasked("digits split across lines", "9\n8\n7\n6\n5\n4\n3\n2\n1\n0");
  mustBeMasked("Hindi numerals", "९८७६५४३२१०");
  mustBeMasked("Arabic-Indic numerals", "٩٨٧٦٥٤٣٢١٠");
  mustBeMasked("an ordinary email", "seller.test@example.com");
  mustBeMasked('an email using the "at" and "dot" trick', "seller at example dot com");
  mustBeMasked("a payment handle on a name", "kaif@upi");
  mustBeMasked("a ybl handle", "kaifrealty@ybl");
  mustBeMasked("an okaxis handle", "kaifrealty@okaxis");
  mustBeMasked("an oksbi handle", "kaifrealty@oksbi");
  mustBeMasked("a paytm handle", "kaifrealty@paytm");
  mustBeMasked("an ibl handle", "kaifrealty@ibl");
  mustBeMasked("an axl handle", "kaifrealty@axl");
  mustBeMasked("an apl handle", "kaifrealty@apl");
  mustBeMasked("a social handle", "@kaif_realty");
  mustBeMasked("an off-site invitation to insta", "insta: kaif_realty");
  mustBeMasked("an off-site invitation with ig", "ig: kaifrealty");
  mustBeMasked("an off-site invitation to telegram", "telegram @kaifrealty");
  mustBeMasked("a telegram short link", "t.me/kaifrealty");
  mustBeMasked("a whatsapp short link", "wa.me/919876543210");
  mustBeMasked("an off-site invitation to snap", "snap: kaif_realty");
  mustBeMasked("any web address", "https://example.com/flat");
  mustBeMasked("a bare web address", "example.com");
});

describe("the evasion corpus", () => {
  it("holds at least two hundred attempts", () => {
    expect(EVASION_CASES.length).toBeGreaterThanOrEqual(EVASION_CORPUS_MINIMUM);
    expect(RECORDED_PASS_RATE.cases).toBe(EVASION_CASES.length);
  });

  it("has no two cases with the same name", () => {
    const names = new Set(EVASION_CASES.map((entry) => entry.id));
    expect(names.size).toBe(EVASION_CASES.length);
  });

  it("catches every case the rules are supposed to catch", () => {
    const expected = EVASION_CASES.filter((entry) => entry.expect === "rules");
    const missed = expected.filter((entry) => !wasMasked(entry.input, { bluntNet: false }));

    expect(
      missed.map((entry) => `${entry.id} (${entry.trick})`),
      "these evasion attempts walked past the normalising rules",
    ).toEqual([]);
  });

  it("stops every case the blunt net is expected to stop", () => {
    const expected = EVASION_CASES.filter((entry) => entry.expect !== "known-gap");
    const missed = expected.filter((entry) => !wasMasked(entry.input));

    expect(
      missed.map((entry) => `${entry.id} (${entry.trick})`),
      "these evasion attempts reached the end with nothing masked",
    ).toEqual([]);
  });

  it("records the pass rate of the normalising rules on their own", async (ctx) => {
    const rate = passRate(EVASION_CASES, { bluntNet: false });
    const nowClosed = EVASION_CASES.filter(
      (entry) => entry.expect !== "rules" && wasMasked(entry.input, { bluntNet: false }),
    );

    await ctx.annotate(
      `normalising rules alone: ${asPercentage(rate)} of ${EVASION_CASES.length} attempts caught ` +
        `(recorded ${asPercentage(RECORDED_PASS_RATE.rules)})`,
    );
    if (nowClosed.length > 0) {
      await ctx.annotate(
        `good news — the rules now catch these too, move them to "rules" in the fixture: ` +
          nowClosed.map((entry) => entry.id).join(", "),
      );
    }

    // The rate may go up. It may never go down without somebody noticing.
    expect(rate).toBeGreaterThanOrEqual(RECORDED_PASS_RATE.rules);
  });

  it("records the pass rate of everything together", async (ctx) => {
    const rate = passRate(EVASION_CASES);
    const stillOpen = EVASION_CASES.filter(
      (entry) => entry.expect === "known-gap" && !wasMasked(entry.input),
    );

    await ctx.annotate(
      `rules plus the blunt net: ${asPercentage(rate)} of ${EVASION_CASES.length} attempts caught ` +
        `(recorded ${asPercentage(RECORDED_PASS_RATE.withBluntNet)}, ` +
        `${stillOpen.length} attempts nothing here can stop)`,
    );

    expect(rate).toBeGreaterThanOrEqual(RECORDED_PASS_RATE.withBluntNet);
    expect(stillOpen.length).toBeLessThanOrEqual(RECORDED_PASS_RATE.knownGaps);
  });
});

describe("nothing readable survives (security test 7, asked here)", () => {
  it("leaves no phone number, at-sign or web address in any redacted message", () => {
    const survivors = casesThatSurviveRedaction(
      (text) => redact(text).text,
      EVASION_CASES.map((entry) => entry.input),
    );

    expect(
      survivors.map((failure) => `${failure.input} → ${describeLeaks(failure.leaks)}`),
      "the security harness found something readable in the redactor's own output",
    ).toEqual([]);
  });

  it("agrees with its own check: a redacted message has no leaks left in it", () => {
    for (const entry of EVASION_CASES) {
      const output = redact(entry.input).text;
      expect(findLeaks(output), `${entry.id} left something behind`).toEqual([]);
    }
  });

  it("never writes a chip that trips the net itself", () => {
    const result = redact("9876543210 seller@example.com example.com @kaif_realty");
    expect(findContactLeaksInText(result.text)).toEqual([]);
    expect(result.text).not.toContain("@");
  });

  it("still masks when the same trick arrives many times in one message", () => {
    const message = Array.from({ length: 20 }, () => "9876543210").join(" then ");
    expect(findLeaks(redact(message).text)).toEqual([]);
  });
});

describe("ordinary talk comes through untouched", () => {
  it("leaves prices, room counts, dates and times alone", () => {
    const overMasked = CLEAN_CASES.filter((entry) => redact(entry.input).changed).map(
      (entry) => `${entry.why}: ${entry.input}`,
    );

    expect(overMasked, "the redactor has become too keen").toEqual([]);
  });

  it("says nothing changed when nothing changed", () => {
    const result = redact("Is the flat still available?");
    expect(result.changed).toBe(false);
    expect(result.text).toBe("Is the flat still available?");
  });
});

describe("the same redactor runs on listing text at publish", () => {
  it("masks a number typed into a description", () => {
    const description =
      "Bright 2 BHK near the metro, 1200 sq ft, no brokerage. Owner 9876543210.";
    const result = redactListingText(description);

    expect(result.changed).toBe(true);
    expect(result.text).toContain("no brokerage");
    expect(result.text).not.toContain("9876543210");
  });

  it("names the exact phrase, so the posting checks can show it to the owner", () => {
    const result = redactListingText("Write to owner.test@example.com for photos");
    expect(result.redactions[0]?.value).toBe("owner.test@example.com");
  });

  it("answers a plain yes or no for the posting checks", () => {
    expect(containsContactDetails("Call 9876543210")).toBe(true);
    expect(containsContactDetails("Bright 2 BHK near the metro")).toBe(false);
  });

  it("gives the same answer as the chat path, because it is the same code", () => {
    const message = "insta: kaif_realty or 9876543210";
    expect(redactListingText(message).text).toBe(redact(message).text);
  });
});

describe("the blunt net is written down ready for send_message()", () => {
  it("names the three shapes, in the order they run", () => {
    expect(BLUNT_NET_SPEC.order).toEqual(["at-sign", "web-address", "digit-run"]);
    expect(BLUNT_NET_SPEC.rules.map((rule) => rule.name)).toEqual([
      "at-sign",
      "web-address",
      "digit-run",
    ]);
  });

  it("hands over patterns that really work, not a description of them", () => {
    for (const rule of BLUNT_NET_SPEC.rules) {
      expect(rule.plainEnglish.length).toBeGreaterThan(20);
      expect(() => new RegExp(rule.source, rule.flags)).not.toThrow();
    }
  });

  it("catches seven digits, any at-sign and anything address-shaped", () => {
    expect(findLeaks("4123456").map((leak) => leak.kind)).toEqual(["phone-number"]);
    expect(findLeaks("kaif@zzzz").map((leak) => leak.kind)).toEqual(["email"]);
    expect(findLeaks("myflats.in").map((leak) => leak.kind)).toEqual(["web-address"]);
    expect(findLeaks("only six digits: 412345")).toEqual([]);
  });

  it("has a plain sentence to show the sender for every kind", () => {
    for (const notice of Object.values(REDACTION_NOTICE)) {
      expect(notice.length).toBeGreaterThan(40);
      expect(notice).not.toMatch(/\d/);
    }
  });
});

describe("awkward input does not break it", () => {
  /**
   * A guard against the classic pattern-matching trap: a message built to make
   * a pattern try every combination of itself and never finish. The test's own
   * time limit is the assertion — if one of these ever starts crawling, this
   * file stops the pipeline rather than a real person stopping the site.
   */
  it("copes with a long line of full stops after an at-sign", () => {
    const awkward = `a@${"a.".repeat(400)}!`;
    expect(findLeaks(redact(awkward).text)).toEqual([]);
  });

  it("copes with a long line of digits and brackets", () => {
    const awkward = "(9 8)".repeat(400);
    expect(findLeaks(redact(awkward).text)).toEqual([]);
  });

  it("copes with the longest message chat allows", () => {
    const long = `${"The flat is bright and quiet. ".repeat(66)} call 9876543210`;
    const result = redact(long);

    expect(result.changed).toBe(true);
    expect(result.text).toContain("The flat is bright and quiet.");
    expect(findLeaks(result.text)).toEqual([]);
  });

  it("copes with nothing but separators", () => {
    expect(redact("... --- ... --- ...").changed).toBe(false);
  });

  it("copes with an emoji-only message", () => {
    expect(redact("\u{1F642}\u{1F3E0}\u{1F511}").changed).toBe(false);
  });
});
