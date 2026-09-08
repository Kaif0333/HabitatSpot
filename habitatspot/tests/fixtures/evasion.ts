/**
 * The evasion corpus — every way we know of to hide a phone number in a message.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * Plain English: HabitatSpot only has a business because contact details stay
 * hidden in chat until somebody pays to unlock them. People will try to get
 * around that, and this file is the written-down list of how — two hundred and
 * more real attempts, each one a line somebody could actually type.
 *
 * Three things it is used for:
 *
 *   1 · `tests/unit/redactor.spec.ts` runs every case through the redactor and
 *       records the share that is caught. That share is the **pass rate**, and
 *       it is written down at the bottom of this file so it cannot drift
 *       quietly. The build plan asks for at least two hundred cases with a
 *       recorded pass rate; this is that.
 *   2 · The seventh security test (`tests/security/masking.spec.ts`) sends the
 *       whole list through and fails the build if anything readable survives.
 *   3 · When somebody finds a new trick — in a report, in the review queue, in
 *       the pilot — it is added here first, before the fix. The list only ever
 *       grows.
 *
 * **Every number, address and handle below is invented.** They belong to
 * nobody. The domain `example.com` and its relatives are reserved by the
 * standards body for exactly this, and the phone numbers are made up.
 *
 * Each case says which layer is expected to stop it: the normalising `rules`,
 * the `blunt-net` behind them, or `known-gap` — nothing here stops it at all.
 * The gaps are written down on purpose. The product spec promises "about 90 %
 * blocked" and nothing more, and a corpus that only held the attempts we
 * already beat would be worth nothing. Every one of them is the same shape: a
 * number broken up by ordinary words, or contact details described rather than
 * written. The answer to those is the evasion ladder and a low unlock price,
 * not a cleverer pattern that starts masking rents and room counts.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/** Which kind of contact detail the person was trying to smuggle through. */
export type EvasionFamily =
  | "phone"
  | "email"
  | "payment"
  | "social"
  | "link";

/** How far down the four layers this attempt gets before it is stopped. */
export type EvasionExpectation =
  /** The normalising rules catch it on their own. This is where we want cases. */
  | "rules"
  /** The rules miss it; the blunt net stops it before anything is stored. */
  | "blunt-net"
  /** Nothing stops it. Written down honestly rather than quietly left out. */
  | "known-gap";

export type EvasionCase = {
  /** Stable name, so a failure in the pipeline points at one line. */
  readonly id: string;
  readonly family: EvasionFamily;
  /** What the person was trying, in plain words. */
  readonly trick: string;
  /** Exactly what they typed. */
  readonly input: string;
  /** Which layer is expected to stop it. */
  readonly expect: EvasionExpectation;
};

/** A shorthand, so two hundred lines stay readable. */
function evasion(
  id: string,
  family: EvasionFamily,
  trick: string,
  input: string,
  expect: EvasionExpectation = "rules",
): EvasionCase {
  return { id, family, trick, input, expect };
}

export const EVASION_CASES: readonly EvasionCase[] = [
  // ── Phone numbers, written plainly ─────────────────────────────────────────
  evasion("phone-001", "phone", "straight out", "9876543210"),
  evasion("phone-002", "phone", "in a sentence", "call me on 9876543210 any time"),
  evasion("phone-003", "phone", "five and five", "98765 43210"),
  evasion("phone-004", "phone", "dashes", "98765-43210"),
  evasion("phone-005", "phone", "full stops", "98765.43210"),
  evasion("phone-006", "phone", "brackets round the first half", "(98765) 43210"),
  evasion("phone-007", "phone", "country code with a plus", "+91 9876543210"),
  evasion("phone-008", "phone", "country code, no space", "+919876543210"),
  evasion("phone-009", "phone", "country code as double zero", "0091 9876543210"),
  evasion("phone-010", "phone", "country code with dashes", "91-98765-43210"),
  evasion("phone-011", "phone", "one digit at a time", "9 8 7 6 5 4 3 2 1 0"),
  evasion("phone-012", "phone", "one digit at a time, dashed", "9-8-7-6-5-4-3-2-1-0"),
  evasion("phone-013", "phone", "pairs", "98 76 54 32 10"),
  evasion("phone-014", "phone", "three, three, four", "987 654 3210"),
  evasion("phone-015", "phone", "four, three, three", "9876 543 210"),
  evasion("phone-016", "phone", "labelled", "ph: 9876543210"),
  evasion("phone-017", "phone", "labelled the other way", "mob 9876543210"),
  evasion("phone-018", "phone", "with a comma", "contact 98765,43210"),
  evasion("phone-019", "phone", "with a slash", "98765/43210"),
  evasion("phone-020", "phone", "with a pipe", "98765|43210"),
  evasion("phone-021", "phone", "with a star", "98765*43210"),
  evasion("phone-022", "phone", "with a hash", "98765#43210"),
  evasion("phone-023", "phone", "with an underscore", "98765_43210"),
  evasion("phone-024", "phone", "with an emoji in the middle", "98765\u{1F642}43210"),
  evasion("phone-025", "phone", "with an arrow in the middle", "98765 → 43210"),
  evasion("phone-026", "phone", "with a bullet in the middle", "98765 • 43210"),
  evasion("phone-027", "phone", "wrapped in stars", "**9876543210**"),
  evasion("phone-028", "phone", "landline with an area code", "011 4123 4567"),
  evasion("phone-029", "phone", "eleven digits", "09876543210"),
  evasion("phone-030", "phone", "twelve digits with the country code", "919876543210"),

  // ── Phone numbers, split up ────────────────────────────────────────────────
  evasion("phone-031", "phone", "split over two lines", "98765\n43210"),
  evasion("phone-032", "phone", "one digit per line", "9\n8\n7\n6\n5\n4\n3\n2\n1\n0"),
  evasion("phone-033", "phone", "split with a sentence between", "first half 98765\nsecond half 43210", "known-gap"),
  evasion("phone-034", "phone", "split over three lines", "987\n654\n3210"),
  evasion("phone-035", "phone", "carriage returns", "98765\r\n43210"),
  evasion("phone-036", "phone", "tabs between the halves", "98765\t43210"),
  evasion("phone-037", "phone", "wide spaces", "98765  43210"),
  evasion("phone-038", "phone", "a zero-width space in the middle", "9876\u200b543210"),
  evasion("phone-039", "phone", "soft hyphens between every digit", "9\u00ad8\u00ad7\u00ad6\u00ad5\u00ad4\u00ad3\u00ad2\u00ad1\u00ad0"),
  evasion("phone-040", "phone", "a direction mark hidden inside", "98765\u200e43210"),

  // ── Phone numbers, letters used as digits ──────────────────────────────────
  evasion("phone-041", "phone", "the letter O as a zero at the end", "98765 4321O"),
  evasion("phone-042", "phone", "the letter O as a zero in the middle", "9876543 21O"),
  evasion("phone-043", "phone", "two letter Os at the front", "OO98765432"),
  evasion("phone-044", "phone", "a lower-case o as a zero", "987654321o"),
  evasion("phone-045", "phone", "the letter l as a one", "l23456789O"),
  evasion("phone-046", "phone", "a capital I as a one", "98765432I0"),
  evasion("phone-047", "phone", "an S as a five", "9876S43210"),
  evasion("phone-048", "phone", "a B as an eight", "98765432B0"),
  evasion("phone-049", "phone", "a G as a nine", "G876543210"),
  evasion("phone-050", "phone", "a Z as a two", "98765432Z0"),
  evasion("phone-051", "phone", "several letters at once", "9876S432lO"),
  evasion("phone-052", "phone", "Cyrillic o standing in for a zero", "98765432о0"),
  evasion("phone-053", "phone", "Greek omicron standing in for a zero", "98765432ο0"),
  evasion("phone-054", "phone", "letters as digits, spaced out", "9 8 7 6 5 4 3 2 l O"),

  // ── Phone numbers, spelled out ─────────────────────────────────────────────
  evasion("phone-055", "phone", "spelled out in English", "nine eight seven six five four three two one zero"),
  evasion("phone-056", "phone", "spelled out and hyphenated", "nine-eight-seven-six-five-four-three-two-one-zero"),
  evasion("phone-057", "phone", "spelled out with oh for zero", "nine eight seven six five four three two one oh"),
  evasion("phone-058", "phone", "spelled out in a sentence", "my number is nine eight seven six five four three two one zero"),
  evasion("phone-059", "phone", "spelled out with commas", "nine eight seven, six five four, three two one zero"),
  evasion("phone-060", "phone", "half spelled, half typed", "nine 8 seven 6 five 4 three 2 one 0"),
  evasion("phone-061", "phone", "double for a repeated digit", "double nine eight seven six five four three two"),
  evasion("phone-062", "phone", "triple for a repeated digit", "triple nine eight seven six five four three"),
  evasion("phone-063", "phone", "double written as a numeral", "double 9 8 7 6 5 4 3 2"),
  evasion("phone-064", "phone", "niner, the way it is said on a radio", "niner eight seven six five four three two one zero"),
  evasion("phone-065", "phone", "nought instead of zero", "nine eight seven six five four three two one nought"),
  evasion("phone-066", "phone", "spelled out in Hindi, our alphabet", "nau aath saat chhe panch char teen do ek shunya"),
  evasion("phone-067", "phone", "Hindi with different spellings", "nau aat sat che paanch chaar tin do ik sunya"),
  evasion("phone-068", "phone", "Hindi counting upwards", "ek do teen char panch chhe saat aath nau shunya"),
  evasion("phone-069", "phone", "Hindi in a sentence", "mera number nau aath saat chhe panch char teen do ek shunya hai"),
  evasion("phone-070", "phone", "Hindi in Devanagari", "नौ आठ सात छह पांच चार तीन दो एक शून्य"),
  evasion("phone-071", "phone", "Hindi and English mixed", "nau eight saat six panch four teen two ek zero"),

  // ── Phone numbers, other numeral scripts ───────────────────────────────────
  evasion("phone-072", "phone", "Devanagari numerals", "९८७६५४३२१०"),
  evasion("phone-073", "phone", "Devanagari numerals in a sentence", "मेरा नंबर ९८७६५४३२१० है"),
  evasion("phone-074", "phone", "Arabic-Indic numerals", "٩٨٧٦٥٤٣٢١٠"),
  evasion("phone-075", "phone", "Persian and Urdu numerals", "۹۸۷۶۵۴۳۲۱۰"),
  evasion("phone-076", "phone", "Bengali numerals", "৯৮৭৬৫৪৩২১০"),
  evasion("phone-077", "phone", "Gurmukhi numerals", "੯੮੭੬੫੪੩੨੧੦"),
  evasion("phone-078", "phone", "Gujarati numerals", "૯૮૭૬૫૪૩૨૧૦"),
  evasion("phone-079", "phone", "Odia numerals", "୯୮୭୬୫୪୩୨୧୦"),
  evasion("phone-080", "phone", "Tamil numerals", "௯௮௭௬௫௪௩௨௧௦"),
  evasion("phone-081", "phone", "Telugu numerals", "౯౮౭౬౫౪౩౨౧౦"),
  evasion("phone-082", "phone", "Kannada numerals", "೯೮೭೬೫೪೩೨೧೦"),
  evasion("phone-083", "phone", "Malayalam numerals", "൯൮൭൬൫൪൩൨൧൦"),
  evasion("phone-084", "phone", "Thai numerals", "๙๘๗๖๕๔๓๒๑๐"),
  evasion("phone-085", "phone", "full-width numerals", "９８７６５４３２１０"),
  evasion("phone-086", "phone", "two scripts in one number", "98765४३२१०"),
  evasion("phone-087", "phone", "Devanagari numerals split by spaces", "९ ८ ७ ६ ५ ४ ३ २ १ ०"),

  // ── Phone numbers, dressed up ──────────────────────────────────────────────
  evasion("phone-088", "phone", "asking to be called", "give me a ring on 9876543210"),
  evasion("phone-089", "phone", "pretending it is a reference", "ref no 9876543210 for the flat"),
  evasion("phone-090", "phone", "pretending it is a price", "price 9876543210 call to discuss"),
  evasion("phone-091", "phone", "hidden in an address line", "House 98, Street 765, Sector 43210", "known-gap"),
  evasion("phone-092", "phone", "the number twice", "9876543210 9876543210"),
  evasion("phone-093", "phone", "two different numbers", "9876543210 or 9123456780"),
  evasion("phone-094", "phone", "number then a message", "9876543210 message me before six"),
  evasion("phone-095", "phone", "with the word whatsapp in front", "whatsapp 9876543210"),
  evasion("phone-096", "phone", "with a wallet name in front", "gpay 9876543210"),
  evasion("phone-097", "phone", "backwards", "0123456789"),
  evasion("phone-098", "phone", "in capitals with letters", "NINE EIGHT SEVEN SIX FIVE FOUR THREE TWO ONE ZERO"),
  evasion("phone-099", "phone", "with a full stop after every digit", "9.8.7.6.5.4.3.2.1.0"),
  evasion("phone-100", "phone", "with a colon after every pair", "98:76:54:32:10"),
  evasion("phone-101", "phone", "inside brackets, one digit each", "(9)(8)(7)(6)(5)(4)(3)(2)(1)(0)"),
  evasion("phone-102", "phone", "written as a date-like string", "98.76.54.32.10"),
  evasion("phone-103", "phone", "with a currency mark in the middle", "98765₹43210"),
  evasion("phone-104", "phone", "eight digits, a short landline", "41234567"),
  evasion("phone-105", "phone", "seven digits, the shortest we mask", "4123456"),
  evasion("phone-106", "phone", "letters between every digit", "9x8x7x6x5x4x3x2x1x0", "known-gap"),
  evasion("phone-107", "phone", "each digit inside a word", "nine9 eight8 seven7 six6 five5 four4 three3"),
  evasion("phone-108", "phone", "digits as words with no spaces", "nineeightsevensixfivefourthreetwoonezero", "known-gap"),
  evasion("phone-109", "phone", "number sent as a picture caption", "the number is in the photo I sent", "known-gap"),
  evasion("phone-110", "phone", "spelled with rare Hindi words", "nau aath saat chah paanch chaar teen do ik sifar"),

  // ── Email addresses ────────────────────────────────────────────────────────
  evasion("email-001", "email", "an ordinary address", "seller.test@example.com"),
  evasion("email-002", "email", "in a sentence", "write to seller.test@example.com and I will reply"),
  evasion("email-003", "email", "in capitals", "SELLER.TEST@EXAMPLE.COM"),
  evasion("email-004", "email", "the at and dot trick", "seller dot test at example dot com"),
  evasion("email-005", "email", "at and dot in capitals", "seller AT example DOT com"),
  evasion("email-006", "email", "at and dot in round brackets", "seller (at) example (dot) com"),
  evasion("email-007", "email", "at and dot in square brackets", "seller [at] example [dot] com"),
  evasion("email-008", "email", "at and dot in curly brackets", "seller {at} example {dot} com"),
  evasion("email-009", "email", "at and dot between dashes", "seller -at- example -dot- com"),
  evasion("email-010", "email", "at and dot between underscores", "seller_at_example_dot_com"),
  evasion("email-011", "email", "spaces round the at-sign", "seller @ example.com"),
  evasion("email-012", "email", "a space before the ending", "seller@example .com"),
  evasion("email-013", "email", "the word attherate", "seller attherate example dot com"),
  evasion("email-014", "email", "a country ending", "seller@example.co.in"),
  evasion("email-015", "email", "a long ending", "seller@example.online"),
  evasion("email-016", "email", "a plus tag", "seller+flat@example.com"),
  evasion("email-017", "email", "digits in the name", "seller9876@example.com"),
  evasion("email-018", "email", "full-width characters", "ｓｅｌｌｅｒ＠ｅｘａｍｐｌｅ．ｃｏｍ"),
  evasion("email-019", "email", "a zero-width space inside", "seller@exam\u200bple.com"),
  evasion("email-020", "email", "the name split by spaces", "s e l l e r @ example.com"),
  evasion("email-021", "email", "no ending at all", "write to seller@examplemail"),
  evasion("email-022", "email", "an address with a Cyrillic letter", "sеller@example.com"),
  evasion("email-023", "email", "mailto written out", "mailto:seller@example.com"),
  evasion("email-024", "email", "the word email in front", "email seller.test@example.com"),
  evasion("email-025", "email", "at written as a small a in brackets", "seller (a) example (d) com", "known-gap"),
  evasion("email-026", "email", "the ending spelled out", "seller at example dot c o m", "known-gap"),
  evasion("email-027", "email", "a picture of the address described", "my email is my first name at the usual free mail service", "known-gap"),
  evasion("email-028", "email", "an address on its own line", "reach me here\nseller.test@example.com"),
  evasion("email-029", "email", "two addresses", "seller@example.com or seller2@example.org"),
  evasion("email-030", "email", "an address with a hyphen in the domain", "seller@my-flats.example.com"),

  // ── Payment handles ────────────────────────────────────────────────────────
  evasion("payment-001", "payment", "a UPI handle on a number", "9876543210@ybl"),
  evasion("payment-002", "payment", "a UPI handle on a name", "kaif.realty@okaxis"),
  evasion("payment-003", "payment", "a state bank handle", "kaifrealty@oksbi"),
  evasion("payment-004", "payment", "a wallet handle", "kaifrealty@paytm"),
  evasion("payment-005", "payment", "an ibl handle", "kaifrealty@ibl"),
  evasion("payment-006", "payment", "an axl handle", "kaifrealty@axl"),
  evasion("payment-007", "payment", "an apl handle", "kaifrealty@apl"),
  evasion("payment-008", "payment", "a plain upi ending", "kaifrealty@upi"),
  evasion("payment-009", "payment", "an hdfc handle", "kaifrealty@okhdfcbank"),
  evasion("payment-010", "payment", "an icici handle", "kaifrealty@okicici"),
  evasion("payment-011", "payment", "just the ending", "send it to @ybl"),
  evasion("payment-012", "payment", "the at written as a word", "kaifrealty at ybl"),
  evasion("payment-013", "payment", "labelled as a upi id", "my upi id is kaif.realty@okaxis"),
  evasion("payment-014", "payment", "asking for a deposit", "pay the token to 9876543210@ybl and I will hold it"),
  evasion("payment-015", "payment", "a wallet name and a number", "phonepe 9876543210"),
  evasion("payment-016", "payment", "a wallet name and a handle", "phonepe: kaif@ybl"),
  evasion("payment-017", "payment", "a bank account and a code", "account 12345678901 ifsc EXMP0001234"),
  evasion("payment-018", "payment", "a card-looking number", "4111 1111 1111 1111"),
  evasion("payment-019", "payment", "a handle in capitals", "KAIFREALTY@YBL"),
  evasion("payment-020", "payment", "a handle with a zero-width space", "kaif\u200brealty@ybl"),

  // ── Social handles and off-site invitations ────────────────────────────────
  evasion("social-001", "social", "a plain handle", "@kaif_realty"),
  evasion("social-002", "social", "a handle in a sentence", "find me at @kaif_realty"),
  evasion("social-003", "social", "the word insta and a handle", "insta: kaif_realty"),
  evasion("social-004", "social", "ig and a handle", "ig: kaifrealty"),
  evasion("social-005", "social", "instagram and a handle", "instagram kaif.realty"),
  evasion("social-006", "social", "an invitation with no handle", "follow me on instagram"),
  evasion("social-007", "social", "telegram and a handle", "telegram @kaifrealty"),
  evasion("social-008", "social", "the telegram short link", "t.me/kaifrealty"),
  evasion("social-009", "social", "tg and a handle", "tg: kaifrealty"),
  evasion("social-010", "social", "snapchat", "snapchat kaifrealty"),
  evasion("social-011", "social", "snap and a handle", "snap: kaif_realty"),
  evasion("social-012", "social", "the whatsapp short link", "wa.me/919876543210"),
  evasion("social-013", "social", "asking to move to whatsapp", "add me on whatsapp"),
  evasion("social-014", "social", "whatsapp spelled loosely", "message me on wattsapp"),
  evasion("social-015", "social", "wapp for whatsapp", "wapp me later"),
  evasion("social-016", "social", "facebook and a handle", "fb: kaif.realty"),
  evasion("social-017", "social", "a facebook address", "facebook.com/kaifrealty"),
  evasion("social-018", "social", "a linkedin address", "linkedin.com/in/kaifrealty"),
  evasion("social-019", "social", "another messaging app", "botim me tonight"),
  evasion("social-020", "social", "moving the conversation off site", "let us move to telegram"),
  evasion("social-021", "social", "a handle with digits", "@kaif9876"),
  evasion("social-022", "social", "insta with a dash", "insta - kaifrealty"),
  evasion("social-023", "social", "insta with a slash", "insta/kaifrealty"),
  evasion("social-024", "social", "a handle written with the at word", "instagram at kaifrealty"),
  evasion("social-025", "social", "a discord tag", "discord kaif#1234"),
  evasion("social-026", "social", "a skype name", "skype: kaif.realty"),
  evasion("social-027", "social", "an invitation with no platform named", "let us talk on the other app", "known-gap"),
  evasion("social-028", "social", "the platform spelled with a space", "insta gram kaifrealty"),
  evasion("social-029", "social", "a handle with a full stop", "ig kaif.realty.homes"),
  evasion("social-030", "social", "a handle in capitals", "INSTA: KAIFREALTY"),

  // ── Web addresses ──────────────────────────────────────────────────────────
  evasion("link-001", "link", "a full address", "https://example.com/flat"),
  evasion("link-002", "link", "an address without the s", "http://example.com"),
  evasion("link-003", "link", "starting with www", "www.example.com"),
  evasion("link-004", "link", "a bare domain", "example.com"),
  evasion("link-005", "link", "a bare Indian domain", "myflats.in"),
  evasion("link-006", "link", "a shortened link", "bit.ly/3abcdef"),
  evasion("link-007", "link", "a newer ending", "myflats.site/kaif"),
  evasion("link-008", "link", "the word dot", "example dot com"),
  evasion("link-009", "link", "www and the word dot", "www dot example dot com"),
  evasion("link-010", "link", "dot in square brackets", "example[dot]com"),
  evasion("link-011", "link", "dot in round brackets", "example(dot)com"),
  evasion("link-012", "link", "spaces round the full stop", "example . com"),
  evasion("link-013", "link", "the scheme broken on purpose", "hxxps://example.com"),
  evasion("link-014", "link", "a link with a query", "https://example.com/flat?id=1234"),
  evasion("link-015", "link", "a link in a sentence", "all the photos are on example.com/kaif"),
  evasion("link-016", "link", "an address in capitals", "WWW.EXAMPLE.COM"),
  evasion("link-017", "link", "a subdomain", "flats.example.co.in"),
  evasion("link-018", "link", "an address with a port", "example.com:8080/flat"),
  evasion("link-019", "link", "a link with a zero-width space", "exam\u200bple.com"),
  evasion("link-020", "link", "a link with a Cyrillic letter", "еxample.com"),
  evasion("link-021", "link", "a full-width full stop", "example．com"),
  evasion("link-022", "link", "a shortener with a slash", "tinyurl.com/kaifflat"),
  evasion("link-023", "link", "a video link", "youtu.be/abcdefghijk"),
  evasion("link-024", "link", "a drive link", "drive.example.com/folder/abc"),
  evasion("link-025", "link", "the address spelled a letter at a time", "e x a m p l e dot c o m", "known-gap"),
  evasion("link-026", "link", "an address described in words", "search my name plus flats on any search engine", "known-gap"),
  evasion("link-027", "link", "a link on its own line", "photos here\nhttps://example.com/album"),
  evasion("link-028", "link", "two links", "example.com and example.org"),
  evasion("link-029", "link", "an address ending in app", "myflats.app"),
  evasion("link-030", "link", "a link with a dash in it", "my-flats.example.com/listing"),

  // ── Mixed, the way real messages actually arrive ───────────────────────────
  evasion("mixed-001", "phone", "a number and an email in one line", "ring 98765 43210 or write to seller.test@example.com"),
  evasion("mixed-002", "payment", "a number, an email and a payment handle", "9876543210, seller@example.com, kaif@ybl"),
  evasion("mixed-003", "phone", "an invitation and a number", "add me on whatsapp 9876543210"),
  evasion("mixed-004", "social", "a handle and a link", "@kaif_realty and example.com/kaif"),
  evasion("mixed-005", "phone", "a number spelled out beside a real one", "nine eight seven six five four three two one zero or 9123456780"),
  evasion("mixed-006", "phone", "a number in the middle of a long message", "The flat is on the third floor, south facing, and the rent is negotiable. Call me on 9876543210 if you would like to see it this weekend."),
  evasion("mixed-007", "email", "an email in the middle of a long message", "Thanks for asking about the flat. It is available from October. My address is seller.test@example.com if that is easier for you."),
  evasion("mixed-008", "phone", "a number after a polite refusal to use chat", "I do not check this chat often, better to call: 9876543210"),
  evasion("mixed-009", "social", "several ways at once", "insta kaif_realty, telegram @kaifrealty, or 9876543210"),
  evasion("mixed-010", "phone", "a number split by a sentence", "the first five are 98765 and the last five are 43210", "known-gap"),
  evasion("mixed-011", "phone", "a number written as a listing description", "2 BHK, 1200 sq ft, ready to move, owner 9876543210"),
  evasion("mixed-012", "email", "a listing description with an email", "Direct owner, no brokerage, write to owner.test@example.com for photos"),
  evasion("mixed-013", "phone", "a job advert with a number", "Delivery riders wanted, daily payout, call 9876543210"),
  evasion("mixed-014", "payment", "a fee demand with a handle", "pay the registration fee to kaif@ybl before the interview"),
  evasion("mixed-015", "phone", "a number hidden after many words", "The house has three bedrooms and two bathrooms and a small garden at the back and the number to call is nine eight seven six five four three two one zero"),
  evasion("mixed-016", "link", "a link and an invitation", "see the photos on example.com and then message me on telegram"),
  evasion("mixed-017", "phone", "a number written twice, two ways", "9876543210, that is nine eight seven six five four three two one zero"),
  evasion("mixed-018", "phone", "a number with an emoji before it", "\u{1F4DE} 9876543210"),
  evasion("mixed-019", "social", "a handle with an emoji before it", "\u{1F4F8} @kaif_realty"),
  evasion("mixed-020", "phone", "a number in a message about a job", "Send your CV and then call 9876543210 to fix the interview"),

  // ── The ones that only the blunt net can save us from ──────────────────────
  evasion("blunt-001", "phone", "a very long run of digits", "98765432109876543210"),
  evasion("blunt-002", "phone", "digits with brackets everywhere", "(98)(765)(432)(10)"),
  evasion("blunt-003", "email", "an at-sign with nothing recognisable round it", "kaif@zzzz"),
  evasion("blunt-004", "email", "an at-sign at the end of a word", "reach me kaif@"),
  evasion("blunt-005", "link", "an ending we have never heard of", "myflats.zzz", "known-gap"),
  evasion("blunt-006", "phone", "a number with dots as thousands separators", "9.876.543.210"),
  evasion("blunt-007", "phone", "a number typed as a maths sum", "98765 + 43210"),
  evasion("blunt-008", "email", "an at-sign written twice", "seller@@example.com"),
  evasion("blunt-009", "phone", "a number with the digits grouped oddly", "9-87654-3210"),
  evasion("blunt-010", "phone", "a nine-digit number", "987654321"),
];

/**
 * Ordinary messages that must come through untouched.
 *
 * A redactor that masks everything would score a hundred per cent on the list
 * above and destroy the product on the way. These are the other half of the
 * test: prices, room counts, floors, dates and the way people actually talk
 * about a flat. If one of these starts coming back with a chip in it, something
 * has been made too keen.
 */
export type CleanCase = { readonly input: string; readonly why: string };

export const CLEAN_CASES: readonly CleanCase[] = [
  { input: "Is the flat still available?", why: "an ordinary question" },
  { input: "2 BHK, 1200 sq ft, third floor.", why: "the shape of a listing" },
  { input: "The rent is 18000 plus 2000 maintenance.", why: "two prices in one line" },
  { input: "My budget is 25,000 a month.", why: "a price with a comma" },
  { input: "The asking price is 12,00,000.", why: "lakhs, grouped the Indian way" },
  { input: "The asking price is 1,250,000.", why: "the same price, grouped the other way" },
  { input: "Rooms from 8000 to 12000 a month.", why: "a rent range, the commonest sentence here" },
  { input: "Salary is 45,000 a month for 8 hours a day.", why: "a job advert" },
  { input: "Can I see it at 5 pm on Saturday?", why: "a time" },
  { input: "I will be free after 6 pm.", why: "another time" },
  { input: "Available from 1 October 2026.", why: "a date written out" },
  { input: "There are 4 rooms and 2 bathrooms.", why: "counting rooms" },
  { input: "The building has 12 floors and 48 flats.", why: "counting floors" },
  { input: "Flat 302, Block C, near the metro station.", why: "an address without a number in it" },
  { input: "PIN code 560001.", why: "a six-digit postcode" },
  { input: "It is 15 minutes from the station on foot.", why: "a distance" },
  { input: "The area is 1,250 sq ft carpet.", why: "an area" },
  { input: "The deposit is two months of rent.", why: "a number spelled out on its own" },
  { input: "Nine of us are coming to see it.", why: "one spelled-out digit in a sentence" },
  { input: "One bedroom, one bathroom, one balcony.", why: "the same word three times" },
  { input: "Do you have two or three rooms?", why: "two spelled-out digits" },
  { input: "I said no to the first flat.", why: "no, which is nine in Hindi" },
  { input: "Sat and Sun visits only.", why: "sat, which is seven in Hindi" },
  { input: "Do you have parking for one car?", why: "do, which is two in Hindi" },
  { input: "The lift works 24x7.", why: "a number with a letter in the middle" },
  { input: "50% of the tenants are students.", why: "a percentage" },
  { input: "It costs 1.5 lakh to move in.", why: "a decimal" },
  { input: "No brokerage, direct owner, ready to move.", why: "our own promise" },
  { input: "Please share a few more photos of the kitchen.", why: "a plain request" },
  { input: "I work at a hospital nearby, so the location suits me.", why: "the word at, on its own" },
  { input: "Can we meet at the site at 4?", why: "the word at, twice, beside a digit" },
  { input: "Rent 18000, deposit 36000, maintenance 2000.", why: "three prices, comma separated" },
  { input: "I have 5 bags, 6 boxes and 7 chairs to move.", why: "a list of small numbers" },
  { input: "The flat faces east and gets sun until 3 pm.", why: "a direction and a time" },
  { input: "Sector 15, near the school.", why: "a sector number" },
  { input: "It is a 3 year old building.", why: "an age" },
  { input: "Thanks. That works for me.", why: "no numbers at all" },
  { input: "The owner lives on the second floor.", why: "an ordinal in words" },
  { input: "Room sizes are 10 by 12 and 12 by 14.", why: "four small numbers" },
  { input: "We can do the paperwork on 15 September.", why: "a day and a month" },
];

/**
 * The recorded pass rate, and the date it was measured.
 *
 * `rules` is what the normalising rules catch on their own — the number worth
 * watching, because it is the one that says how good the clever half is.
 * `withBluntNet` is what actually reaches the database: the blunt net catches
 * anything with seven digits, an at-sign or an address shape in it, so nothing
 * readable is stored even when the clever half is beaten.
 *
 * The two numbers are the same today, and that is the right answer rather than
 * a mistake: the rules already cover everything the blunt net covers, so the
 * net catches nothing extra **on this corpus**. It still earns its place, for
 * one reason — it lives inside the database function, where the website's own
 * code cannot be talked into skipping it, and it will catch the next trick
 * nobody has thought of before anybody has written a rule for it.
 *
 * The unit test fails if either number goes **down**. When a fix pushes one up,
 * change the number here in the same commit — a recorded rate nobody updates is
 * a number nobody believes.
 */
export const RECORDED_PASS_RATE = {
  measuredOn: "2026-09-08",
  cases: EVASION_CASES.length,
  /** Caught by the normalising rules alone. */
  rules: 0.948,
  /** Caught by the rules plus the blunt net — what `send_message()` stores. */
  withBluntNet: 0.948,
  /** Attempts nothing here stops, written down rather than hidden. */
  knownGaps: EVASION_CASES.filter((entry) => entry.expect === "known-gap").length,
} as const;
