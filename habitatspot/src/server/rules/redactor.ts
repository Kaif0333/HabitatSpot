/**
 * The redactor — the one place a contact detail is taken out of somebody's words.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * Plain English, because this file decides whether the company has a business.
 *
 * HabitatSpot earns its money in one way: an owner and a seeker talk here, on
 * the site, and the phone number stays hidden until the owner pays to unlock
 * it. Everything else — the pages, the search, the pictures — is in service of
 * that one moment. So this file has one job: read what a person typed and hand
 * back the same words with every phone number, email address, payment handle,
 * social handle and web address replaced by a locked chip, plus a separate list
 * of the real values so they can be stored where nobody can read them
 * (`message_secret`, the table with no read rule at all).
 *
 * It is a **pure function**. It reads no database, no clock, no settings and no
 * network. The same words in always give the same words out, on a laptop, in
 * the pipeline and inside the database function. That is what makes it testable
 * against a corpus of two hundred and fifty evasion attempts, and it is why
 * this ticket was built in stage S0, months before chat exists.
 *
 * It runs in two places and they are deliberately the same code:
 *   · `send_message()` — every message, before it is stored (product spec §4.3)
 *   · publishing a listing — the same trick typed into a description
 *     (`redactListingText`, product spec edge case 21)
 *
 * ── How it works, in four steps ──────────────────────────────────────────────
 *
 *   1 · **Normalise, and remember where everything came from.** Devanagari and
 *       Arabic-Indic numerals become ordinary digits, look-alike letters become
 *       ordinary letters, invisible characters are dropped, spelled-out digits
 *       in English and Hindi ("nine eight", "nau aath") become digits, and the
 *       "at" and "dot" tricks become marks we can match. Every character we
 *       produce remembers which characters of the original it came from, so a
 *       match found in the tidied-up copy can be masked in the real text.
 *
 *   2 · **Match** on the tidy copy: phone numbers (including the letter O used
 *       as a zero and digits split over several lines), emails, payment
 *       handles, social handles and off-site invitations, and any web address.
 *
 *   3 · **The blunt net.** A second, deliberately stupid pass over the original
 *       words: any run of seven or more digits, anything with an at-sign in it,
 *       anything shaped like a web address. It can only ever mask *more*, never
 *       less, which is the correct direction for a guard. It is written here in
 *       one place so `send_message()` can mirror it exactly (see
 *       `BLUNT_NET_SPEC` at the bottom).
 *
 *   4 · **Rebuild** the message once, with a chip where each match was, and
 *       return the real values alongside it.
 *
 * ── What we promise, and what we do not ──────────────────────────────────────
 *
 * The product spec promises "about 90 % blocked" and nothing more. On our own
 * corpus of two hundred and fifty attempts it is a little better than that, and
 * the measured number is written down beside the cases that produced it in
 * `tests/fixtures/evasion.ts`. Somebody determined — breaking a number up with
 * ordinary words, or describing an address instead of writing it — still gets
 * through, and the answer to that is a low unlock price and the evasion ladder
 * (a warning after three masked messages, then a halved daily cap, then the
 * review queue), never a claim that this is perfect. Nothing in the interface
 * ever says the masking cannot be beaten. When a new trick is found it is added
 * to the corpus first, and the recorded pass rate moves with it.
 *
 * The other direction matters too: this thing sometimes masks something
 * innocent. A date written "12.03.2024" joins into eight digits and becomes a
 * chip. That is the trade we chose, out loud: masking a date is an annoyance,
 * leaking a phone number is the business.
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ─────────────────────────────────────────────────────────────────────────────
// 1 · What goes in and what comes out
// ─────────────────────────────────────────────────────────────────────────────

/** The five things we take out of somebody's words. */
export type RedactionKind =
  | "phone-number"
  | "email"
  | "payment-handle"
  | "social-handle"
  | "web-address";

/** Which layer caught it. Useful for measuring, and for the evasion ladder. */
export type CaughtBy =
  /** The normalising rules: the clever layer that reads through the trick. */
  | "rules"
  /** The blunt net: seven digits, an at-sign, an address shape. */
  | "blunt-net"
  /** The last sweep over our own output. Expected never to fire. */
  | "final-sweep";

/**
 * One thing taken out, and where it was.
 *
 * `start` and `end` are positions in the text that went in, so the real value
 * can be stored beside the message and put back on the screen in the right
 * place when somebody pays to unlock it. (`final-sweep` findings carry -1: by
 * then we are looking at our own output, not at what the person typed.)
 */
export type Redaction = {
  /** 1, 2, 3 … in reading order. The chip on screen carries the same number. */
  readonly index: number;
  readonly kind: RedactionKind;
  /** The real text, exactly as it was written. This never leaves the secrets table. */
  readonly value: string;
  readonly start: number;
  readonly end: number;
  readonly caughtBy: CaughtBy;
};

/** What the redactor hands back. */
export type RedactionResult = {
  /** Safe to store, safe to show, safe to put in a page. */
  readonly text: string;
  /** The real values, in reading order. These go to `message_secret`. */
  readonly redactions: readonly Redaction[];
  /** Did anything change? The sender is told politely when this is true. */
  readonly changed: boolean;
};

export type RedactOptions = {
  /**
   * Run the blunt net as well as the rules. On by default, and there is no
   * good reason to switch it off outside a test that wants to measure how much
   * the clever layer catches on its own.
   */
  readonly bluntNet?: boolean;
};

// ─────────────────────────────────────────────────────────────────────────────
// 2 · The chip
// ─────────────────────────────────────────────────────────────────────────────

/**
 * What is stored in place of a contact detail.
 *
 * On screen this is drawn as five raised blank bars (`MaskedContactChip`), so
 * there are no real characters anywhere in the page source to sharpen up. In
 * the database it is this plain, readable marker, so a person looking at a row
 * can see what happened without a decoder ring.
 *
 * Three things it must never contain, because the security harness treats all
 * three as a leak wherever it finds them: a run of digits, an at-sign, and a
 * full stop followed by something that looks like a web address ending.
 */
const CHIP_LABEL: Record<RedactionKind, string> = {
  "phone-number": "phone number",
  email: "email",
  "payment-handle": "payment handle",
  "social-handle": "social handle",
  "web-address": "web address",
};

function chipFor(kind: RedactionKind, index: number): string {
  return `[[hidden ${CHIP_LABEL[kind]} ${index}]]`;
}

/**
 * Finds the chips in a stored message, for the chat bubble that draws them.
 *
 * A fresh pattern is handed out each time on purpose: a shared pattern with the
 * "find them all" flag remembers where it got to, and the second caller then
 * quietly misses the first chip.
 */
export function chipPattern(): RegExp {
  return /\[\[hidden (phone number|email|payment handle|social handle|web address) (\d+)\]\]/g;
}

/**
 * Stops somebody typing a chip of their own.
 *
 * Without this, a sender could paste "[[hidden phone number 1]]" and shift
 * every real chip's number by one, which would put the wrong value behind the
 * wrong bar after an unlock. The replacement is exactly the same length as what
 * it replaces, so every position in the rest of the message stays where it was.
 */
function neutraliseForgedChips(text: string): string {
  return text.replace(chipPattern(), (whole) => `((${whole.slice(2, -2)}))`);
}

// ─────────────────────────────────────────────────────────────────────────────
// 3 · Normalising: reading through the trick
// ─────────────────────────────────────────────────────────────────────────────

/**
 * One character of the tidied-up copy, remembering the piece of the original it
 * came from. Always exactly one unit long, so a position in the tidy copy is
 * always a position in this list.
 */
type Cell = { readonly ch: string; readonly start: number; readonly end: number };

/** Two private marks, standing for the words "at" and "dot" where they were typed. */
const AT_MARK = "\u0001";
const DOT_MARK = "\u0002";

/**
 * Characters that carry no meaning and are only ever used to break a pattern
 * up: zero-width spaces, the soft hyphen, direction marks, accents typed on
 * their own, and the control codes. Dropped before anything is matched.
 */
const DROPPED =
  /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u00ad\u0300-\u036f\u034f\u200b-\u200f\u2028\u2029\u202a-\u202e\u2060-\u2064\u206a-\u206f\ufe00-\ufe0f\ufeff\ufff9-\ufffb]/;

/** Numeral scripts we fold to ordinary digits. Each entry is that script's zero. */
const NUMERAL_SCRIPT_ZEROS = [
  0x0660, // Arabic-Indic
  0x06f0, // Extended Arabic-Indic (Persian, Urdu)
  0x0966, // Devanagari
  0x09e6, // Bengali
  0x0a66, // Gurmukhi
  0x0ae6, // Gujarati
  0x0b66, // Odia
  0x0be6, // Tamil
  0x0c66, // Telugu
  0x0ce6, // Kannada
  0x0d66, // Malayalam
  0x0e50, // Thai
  0x0ed0, // Lao
  0x0f20, // Tibetan
  0x1040, // Burmese
  0x17e0, // Khmer
  0xff10, // Full-width
];

/** Letters from other alphabets that are drawn the same as ours. */
const LOOK_ALIKE_LETTERS: ReadonlyArray<readonly [string, string]> = [
  ["а", "a"], ["е", "e"], ["о", "o"], ["р", "p"], ["с", "c"], ["у", "y"],
  ["х", "x"], ["к", "k"], ["м", "m"], ["т", "t"], ["в", "b"], ["н", "h"],
  ["і", "i"], ["ј", "j"], ["ѕ", "s"], ["ԁ", "d"], ["ԛ", "q"], ["ԝ", "w"],
  ["α", "a"], ["β", "b"], ["ε", "e"], ["ι", "i"], ["κ", "k"], ["ν", "v"],
  ["ο", "o"], ["ρ", "p"], ["τ", "t"], ["υ", "u"], ["χ", "x"], ["ϲ", "c"],
  ["ᴏ", "o"], ["ⅰ", "i"], ["ⅼ", "l"], ["ᴑ", "o"], ["ø", "o"], ["ǀ", "l"],
  // Full-width and small-form punctuation, so "ｓｅｌｌｅｒ＠ｇｍａｉｌ．ｃｏｍ" reads
  // as an ordinary address.
  ["＠", "@"], ["﹫", "@"], ["．", "."], ["。", "."], ["／", "/"],
  ["－", "-"], ["＋", "+"], ["＿", "_"], ["：", ":"],
];

/** The whole folding table, built once. */
const FOLD: ReadonlyMap<string, string> = (() => {
  const table = new Map<string, string>();
  for (const zero of NUMERAL_SCRIPT_ZEROS) {
    for (let digit = 0; digit <= 9; digit += 1) {
      table.set(String.fromCodePoint(zero + digit), String(digit));
    }
  }
  for (let step = 0; step < 26; step += 1) {
    const lower = String.fromCodePoint(0xff41 + step);
    const upper = String.fromCodePoint(0xff21 + step);
    const plain = String.fromCharCode(97 + step);
    table.set(lower, plain);
    table.set(upper, plain);
  }
  for (const [from, to] of LOOK_ALIKE_LETTERS) table.set(from, to);
  return table;
})();

/**
 * Digits spelled out as words, in English and in Hindi — both romanised and in
 * Devanagari. "nine eight seven" and "nau aath saat" are the same number.
 *
 * Yes, this maps some ordinary English words: "no" is nine in Hindi, "do" is
 * two. On its own that is harmless — a converted word only matters when it sits
 * inside a run of seven or more digits, and "do you want to see it" never is.
 */
const NUMBER_WORDS: ReadonlyMap<string, string> = new Map([
  ["zero", "0"], ["oh", "0"], ["nought", "0"], ["naught", "0"], ["zilch", "0"],
  ["one", "1"], ["two", "2"], ["three", "3"], ["four", "4"], ["five", "5"],
  ["six", "6"], ["seven", "7"], ["eight", "8"], ["nine", "9"], ["niner", "9"],
  // Hindi, written in our alphabet.
  ["shunya", "0"], ["sunya", "0"], ["sifar", "0"],
  ["ek", "1"], ["ik", "1"],
  ["do", "2"], ["teen", "3"], ["tin", "3"],
  ["char", "4"], ["chaar", "4"],
  ["panch", "5"], ["paanch", "5"], ["paach", "5"],
  ["che", "6"], ["chhe", "6"], ["chah", "6"], ["chhah", "6"], ["chey", "6"],
  ["saat", "7"], ["sat", "7"],
  ["aath", "8"], ["aat", "8"], ["ath", "8"],
  ["nau", "9"], ["no", "9"], ["nao", "9"],
  // Hindi, in its own script.
  ["शून्य", "0"], ["एक", "1"], ["दो", "2"], ["तीन", "3"], ["चार", "4"],
  ["पांच", "5"], ["पाँच", "5"], ["छह", "6"], ["छे", "6"], ["सात", "7"],
  ["आठ", "8"], ["नौ", "9"],
]);

/** Ways of writing an at-sign in words. */
const AT_WORDS = new Set(["at", "att", "atthe", "attherate", "ate", "adt"]);

/** Ways of writing a full stop in words. */
const DOT_WORDS = new Set(["dot", "dott", "daat", "punto", "period", "point"]);

/** Word shapes we rewrite: our own alphabet, or Devanagari. */
const WORD_SHAPE = /[a-z]+|[ऀ-ॿ]+/g;

/** "double nine" and "triple seven", once the words are already digits. */
const REPEATED_DIGIT = /\b(double|dubble|dbl|triple|tripple)[\s\-.]*([0-9])/g;

/** Turns the original into a tidy copy, one cell per character. */
function foldToCells(source: string): Cell[] {
  const cells: Cell[] = [];
  let at = 0;
  while (at < source.length) {
    const code = source.codePointAt(at);
    if (code === undefined) break;
    const original = String.fromCodePoint(code);
    const start = at;
    const end = at + original.length;
    at = end;
    if (DROPPED.test(original)) continue;
    const folded = FOLD.get(original) ?? original.toLowerCase();
    for (let step = 0; step < folded.length; step += 1) {
      cells.push({ ch: folded[step], start, end });
    }
  }
  return cells;
}

/**
 * Rewrites the tidy copy with a pattern, keeping every new character pointed at
 * the piece of the original it stands for. Returning null leaves a match alone.
 */
function rewriteCells(
  cells: readonly Cell[],
  pattern: RegExp,
  replace: (match: RegExpExecArray) => string | null,
): Cell[] {
  const text = cells.map((cell) => cell.ch).join("");
  const scan = new RegExp(pattern.source, pattern.flags);
  const out: Cell[] = [];
  let cursor = 0;
  let match = scan.exec(text);
  while (match !== null) {
    if (match[0].length === 0) {
      scan.lastIndex += 1;
      match = scan.exec(text);
      continue;
    }
    const replacement = replace(match);
    if (replacement !== null && match.index >= cursor) {
      for (let step = cursor; step < match.index; step += 1) out.push(cells[step]);
      const start = cells[match.index].start;
      const end = cells[match.index + match[0].length - 1].end;
      for (let step = 0; step < replacement.length; step += 1) {
        out.push({ ch: replacement[step], start, end });
      }
      cursor = match.index + match[0].length;
    }
    match = scan.exec(text);
  }
  for (let step = cursor; step < cells.length; step += 1) out.push(cells[step]);
  return out;
}

/** The tidy copy of a message, and the map back to the words that were typed. */
type Normalised = { readonly text: string; readonly cells: readonly Cell[] };

function normalise(source: string): Normalised {
  let cells = foldToCells(source);
  cells = rewriteCells(cells, WORD_SHAPE, (match) => {
    const word = match[0];
    const digit = NUMBER_WORDS.get(word);
    if (digit !== undefined) return digit;
    if (AT_WORDS.has(word)) return AT_MARK;
    if (DOT_WORDS.has(word)) return DOT_MARK;
    return null;
  });
  cells = rewriteCells(cells, REPEATED_DIGIT, (match) =>
    match[2].repeat(match[1].startsWith("t") ? 3 : 2),
  );
  return { text: cells.map((cell) => cell.ch).join(""), cells };
}

// ─────────────────────────────────────────────────────────────────────────────
// 4 · The rules: what a contact detail looks like once the trick is undone
// ─────────────────────────────────────────────────────────────────────────────

/**
 * One thing found, and where it sits in the text that was handed in.
 *
 * Exported because `findLeaks` hands these back, and both `send_message()`'s
 * author and the security tests want to be able to name the shape.
 */
export type ContactSpan = {
  readonly start: number;
  readonly end: number;
  readonly kind: RedactionKind;
  readonly caughtBy: CaughtBy;
};

/**
 * Letters people use in place of a digit. Only ever read inside a run that is
 * already mostly digits — otherwise "o" in "room" would be a zero and half the
 * dictionary would be a phone number.
 *
 * Three obvious ones are deliberately missing: "a" for 4, "e" for 3 and "t" for
 * 7. With them in, the sentence "rooms from 8000 to 12000 a month" reads as one
 * eleven-digit run, because "to" is two of them, and a rent range is the single
 * most common thing anybody types here. Losing three rare substitutions is a
 * better trade than masking every price range on the site.
 */
const LETTERS_AS_DIGITS: ReadonlyMap<string, string> = new Map([
  ["o", "0"], ["l", "1"], ["i", "1"], ["z", "2"],
  ["s", "5"], ["b", "8"], ["g", "9"], ["q", "9"],
]);

/**
 * What may sit between two halves of a phone number and still be one number.
 *
 * The rule in one sentence: **punctuation joins, letters break.** Spaces, line
 * breaks, dots, dashes, brackets, slashes, plus signs, currency marks, arrows
 * and even an emoji are all treated as nothing at all, so "98765-43210",
 * "98765 43210" and a number typed one digit per line are the same number. A
 * letter — in our alphabet or any other — ends the run, so "302, Block C" and
 * "2 rooms 3 floors" stay whole.
 */
const SEPARATOR =
  /[\s\u0021-\u002f\u003a-\u0040\u005b-\u0060\u007b-\u007e\u00a0-\u00a9\u00ab-\u00b9\u00bb-\u00bf\u2000-\u206f\u20a0-\u20bf\u2100-\u2bff\ud800-\udfff\ufe30-\ufe4f\uff01-\uff0f\uff1a-\uff20\uff3b-\uff65]/;
const ASCII_ALNUM = /[0-9a-z]/;
const REAL_DIGIT = /[0-9]/;

/** A number written the way money is written, which is not a phone number. */
const GROUPED_NUMBER = /^\+?[0-9]{1,3}(?:,[0-9]{2,3})+$/;

type Chunk = { readonly text: string; readonly start: number; readonly end: number };
type Piece = { readonly kind: "chunk" | "separator" | "other" } & Chunk;

/** Splits the tidy copy into words-or-numbers, separators, and everything else. */
function splitIntoPieces(text: string): Piece[] {
  const pieces: Piece[] = [];
  let at = 0;
  while (at < text.length) {
    const kind: Piece["kind"] = ASCII_ALNUM.test(text[at])
      ? "chunk"
      : SEPARATOR.test(text[at])
        ? "separator"
        : "other";
    let end = at + 1;
    while (end < text.length) {
      const next = ASCII_ALNUM.test(text[end])
        ? "chunk"
        : SEPARATOR.test(text[end])
          ? "separator"
          : "other";
      if (next !== kind) break;
      end += 1;
    }
    pieces.push({ kind, text: text.slice(at, end), start: at, end });
    at = end;
  }
  return pieces;
}

/** Could this word-or-number be part of a phone number? */
function isDigitish(text: string): boolean {
  for (const ch of text) {
    if (!REAL_DIGIT.test(ch) && !LETTERS_AS_DIGITS.has(ch)) return false;
  }
  return true;
}

function countRealDigits(text: string): number {
  let total = 0;
  for (const ch of text) if (REAL_DIGIT.test(ch)) total += 1;
  return total;
}

/**
 * Phone numbers: seven digits or more, however they were broken up.
 *
 * Spaces, dots, dashes, brackets, plus signs and line breaks all count as
 * nothing at all, which is what catches a number split over several lines. A
 * word made only of look-alike letters ("OO" for "00") is allowed in the middle
 * of a run but never at either end, and the run has to be mostly real digits —
 * at least four of them, and at least half — so "5 bags 6 goats 7 tables 8" is
 * left alone while "98765 4321O" is not.
 */
function findPhoneNumbers(source: string, tidy: Normalised): ContactSpan[] {
  const pieces = splitIntoPieces(tidy.text);
  const found: ContactSpan[] = [];
  let at = 0;

  while (at < pieces.length) {
    const piece = pieces[at];
    if (piece.kind !== "chunk" || !isDigitish(piece.text)) {
      at += 1;
      continue;
    }

    // Walk forward while the run is still digits and separators.
    let last = at;
    let cursor = at;
    while (cursor < pieces.length) {
      const next = pieces[cursor];
      if (next.kind === "separator") {
        cursor += 1;
        continue;
      }
      if (next.kind === "chunk" && isDigitish(next.text)) {
        last = cursor;
        cursor += 1;
        continue;
      }
      break;
    }

    // Trim back to the outermost chunks that hold a real digit.
    let first = at;
    while (first <= last && countRealDigits(pieces[first].text) === 0) first += 1;
    let final = last;
    while (final >= first && countRealDigits(pieces[final].text) === 0) final -= 1;

    if (first <= final) {
      let total = 0;
      let real = 0;
      for (let step = first; step <= final; step += 1) {
        if (pieces[step].kind !== "chunk") continue;
        total += pieces[step].text.length;
        real += countRealDigits(pieces[step].text);
      }

      let start = tidy.cells[pieces[first].start].start;
      const end = tidy.cells[pieces[final].end - 1].end;
      if (start > 0 && source[start - 1] === "+") start -= 1;

      const written = source.slice(start, end).replace(/\s+/g, "");
      const looksLikeMoney = GROUPED_NUMBER.test(written);

      if (total >= 7 && real >= 4 && real * 2 >= total && !looksLikeMoney) {
        found.push({ start, end, kind: "phone-number", caughtBy: "rules" });
      }
    }

    at = last + 1;
  }

  return found;
}

// ── The address-shaped rules ─────────────────────────────────────────────────

/**
 * Endings that make something a web address. The first thirteen are exactly the
 * list the security harness uses, so the two can never disagree about what a
 * link is; the rest are added here because they can only ever mask more.
 */
const ADDRESS_ENDINGS =
  "com|net|org|in|io|co|me|link|gg|xyz|app|site|page|" +
  "info|biz|dev|tech|online|store|shop|live|club|fun|pro|ai|tv|cc|ly|gl|" +
  "uk|us|ru|de|fr|es|nl|pk|bd|lk|np|ae|sg|au|ca|nz|za|ph|id|vn|th|cn|jp|kr|" +
  "tr|br|mx|edu|gov";

/** The banks and wallets a payment handle ends with (product spec §4.3). */
const PAYMENT_SUFFIXES =
  "ybl|okaxis|oksbi|okhdfcbank|okicici|okbizaxis|paytm|ptyes|ptaxis|ptsbi|" +
  "pthdfc|ibl|axl|apl|upi|axisb|axisbank|hdfcbank|icici|sbi|kotak|indus|" +
  "idfcbank|idfcfirst|federal|fbl|yesg|yespay|abfspay|cnrb|barodampay|rbl|" +
  "kbl|uco|utbi|allbank|psb|purz|naviaxis|timecosmos|waaxis|waicici|" +
  "wahdfcbank|wasbi|superyes|yapl|jupiteraxis|freecharge|airtel|jio|pockets|" +
  "dbs|cboi|mahb|jkb|kaypay|sib|slice|fam|niyoicici|omni|rapl|payzapp|" +
  "googlepay|gpay|phonepe|amazonpay|mobikwik";

/**
 * The brackets, spaces, dashes and stars people wrap the words "at" and "dot"
 * in: "seller (at) example (dot) com", "seller -at- example -dot- com".
 */
const DRESSING_LEFT = "[\\s([{<*_\\-]{0,3}";
const DRESSING_RIGHT = "[\\s)\\]}>*_\\-]{0,3}";

/** An at-sign, or the word "at" with a little room around it. */
const AT_PART = `(?:@|${DRESSING_LEFT}${AT_MARK}${DRESSING_RIGHT})`;
/** A full stop, or the word "dot" with a little room around it. */
const DOT_PART = `(?:\\.|${DRESSING_LEFT}${DOT_MARK}${DRESSING_RIGHT})`;

/** name@bank — a UPI handle. Checked before email, because it has no ending. */
const PAYMENT_HANDLE = new RegExp(
  `[a-z0-9][a-z0-9._\\-]{0,63}${AT_PART}(?:${PAYMENT_SUFFIXES})\\b`,
  "g",
);

/** A bare @bank, for somebody who only wrote the second half. */
const BARE_PAYMENT_HANDLE = new RegExp(`@(?:${PAYMENT_SUFFIXES})\\b`, "g");

/**
 * A full stop with room to breathe. Only ever used after an at-sign has already
 * been found, which is why the spaces are safe here and not in the plain
 * web-address rule: "seller@example . com" is an address, "the place . in the
 * corner" is a sentence, and the at-sign is what tells them apart.
 */
const DOT_PART_LOOSE = `(?:\\s{0,3}\\.\\s{0,3}|${DRESSING_LEFT}${DOT_MARK}${DRESSING_RIGHT})`;

/** name@somewhere.something — including "name at gmail dot com". */
const EMAIL = new RegExp(
  `[a-z0-9][a-z0-9._%+_\\-]{0,63}${AT_PART}` +
    `[a-z0-9](?:[a-z0-9\\-]{0,61})(?:${DOT_PART_LOOSE}[a-z0-9\\-]{1,61})*` +
    `${DOT_PART_LOOSE}(?:${ADDRESS_ENDINGS})\\b`,
  "g",
);

/**
 * Any at-sign with word characters beside it — "kaif@zzzz", "seller@", an
 * ending nobody has heard of.
 *
 * This is a rule and not only a blunt-net catch: an at-sign typed in the middle
 * of a message is a contact detail almost every time, and there is no polite
 * use for one on a site where nobody needs an address to talk. It is written
 * for a **real** at-sign only, never for the word "at" — otherwise "meet me at
 * home" would come back with a chip in it.
 */
const ANY_AT_SIGN = /[a-z0-9._%+\-]+@[a-z0-9._%+\-]*|@[a-z0-9._%+\-]+/g;

/** Any web address: with a scheme, with "www", or the bare "something.com". */
const WEB_ADDRESS = new RegExp(
  `(?:https?:\\/\\/|www${DOT_PART})\\S{2,}` +
    `|\\b[a-z0-9][a-z0-9\\-]{1,61}(?:${DOT_PART}[a-z0-9\\-]{1,61})*` +
    `${DOT_PART}(?:${ADDRESS_ENDINGS})\\b(?:\\/\\S*)?` +
    `|\\b[a-z0-9][a-z0-9\\-]{0,61}${DOT_PART}(?:me|ly|gl|to|gg|cc|be|st|sh)\\/\\S+` +
    // "example . com", with real spaces around a real full stop. Only for the
    // longer endings: allowing it for the two-letter ones would swallow "it .
    // in fact" and half the sentences that end a line.
    `|\\b[a-z0-9][a-z0-9\\-]{2,61}\\s{1,3}\\.\\s{1,3}` +
    `(?:com|net|org|info|site|shop|store|link|page|app|dev|online|live|club|xyz|tech)\\b`,
  "g",
);

/** An @handle, the way a social account is written. */
const SOCIAL_AT_HANDLE = /(^|[\s([<:;,"'*\-])@([a-z0-9._]{2,30})\b/g;

/**
 * The places people try to move the conversation to, and the handle that
 * usually follows. A handle is only swallowed when it is introduced properly —
 * by an at-sign, a colon, a dash or a slash — or when it has a digit, a dot or
 * an underscore in it, so "instagram is lovely" loses only the word.
 */
const OFF_SITE_INVITATION = new RegExp(
  "\\b(?:instagram|insta|ig|snapchat|snap|telegram|tgram|tg|whatsapp|whatsap|" +
    "watsapp|wattsapp|wtsp|wapp|botim|viber|skype|discord|messenger|facebook|" +
    "fb|linkedin|hike|wechat|weixin|kakao|zalo|imessage)\\b" +
    "(?:\\s*[:/\\-]\\s*@?[a-z0-9._]{2,30}" +
    "|\\s*@[a-z0-9._]{2,30}" +
    "|\\s+(?=[a-z0-9._]*[0-9_.])[a-z0-9._]{3,30})?",
  "g",
);

/** Runs one pattern over the tidy copy and reports where it hit the original. */
function findByPattern(
  tidy: Normalised,
  pattern: RegExp,
  kind: RedactionKind,
  skipFirstGroup = false,
): ContactSpan[] {
  const scan = new RegExp(pattern.source, pattern.flags);
  const found: ContactSpan[] = [];
  let match = scan.exec(tidy.text);
  while (match !== null) {
    if (match[0].length === 0) {
      scan.lastIndex += 1;
      match = scan.exec(tidy.text);
      continue;
    }
    const offset = skipFirstGroup ? (match[1] ?? "").length : 0;
    const from = match.index + offset;
    const to = match.index + match[0].length;
    if (to > from) {
      found.push({
        start: tidy.cells[from].start,
        end: tidy.cells[to - 1].end,
        kind,
        caughtBy: "rules",
      });
    }
    match = scan.exec(tidy.text);
  }
  return found;
}

// ─────────────────────────────────────────────────────────────────────────────
// 5 · The blunt net
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Layer three of the four (build plan, Part 6.3): a pass over the words exactly
 * as they were typed, with no cleverness at all.
 *
 *   · any run of seven or more digits, once spaces, dots, dashes and brackets
 *     between digits are ignored
 *   · anything with an at-sign in it, whatever is on either side
 *   · anything shaped like a web address
 *
 * It exists to be **too keen**. It will mask a date and a long reference
 * number, and that is the price of never letting a phone number through by
 * being clever in the wrong direction. `send_message()` runs the same three
 * shapes inside the database, where the website's own code cannot reach them —
 * see `BLUNT_NET_SPEC` for the exact sources to copy.
 */
const BLUNT_DIGIT_RUN = /[0-9](?:[\s.()‐-―-]*[0-9])*/g;
const BLUNT_AT_SIGN = /\S*@\S*/g;
const BLUNT_WEB_ADDRESS = new RegExp(
  `(?:https?:\\/\\/|www\\.)\\S{2,}` +
    `|\\b[a-z0-9][a-z0-9\\-]{1,}(?:\\.[a-z0-9\\-]{1,61})*\\.(?:${ADDRESS_ENDINGS})\\b(?:\\/\\S*)?` +
    `|\\b[a-z0-9][a-z0-9\\-]{0,61}\\.(?:me|ly|gl|to|gg|cc)\\/\\S+`,
  "gi",
);

/** What an at-sign run turns out to be, so the chip says the right word. */
function classifyAtSign(value: string): RedactionKind {
  const lower = value.toLowerCase();
  if (new RegExp(`@(?:${PAYMENT_SUFFIXES})\\b`).test(lower)) return "payment-handle";
  if (new RegExp(`\\.(?:${ADDRESS_ENDINGS})\\b`).test(lower)) return "email";
  if (/^@/.test(lower.trim())) return "social-handle";
  return "email";
}

/**
 * Everything the blunt net finds in a piece of text.
 *
 * Exported on its own because it is also the check: hand it a redacted message
 * and an empty answer means nothing readable survived. The security harness
 * asks the same question of our output in its own words, and the two agree by
 * construction — the patterns above are the harness's patterns.
 */
export function findLeaks(text: string, caughtBy: CaughtBy = "blunt-net"): ContactSpan[] {
  const found: ContactSpan[] = [];

  for (const match of matchesOf(text, BLUNT_AT_SIGN)) {
    found.push({
      start: match.index,
      end: match.index + match[0].length,
      kind: classifyAtSign(match[0]),
      caughtBy,
    });
  }

  for (const match of matchesOf(text, BLUNT_WEB_ADDRESS)) {
    found.push({
      start: match.index,
      end: match.index + match[0].length,
      kind: "web-address",
      caughtBy,
    });
  }

  for (const match of matchesOf(text, BLUNT_DIGIT_RUN)) {
    if (countRealDigits(match[0]) < 7) continue;
    found.push({
      start: match.index,
      end: match.index + match[0].length,
      kind: "phone-number",
      caughtBy,
    });
  }

  return found;
}

/** Every match of a pattern, without leaving the pattern's place marker behind. */
function matchesOf(text: string, pattern: RegExp): RegExpExecArray[] {
  const scan = new RegExp(pattern.source, pattern.flags);
  const out: RegExpExecArray[] = [];
  let match = scan.exec(text);
  while (match !== null) {
    if (match[0].length === 0) {
      scan.lastIndex += 1;
    } else {
      out.push(match);
    }
    match = scan.exec(text);
  }
  return out;
}

// ─────────────────────────────────────────────────────────────────────────────
// 6 · Putting it together
// ─────────────────────────────────────────────────────────────────────────────

/** Sorts, merges anything that overlaps, and keeps the longer finding's name. */
function mergeSpans(spans: readonly ContactSpan[]): ContactSpan[] {
  const sorted = [...spans].sort((left, right) => {
    if (left.start !== right.start) return left.start - right.start;
    return right.end - left.end;
  });
  const merged: ContactSpan[] = [];
  for (const span of sorted) {
    const previous = merged[merged.length - 1];
    if (previous && span.start < previous.end) {
      if (span.end > previous.end) {
        merged[merged.length - 1] = { ...previous, end: span.end };
      }
      continue;
    }
    merged.push(span);
  }
  return merged;
}

/** Replaces each found span with a chip and collects the real values. */
function applySpans(
  source: string,
  spans: readonly ContactSpan[],
  firstIndex: number,
  positionsAreReal: boolean,
): { text: string; redactions: Redaction[] } {
  const redactions: Redaction[] = [];
  let text = "";
  let cursor = 0;
  let index = firstIndex;

  for (const span of spans) {
    text += source.slice(cursor, span.start);
    text += chipFor(span.kind, index);
    redactions.push({
      index,
      kind: span.kind,
      value: source.slice(span.start, span.end),
      start: positionsAreReal ? span.start : -1,
      end: positionsAreReal ? span.end : -1,
      caughtBy: span.caughtBy,
    });
    cursor = span.end;
    index += 1;
  }
  text += source.slice(cursor);

  return { text, redactions };
}

/**
 * Take the contact details out of a piece of text.
 *
 * This is the whole promise in one function. Hand it what somebody typed and it
 * gives back what is safe to store, plus the real values so they can be put in
 * the secrets table and revealed later to whoever pays to unlock them.
 *
 * Pure: no database, no clock, no settings, no network, and the text handed in
 * is never changed.
 */
export function redact(text: string, options: RedactOptions = {}): RedactionResult {
  const useBluntNet = options.bluntNet !== false;
  const source = neutraliseForgedChips(text);
  const tidy = normalise(source);

  const spans: ContactSpan[] = [
    ...findByPattern(tidy, PAYMENT_HANDLE, "payment-handle"),
    ...findByPattern(tidy, BARE_PAYMENT_HANDLE, "payment-handle"),
    ...findByPattern(tidy, EMAIL, "email"),
    ...findByPattern(tidy, ANY_AT_SIGN, "email"),
    ...findByPattern(tidy, WEB_ADDRESS, "web-address"),
    ...findByPattern(tidy, SOCIAL_AT_HANDLE, "social-handle", true),
    ...findByPattern(tidy, OFF_SITE_INVITATION, "social-handle"),
    ...findPhoneNumbers(source, tidy),
  ];

  if (useBluntNet) spans.push(...findLeaks(source));

  const first = applySpans(source, mergeSpans(spans), 1, true);
  let output = first.text;
  const redactions = first.redactions;

  // The last sweep. Everything above says this can never find anything: every
  // chip is full of letters, so masking can only ever break a pattern up, never
  // build a new one. It is here anyway, because "can never happen" is exactly
  // the sentence that precedes a leak, and the cost is one more pass.
  if (useBluntNet) {
    const survivors = mergeSpans(
      findLeaks(output, "final-sweep").filter((span) => !insideChip(output, span)),
    );
    if (survivors.length > 0) {
      const second = applySpans(output, survivors, redactions.length + 1, false);
      output = second.text;
      redactions.push(...second.redactions);
    }
  }

  return { text: output, redactions, changed: redactions.length > 0 };
}

/** Is this finding part of a chip we have already written? */
function insideChip(text: string, span: ContactSpan): boolean {
  for (const match of matchesOf(text, chipPattern())) {
    if (span.start >= match.index && span.end <= match.index + match[0].length) {
      return true;
    }
  }
  return false;
}

/**
 * The same redactor, on a listing, at the moment it is published.
 *
 * Somebody who cannot put their number in a chat will try putting it in the
 * description instead (product spec, edge case 21). It is the same rule, the
 * same corpus and the same code — a second, slightly different copy of this
 * logic is exactly how the two would drift apart.
 *
 * The posting checks (HS-070) hold the listing and show the owner the phrase
 * that was matched, which is why every `Redaction` carries the value it took.
 */
export function redactListingText(text: string): RedactionResult {
  return redact(text);
}

/** Does this text hold a contact detail? A yes-or-no for the posting checks. */
export function containsContactDetails(text: string): boolean {
  return redact(text).changed;
}

/**
 * What the sender is told, in plain words, when something was hidden.
 *
 * Never a silent rejection and never a telling-off: the message still sends,
 * and the note explains why the site works this way. The chat surface (HS-067)
 * picks the line that matches what was hidden.
 */
export const REDACTION_NOTICE: Record<RedactionKind, string> = {
  "phone-number":
    "We hid a phone number. Contact details stay hidden here until an owner or employer unlocks them, so nobody's number is scraped from this site.",
  email:
    "We hid an email address. Contact details stay hidden here until an owner or employer unlocks them.",
  "payment-handle":
    "We hid a payment handle. Money never moves between people through HabitatSpot, so a payment handle never needs to be here.",
  "social-handle":
    "We hid a social handle. Conversations stay on HabitatSpot, where both sides are protected and a report actually reaches somebody.",
  "web-address":
    "We hid a web address. Links off the site are hidden because that is how most scams here begin.",
};

/**
 * The blunt net, written out for whoever builds `send_message()`.
 *
 * The database function is the only door into the message table (migration 005,
 * ticket HS-057). It calls this redactor and then runs these three shapes
 * itself, in the database, where the website's own code cannot be persuaded to
 * skip them. Copying the sources from here means the two can be compared line
 * by line instead of remembered.
 */
export const BLUNT_NET_SPEC = {
  order: ["at-sign", "web-address", "digit-run"] as const,
  rules: [
    {
      name: "at-sign",
      plainEnglish:
        "Anything with an at-sign in it, however it is spelled and whatever sits on either side.",
      source: BLUNT_AT_SIGN.source,
      flags: "g",
    },
    {
      name: "web-address",
      plainEnglish:
        "Anything shaped like a web address: with a scheme, starting with www, or the bare 'something.com' form.",
      source: BLUNT_WEB_ADDRESS.source,
      flags: "gi",
    },
    {
      name: "digit-run",
      plainEnglish:
        "Any run of seven or more digits, once spaces, dots, dashes and brackets between digits are ignored.",
      source: BLUNT_DIGIT_RUN.source,
      flags: "g",
      minimumDigits: 7,
    },
  ],
  /** What replaces a match. Never real characters, never a blurred digit. */
  replacement: "a locked chip, written [[hidden <what it was> <number>]]",
  /**
   * Two things to watch when these are copied into the database.
   *
   * The patterns above are written in the dialect this file runs in. The
   * database's own dialect differs in two places that matter: a word boundary
   * is written `\y` there rather than `\b`, and the "find them all" behaviour
   * comes from `regexp_replace(..., 'g')` rather than a flag on the pattern.
   * Everything else — `\s`, `\S`, the character classes, the counts — reads
   * the same in both.
   */
  portingNotes: [
    "a word boundary is written \\y in the database, not \\b",
    "pass the g flag to regexp_replace, there is no flag on the pattern itself",
    "match without regard to case for the web-address rule, as the flags say",
  ],
} as const;
