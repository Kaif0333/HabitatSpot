import type { Route } from "next";

import type { Mode } from "@/lib/mode";
import type { ReportCategory } from "@/server/db/types";

/**
 * The shape of one help-centre answer.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * The rule this file exists to keep: NO ANSWER IS INVENTED TO FILL A GRID.
 *
 * Plain English, because a founder may read this. A help centre is the easiest
 * page on a website to pad out. Twelve questions per section looks thorough, so
 * somebody writes twelve, and eight of them are questions nobody has ever asked.
 * The reader then has to wade through the eight to find the one.
 *
 * So every answer here carries a `sources` list, and the list may only point at
 * something that already exists in the product:
 *
 *   · a rule    — a line in the product rules that a person will bump into;
 *   · a reason  — one of the reasons on the report form, which is by definition
 *                 something people report, so it is something people ask about;
 *   · a clock   — one of the promises the grievance desk makes about timing;
 *   · a case    — a row in the edge-case register, each of which is a real
 *                 situation somebody will land in.
 *
 * The unit tests beside this folder check that every answer has at least one
 * source, that a reason source names a reason that really is on the report
 * form, and that a clock source names a clock the site really keeps. An answer
 * with nothing behind it cannot be added quietly.
 *
 * A section with four answers is finished if there are only four real questions
 * in it. Fewer than six is fine. Fewer than six is usually honest.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/** The four clocks the grievance desk runs on, by name. */
export type HelpClockId = "standard" | "impersonation" | "urgent" | "lawful-order";

/** Where an answer came from. Recorded in the code, not printed on the page. */
export type HelpSource =
  /** A rule in the product specification that a reader will meet in real life. */
  | { readonly kind: "rule"; readonly where: string }
  /** One of the reasons on the report form. */
  | { readonly kind: "reason"; readonly category: ReportCategory; readonly where: string }
  /** One of the timing promises the grievance desk makes. */
  | { readonly kind: "clock"; readonly clock: HelpClockId; readonly where: string }
  /** A row in the edge-case register — a situation somebody will land in. */
  | { readonly kind: "case"; readonly where: string };

/** A link out of an answer, to the page that says more. */
export type HelpLink = {
  readonly label: string;
  readonly href: Route;
};

/** One question and its answer. */
export type HelpAnswer = {
  /** The last piece of its own address: `/help/{slug}`. */
  readonly slug: string;
  /** The question, written the way somebody would actually ask it. */
  readonly question: string;
  /**
   * One sentence that answers it. Used on its own page as the description a
   * search engine prints under the blue link, so it has to stand alone.
   */
  readonly summary: string;
  /** The answer itself, one string per paragraph. */
  readonly answer: readonly string[];
  /** A short list, where the answer is genuinely a list. Rare on purpose. */
  readonly points?: readonly string[];
  /**
   * The other words somebody types when they mean this question — "advance",
   * "token", "upfront" for a deposit. They are matched by the search box but
   * never printed, so the page is not stuffed with words for a machine.
   */
  readonly keywords: readonly string[];
  /** Shown in the short "start here" list at the top of the help centre. */
  readonly popular?: boolean;
  /** Where to go next. */
  readonly seeAlso?: readonly HelpLink[];
  /** Where this answer came from. At least one, always. */
  readonly sources: readonly HelpSource[];
};

/** The five parts of the help centre: the three modes, then account and payments. */
export type HelpSectionId = "stay" | "buy" | "jobs" | "account" | "payments";

/** One part of the help centre. */
export type HelpSection = {
  readonly id: HelpSectionId;
  /** The heading. */
  readonly title: string;
  /** One line under the heading saying what is in this part. */
  readonly blurb: string;
  /** The mode this part belongs to, for the three that have one. */
  readonly mode?: Mode;
  readonly answers: readonly HelpAnswer[];
};
