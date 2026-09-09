import { createHmac, timingSafeEqual } from "node:crypto";

import { LAWFUL_ORDER_CLOCK, hoursInWords } from "@/server/tickets/clocks";

/**
 * The rules for a lawful order — who counts as an official, how fast we move,
 * and how the founder confirms it from a phone.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * Plain English, because this is the one file on the site where being wrong is
 * a legal problem rather than a bug.
 *
 * A court or a government department sometimes tells us to take something
 * down, and the law gives us three hours to act — two where the material is
 * intimate imagery. Three hours is shorter than a night's sleep, so the site
 * cannot wait for a person to read an inbox. What it does instead is this:
 *
 *  1. **If the order arrives from an address we can recognise as official, the
 *     content is held straight away.** Held, not deleted: nobody can see it,
 *     and putting it back is one click. Holding something for an hour that
 *     turns out to be fine is a small harm; leaving unlawful material up for
 *     six hours because nobody was awake is a large one.
 *  2. **The founder is then asked to confirm, with one tap**, through a link
 *     that is signed and expires. The link is the whole desk: no login, no
 *     admin screen, no laptop.
 *  3. **If we cannot recognise the address, nothing is held automatically.** A
 *     ticket is still created and it still runs on the three-hour clock, but a
 *     stranger claiming to be a court does not get to switch off a listing by
 *     sending an email.
 *
 * Nothing here decides whether an order is *valid* — only whether it is
 * plausible enough to justify holding content for the few minutes it takes a
 * human to look. That distinction is the whole design.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/* ═════════════════════════════════════════════════════════════════════════════
 * 1 · What the order is under
 * ═══════════════════════════════════════════════════════════════════════════ */

/** The grounds an order can be sent on. Picked from a list, never typed. */
export type OrderBasis =
  | "court_order"
  | "government_direction"
  | "police_notice"
  | "regulator_direction"
  | "intimate_imagery"
  | "child_safety";

/** One ground, with the words the page prints for it. */
export type OrderBasisSpec = {
  readonly basis: OrderBasis;
  /** What it is called on the form. */
  readonly label: string;
  /** One sentence saying who sends this and when. */
  readonly help: string;
  /** How many hours we have, once it is in. */
  readonly actHours: number;
};

/**
 * The six grounds, in the order the form lists them.
 *
 * The two-hour lane is the last two rows. Both are cases where the harm keeps
 * happening for as long as the material is up, so they are not allowed to sit
 * behind anything else — including behind another lawful order.
 */
export const ORDER_BASES: readonly OrderBasisSpec[] = [
  {
    basis: "court_order",
    label: "An order of a court",
    help: "A direction, injunction or decree of any court, with its case number.",
    actHours: LAWFUL_ORDER_CLOCK.resolveHours,
  },
  {
    basis: "government_direction",
    label: "A direction from a government department",
    help: "A written direction from an authorised officer of a government or ministry.",
    actHours: LAWFUL_ORDER_CLOCK.resolveHours,
  },
  {
    basis: "police_notice",
    label: "A notice from a law-enforcement body",
    help: "A notice or requisition from a police service or an investigating agency.",
    actHours: LAWFUL_ORDER_CLOCK.resolveHours,
  },
  {
    basis: "regulator_direction",
    label: "A direction from a regulator",
    help: "A direction from a body with statutory power over housing, employment or online content.",
    actHours: LAWFUL_ORDER_CLOCK.resolveHours,
  },
  {
    basis: "intimate_imagery",
    label: "Intimate imagery, or images of a person without clothing",
    help: "Material shared without the person's agreement. This lane is the fastest one we have.",
    actHours: urgentOrderHours(),
  },
  {
    basis: "child_safety",
    label: "Material involving a child",
    help: "Any material involving somebody under 18. Held on sight and reported onward.",
    actHours: urgentOrderHours(),
  },
] as const;

/**
 * The faster of the two lanes, in hours.
 *
 * It is a function rather than a number so that the two-hour promise is worked
 * out from the three-hour one in `clocks.ts` rather than typed a second time.
 * The page and the emails both print whatever comes back here, so the site
 * cannot promise one thing and do another.
 */
function urgentOrderHours(): number {
  return LAWFUL_ORDER_CLOCK.resolveHours - 1;
}

/** The two lanes, named, for the page and the emails. */
export const ORDER_LANES = {
  /** Everything a court or a department sends. */
  standard: {
    hours: LAWFUL_ORDER_CLOCK.resolveHours,
    inWords: hoursInWords(LAWFUL_ORDER_CLOCK.resolveHours),
    label: "Court and government orders",
  },
  /** Intimate imagery, and anything involving a child. */
  urgent: {
    hours: urgentOrderHours(),
    inWords: hoursInWords(urgentOrderHours()),
    label: "Intimate imagery, and material involving a child",
  },
} as const;

/** True when this is one of the six grounds. */
export function isOrderBasis(value: unknown): value is OrderBasis {
  return ORDER_BASES.some((spec) => spec.basis === value);
}

/** One ground's row. Throws only if called with something that is not a ground. */
export function orderBasisSpec(basis: OrderBasis): OrderBasisSpec {
  const found = ORDER_BASES.find((spec) => spec.basis === basis);
  if (!found) throw new Error(`No such legal basis: ${basis}`);
  return found;
}

/** How many hours this ground gives us. */
export function actHoursFor(basis: OrderBasis): number {
  return orderBasisSpec(basis).actHours;
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 2 · Whether the sender is recognisably official
 * ═══════════════════════════════════════════════════════════════════════════ */

/**
 * Address endings that belong to a government or a court somewhere in the
 * world, and that a private person cannot register.
 *
 * The test is deliberately narrow. Every ending below is one that a national
 * registry hands out only to a public body, so a match is real evidence — not
 * proof, but enough to justify holding content for the minutes it takes a
 * person to read the order. Anything not on this list is not refused: it makes
 * a ticket on the same clock, it simply does not trigger the automatic hold.
 *
 * The list is worldwide because the site is (founder answer 2), and India is
 * first because that is the pilot country. Adding an ending is a deliberate
 * edit to this file and shows up in a review of it — which is the point.
 */
export const OFFICIAL_DOMAIN_SUFFIXES: readonly string[] = [
  // India — the pilot country.
  "gov.in",
  "nic.in",
  // The endings reserved for public bodies in the countries we are most likely
  // to hear from next, each one restricted by its own national registry.
  "gov.uk",
  "police.uk",
  "judiciary.uk",
  "gov",
  "mil",
  "gov.au",
  "gov.sg",
  "gov.za",
  "gov.ae",
  "gc.ca",
  "gouv.fr",
  "justice.fr",
  "bund.de",
  "gov.ie",
  "govt.nz",
  "gov.br",
  "go.jp",
  "go.kr",
  "europa.eu",
] as const;

/**
 * The domain out of an email address, in lower case, or `null`.
 *
 * Written by hand rather than with a general-purpose address parser because
 * the only question being asked is "what is after the last @", and a parser
 * that accepted more shapes would be a larger surface for no gain.
 */
export function senderDomainOf(address: unknown): string | null {
  if (typeof address !== "string") return null;

  const tidy = address.trim().toLowerCase();
  const at = tidy.lastIndexOf("@");
  if (at < 1 || at === tidy.length - 1) return null;

  // The part before the @ has to look like a name too. An address carrying a
  // space, a comma or an angle bracket is either a mistake or somebody trying
  // to smuggle a second recipient into a field we later send email to.
  const local = tidy.slice(0, at);
  if (!/^[^\s@,;:<>"\\]+$/.test(local)) return null;

  const domain = tidy.slice(at + 1).replace(/\.$/, "");
  // A real domain: labels of letters, digits and dashes, at least one dot, and
  // nothing that would let a lookalike slip through the ending test below.
  if (!/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(domain)) return null;
  if (domain.length > 253) return null;
  return domain;
}

/**
 * Is this domain one we recognise as official?
 *
 * The match is on whole labels, so `notgov.in` and `gov.in.example.com` both
 * fail. That is the only part of this function that matters: a suffix test
 * written with `endsWith` alone would accept `fakegov.uk`, and somebody would
 * eventually find that out.
 */
export function isOfficialDomain(
  domain: string | null,
  suffixes: readonly string[] = OFFICIAL_DOMAIN_SUFFIXES,
): boolean {
  if (!domain) return false;
  const tidy = domain.trim().toLowerCase().replace(/\.$/, "");
  if (!tidy) return false;

  return suffixes.some(
    (suffix) => tidy === suffix || tidy.endsWith(`.${suffix}`),
  );
}

/** The same question, asked of the whole email address. */
export function isOfficialSender(address: unknown): boolean {
  return isOfficialDomain(senderDomainOf(address));
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 3 · The decision
 * ═══════════════════════════════════════════════════════════════════════════ */

/** What an order is asking about. */
export type OrderTargetType = "listing" | "message" | "conversation" | "account";

/** Everything the decision needs to know. Nothing else is consulted. */
export type OrderFacts = {
  /** The official's own email address, as they typed it. */
  readonly senderEmail: string;
  /** Which of the six grounds. */
  readonly basis: OrderBasis;
  /** What the order is about. */
  readonly targetType: OrderTargetType;
};

/** What we decided, and the words to record for it. */
export type OrderDecision = {
  /** True when the content is held before anybody reads the order. */
  readonly holdNow: boolean;
  /** The sender's domain, or `null` when the address was not readable. */
  readonly senderDomain: string | null;
  /** True when that domain is one we recognise as a public body's. */
  readonly domainVerified: boolean;
  /** The word written into the tamper-evident log for this row. */
  readonly action: "hide" | "no_action";
  /** How many hours we have. */
  readonly actHours: number;
  /** One sentence, plain enough to print on a page and in an email. */
  readonly why: string;
};

/**
 * Decide what happens the second an order arrives.
 *
 * This is a pure function on purpose: it makes no database call, sends no
 * email and reads no clock, so the test beside it can put every combination
 * through and the answer never depends on the day it runs.
 */
export function decideOnOrder(facts: OrderFacts): OrderDecision {
  const senderDomain = senderDomainOf(facts.senderEmail);
  const domainVerified = isOfficialDomain(senderDomain);
  const actHours = actHoursFor(facts.basis);

  return {
    holdNow: domainVerified,
    senderDomain,
    domainVerified,
    action: domainVerified ? "hide" : "no_action",
    actHours,
    why: domainVerified
      ? `Sent from ${senderDomain}, which is a public body's address, so the ${facts.targetType} was hidden the moment the order arrived and a confirmation was sent for one-tap review.`
      : `The sending address is not one we can recognise as a public body's, so nothing was hidden automatically. A person reads this within ${hoursInWords(actHours)} and acts on it then.`,
  };
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 4 · The one-tap confirm link
 * ═══════════════════════════════════════════════════════════════════════════ */

/**
 * The link in the email is the entire desk, so it has to be safe on its own.
 *
 * It carries four things — which ticket, what is being confirmed, when it stops
 * working, and a fingerprint of those three made with a secret only our server
 * knows. Change any character of the first three and the fingerprint stops
 * matching, so the link cannot be edited into a link for a different ticket.
 * It also expires, so a forwarded email is not a permanent key.
 *
 * The secret is `ORDER_LINK_SECRET` in the settings file. Without it nothing is
 * signed and nothing is sent — see `orderLinkSecret()` below.
 */

/** What a link lets the person do when they tap it. */
export type OrderLinkAction = "confirm" | "release";

/** The three facts a link carries, in the open. */
export type OrderLinkClaims = {
  /** The ticket's public reference, e.g. HS-3F9A1C7B2D. */
  readonly reference: string;
  /** Confirm the hold, or let the content back. */
  readonly action: OrderLinkAction;
  /** When it stops working, in whole seconds since 1970. */
  readonly expiresAt: number;
};

/** How long a confirm link lasts. Longer than the lane it belongs to, so the
 *  link does not die before the promise it exists to keep. */
export const ORDER_LINK_LIFETIME_HOURS = 48;

/** Why a link was refused. Always one of four, never a stack trace. */
export type OrderLinkRefusal =
  | "malformed"
  | "bad-signature"
  | "expired"
  | "not-configured";

export type OrderLinkCheck =
  | { readonly ok: true; readonly claims: OrderLinkClaims }
  | { readonly ok: false; readonly reason: OrderLinkRefusal };

/**
 * The signing secret, or `null` when it has not been set.
 *
 * Null is a real answer, not a failure: on a machine where the settings file
 * has not been filled in, the takedown desk still takes orders and still holds
 * content — it simply cannot send a one-tap link, and says so in the log.
 * Making up a secret would be far worse: every link ever signed with it would
 * be forgeable by anybody who read this file.
 */
export function orderLinkSecret(): string | null {
  // Read straight from the settings rather than through the service register,
  // because this secret belongs to no outside company: it is ours, used only to
  // sign our own links, and the register is the list of companies we use. It is
  // written down in `.env.example` next to everything else.
  const secret = process.env.ORDER_LINK_SECRET?.trim();
  // Short secrets are treated as no secret at all. A four-character secret can
  // be worked out, and a link signed with one is worse than no link.
  return secret && secret.length >= 32 ? secret : null;
}

/** Web-safe characters only, so a link survives being pasted into anything. */
function toBase64Url(value: Buffer | string): string {
  return (typeof value === "string" ? Buffer.from(value, "utf8") : value)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64Url(value: string): Buffer {
  return Buffer.from(value.replace(/-/g, "+").replace(/_/g, "/"), "base64");
}

/** The fingerprint of one claims string. */
function sign(payload: string, secret: string): string {
  return toBase64Url(createHmac("sha256", secret).update(payload).digest());
}

/**
 * Make a signed token for one action on one ticket.
 *
 * Returns `null` when there is no secret, so a caller has to deal with the
 * "not set up" case rather than accidentally sending an unsigned link.
 */
export function signOrderLink(
  claims: Omit<OrderLinkClaims, "expiresAt"> & { readonly expiresAt?: number },
  now: Date = new Date(),
): string | null {
  const secret = orderLinkSecret();
  if (!secret) return null;

  const expiresAt =
    claims.expiresAt ??
    Math.floor(now.getTime() / 1000) + ORDER_LINK_LIFETIME_HOURS * 60 * 60;

  const payload = toBase64Url(
    JSON.stringify({
      r: claims.reference,
      a: claims.action,
      e: expiresAt,
    }),
  );

  return `${payload}.${sign(payload, secret)}`;
}

/**
 * Read a token back, and refuse it unless every part of it holds.
 *
 * The comparison of the two fingerprints is done with a function that takes
 * the same length of time whichever way it comes out. An ordinary `===` leaks,
 * very slightly, how much of a guess was right — which over many guesses is
 * enough to build the correct answer one character at a time.
 */
export function verifyOrderLink(token: unknown, now: Date = new Date()): OrderLinkCheck {
  const secret = orderLinkSecret();
  if (!secret) return { ok: false, reason: "not-configured" };

  if (typeof token !== "string" || token.length > 1024) {
    return { ok: false, reason: "malformed" };
  }

  const dot = token.indexOf(".");
  if (dot < 1 || dot === token.length - 1) return { ok: false, reason: "malformed" };

  const payload = token.slice(0, dot);
  const given = token.slice(dot + 1);
  const expected = sign(payload, secret);

  const givenBytes = Buffer.from(given, "utf8");
  const expectedBytes = Buffer.from(expected, "utf8");
  if (
    givenBytes.length !== expectedBytes.length ||
    !timingSafeEqual(givenBytes, expectedBytes)
  ) {
    return { ok: false, reason: "bad-signature" };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(fromBase64Url(payload).toString("utf8"));
  } catch {
    return { ok: false, reason: "malformed" };
  }

  if (!parsed || typeof parsed !== "object") return { ok: false, reason: "malformed" };
  const body = parsed as Record<string, unknown>;
  const reference = body.r;
  const action = body.a;
  const expiresAt = body.e;

  if (
    typeof reference !== "string" ||
    (action !== "confirm" && action !== "release") ||
    typeof expiresAt !== "number" ||
    !Number.isFinite(expiresAt)
  ) {
    return { ok: false, reason: "malformed" };
  }

  if (Math.floor(now.getTime() / 1000) >= expiresAt) {
    return { ok: false, reason: "expired" };
  }

  return { ok: true, claims: { reference, action, expiresAt } };
}
