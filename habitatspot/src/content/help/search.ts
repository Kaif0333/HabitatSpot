import type { HelpAnswer } from "./types";

/**
 * The one matcher the help-centre search box uses.
 *
 * Plain English, because a founder may read this:
 *
 *  · The whole help centre is already on the page when it arrives. The search
 *    box does not ask a server anything — it hides the answers that do not
 *    match what has been typed, which is why it feels instant and why it still
 *    works on a slow connection.
 *  · Matching is deliberately dumb, and that is a feature. Everything is
 *    lower-cased, every mark of punctuation becomes a space, and each word
 *    typed has to appear somewhere. "owner-declared", "Owner declared" and
 *    "owner  DECLARED" are the same search.
 *  · A part-word counts. Somebody halfway through typing "depos" sees the
 *    deposit answers, which is the point of filtering as you type.
 *  · Two words mean both words. Typing "job fee" narrows; it does not widen.
 *
 * The same functions run in the test file, so what the tests prove about
 * searching is what the page actually does.
 */

/** Lower case, punctuation flattened to single spaces. Both sides get this. */
function flatten(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** The words somebody typed, ready to match. Empty when they typed nothing. */
export function helpQueryTerms(query: string): readonly string[] {
  const flat = flatten(query);
  return flat.length === 0 ? [] : flat.split(" ");
}

/**
 * The text one answer is searched against: the question, the one-sentence
 * answer, and the other words people type when they mean this question.
 *
 * Those extra words — "advance", "token", "upfront" for a deposit — are matched
 * and never printed. They are in the content file precisely so that the search
 * can be generous without the page being stuffed with words for a machine.
 */
export function helpHaystack(answer: HelpAnswer): string {
  return flatten(
    [answer.question, answer.summary, ...(answer.points ?? []), ...answer.keywords].join(" "),
  );
}

/** True when every word typed appears in this answer's searchable text. */
export function matchesHelpTerms(haystack: string, terms: readonly string[]): boolean {
  return terms.every((term) => haystack.includes(term));
}
