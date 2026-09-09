import { z } from "zod";

import { LEGAL_ENTITY, type LegalEntity } from "@/content/legal/entity";
import { settingOr } from "@/server/services/config";
import { getEmailService } from "@/server/services";
import { createGrievanceTicket, type TicketGateway } from "@/server/dal/tickets";
import {
  ORDER_BASES,
  ORDER_LINK_LIFETIME_HOURS,
  actHoursFor,
  decideOnOrder,
  isOrderBasis,
  signOrderLink,
  orderBasisSpec,
  type OrderBasis,
  type OrderDecision,
  type OrderTargetType,
} from "@/server/rules/legal";
import { withLimit, type ServerAction } from "@/server/rules/limits";

import { LAWFUL_ORDER_CLOCK, hoursInWords } from "./clocks";
import { OFFICER } from "./grievance";

/**
 * Taking in a court or government order, and acting on it before anybody reads
 * it.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * The order of events never changes, and each step is written so the one after
 * it still happens if it fails:
 *
 *  1. **Decide** — `decideOnOrder` in `src/server/rules/legal.ts` says whether
 *     the sending address is one we recognise as a public body's. Nothing here
 *     re-decides that; there is one rule and it lives in one file.
 *  2. **Hold the content**, if the answer was yes. Held, never deleted.
 *  3. **Write the ticket**, so the order has a reference and two clocks, and
 *     the sender can follow it like anybody else.
 *  4. **Write the tamper-evident row.** The database chains each row to the one
 *     before it, so a missing entry is visible rather than merely hoped
 *     against. This is the record we would hand a court.
 *  5. **Send the one-tap links** to the founder and to the named backup. If
 *     nobody can be emailed yet, the order is still taken and still held — a
 *     missing address is a gap in the desk, not a reason to ignore a court.
 *
 * A failure at step 5 never undoes steps 2 to 4. Content that a court asked us
 * to hide stays hidden even if our email company is having a bad afternoon.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/* ═════════════════════════════════════════════════════════════════════════════
 * 1 · Holding the content
 *
 * There are no listings in the database yet — they arrive with migration 003
 * for listings at stage S2. So the hold is written as a *port*: a named shape
 * with one method, and a stub behind it that records honestly that nothing was
 * held because there is nothing yet to hold.
 *
 * FOR WHOEVER BUILDS S2: wire the real thing with one call, at start-up, in a
 * route handler or a job —
 *
 *     setContentHold({
 *       async hold(input) {
 *         await holdListing(gateway, input.targetId, input.reason);
 *         return { held: true };
 *       },
 *     });
 *
 * Nothing else in this file changes, and the test beside it already proves the
 * hold is asked for on a verified order and not asked for on an unverified one.
 * ═══════════════════════════════════════════════════════════════════════════ */

/** What the hold is being asked to do. */
export type ContentHoldRequest = {
  readonly targetType: OrderTargetType;
  readonly targetId: string;
  /** One sentence for the record, written by the rules file. */
  readonly reason: string;
};

/** Whether the content actually went out of sight. */
export type ContentHoldResult = {
  readonly held: boolean;
  /** Why not, when it was not. Printed in our own log, never on a page. */
  readonly note?: string;
};

/** The one thing this file needs the rest of the site to be able to do. */
export type ContentHoldPort = {
  hold(request: ContentHoldRequest): Promise<ContentHoldResult>;
};

/**
 * The stub that stands in until listings exist.
 *
 * It says `held: false` and says why. It never pretends: a desk that reported
 * a hold that did not happen would be worse than no desk, because the founder
 * would stop checking.
 */
const NOT_WIRED_YET: ContentHoldPort = {
  async hold() {
    return {
      held: false,
      note: "Nothing was hidden: listings arrive at the 50 % checkpoint, so there is no content to hide yet. The order is recorded and the clock is running.",
    };
  },
};

let contentHold: ContentHoldPort = NOT_WIRED_YET;

/** Wire the real hold in. Called once, at start-up, by whoever owns listings. */
export function setContentHold(port: ContentHoldPort): void {
  contentHold = port;
}

/** Put the stub back. Used by the tests, and by nothing else. */
export function resetContentHold(): void {
  contentHold = NOT_WIRED_YET;
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 2 · Who gets the one-tap link
 * ═══════════════════════════════════════════════════════════════════════════ */

/** One person the confirmation goes to. */
export type OrderRecipient = {
  readonly name: string;
  readonly role: string;
  readonly email: string;
};

/**
 * The founder, and the named backup, in that order.
 *
 * Both are read from `src/content/legal/entity.ts`, which is where every fact
 * only the founder can supply lives. Anybody without a published address is
 * left out rather than guessed at — a confirmation sent to an address we made
 * up would be a confirmation nobody ever sees.
 *
 * The backup is `null` today (founder answer 4 says one will be appointed
 * before the 20 % checkpoint), so this returns the founder alone and the
 * backup is skipped without a word. The moment a name and an address are
 * filled in there, the second email starts going out with no other change.
 */
export function orderRecipients(entity: LegalEntity = LEGAL_ENTITY): OrderRecipient[] {
  const people: OrderRecipient[] = [];

  const officer = entity.grievanceOfficer;
  if (officer.email) {
    people.push({ name: officer.name, role: officer.role, email: officer.email });
  }

  // The backup has to be both named and reachable. A name with no address
  // cannot be sent to, and an address with no name is not a named backup.
  //
  // `grievanceBackupEmail` is written as optional here because the founder has
  // not appointed a backup yet, so the field does not exist in
  // `src/content/legal/entity.ts` today. The day a backup is named, one line is
  // added there and this reads it — nothing in this file changes.
  const withEmail = entity as LegalEntity & {
    readonly grievanceBackupEmail?: string | null;
  };
  if (withEmail.grievanceBackup && withEmail.grievanceBackupEmail) {
    people.push({
      name: withEmail.grievanceBackup,
      role: withEmail.grievanceBackupRole ?? "Backup for the lawful-order lane",
      email: withEmail.grievanceBackupEmail,
    });
  }

  return people;
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 3 · The email itself
 * ═══════════════════════════════════════════════════════════════════════════ */

/** Where the site lives, for the links in the message. */
function siteUrl(): string {
  return settingOr("NEXT_PUBLIC_SITE_URL", "https://habitatspot.vercel.app").replace(/\/+$/, "");
}

/** What one confirmation email says. */
export type OrderConfirmationEmail = {
  readonly subject: string;
  readonly text: string;
  /** True when both links were signed. False when there is no signing secret. */
  readonly signed: boolean;
};

/** What the message needs to know. */
export type OrderConfirmationInput = {
  readonly recipient: OrderRecipient;
  readonly reference: string;
  readonly basis: OrderBasis;
  readonly senderName: string;
  readonly senderDomain: string | null;
  readonly orderReference: string | null;
  readonly decision: OrderDecision;
  readonly held: boolean;
};

/**
 * The message the founder reads on a phone at two in the morning.
 *
 * Everything that matters is in the first three lines, because that is all a
 * lock screen shows. The two links are the entire desk: one keeps the content
 * hidden, the other puts it back. Both are signed and both stop working.
 */
export function orderConfirmationEmail(input: OrderConfirmationInput): OrderConfirmationEmail {
  const spec = orderBasisSpec(input.basis);
  const confirm = signOrderLink({ reference: input.reference, action: "confirm" });
  const release = signOrderLink({ reference: input.reference, action: "release" });
  const site = siteUrl();

  const headline = input.held
    ? "The content is already hidden. You are confirming, not acting."
    : "Nothing was hidden automatically. This one needs you to look.";

  const links = confirm && release
    ? [
        "Two taps, and nothing else to do:",
        `Keep it hidden — ${site}/trust/takedown?t=${confirm}`,
        `Put it back — ${site}/trust/takedown?t=${release}`,
        "",
        `Both links stop working in ${hoursInWords(ORDER_LINK_LIFETIME_HOURS)}. After that, sign in and use the tracker.`,
      ]
    : [
        "There are no one-tap links on this message, because the signing secret",
        "(ORDER_LINK_SECRET) has not been set. Sign in and open the ticket instead:",
        `${site}/trust/grievance/${input.reference}`,
      ];

  return {
    signed: Boolean(confirm && release),
    subject: `Lawful order ${input.reference} — ${hoursInWords(input.decision.actHours)} to act`,
    text: [
      headline,
      "",
      `Reference: ${input.reference}`,
      `Basis: ${spec.label}`,
      `From: ${input.senderName}${input.senderDomain ? ` at ${input.senderDomain}` : ""}`,
      input.orderReference ? `Their order number: ${input.orderReference}` : null,
      `Sending domain recognised as a public body's: ${input.decision.domainVerified ? "yes" : "no"}`,
      "",
      input.decision.why,
      "",
      ...links,
      "",
      "Every step of this — the order arriving, the hold, and whichever link you tap — is written into a record that cannot be edited afterwards, and each entry carries a fingerprint of the one before it.",
      "",
      OFFICER.name,
      OFFICER.role,
      "HabitatSpot",
    ]
      .filter((line) => line !== "")
      .join("\n")
      // Two blank lines never help a plain-text message. Collapse them once
      // here rather than fussing over each line above.
      .replace(/\n{3,}/g, "\n\n"),
  };
}

/* ═════════════════════════════════════════════════════════════════════════════
 * 4 · Taking the order in
 * ═══════════════════════════════════════════════════════════════════════════ */

/** What the intake form sends. Checked here, and again by the database. */
const orderSchema = z.object({
  /** The official's name, as they signed it. */
  senderName: z.string().trim().min(1).max(200),
  /** Their own email address. The domain is what decides the automatic hold. */
  senderEmail: z.string().trim().min(3).max(320),
  /** Their case or file number, if they gave one. */
  orderReference: z.string().trim().max(200).optional(),
  /** Which of the six grounds. */
  basis: z.string().trim().min(1),
  /** What the order is about. */
  targetType: z.enum(["listing", "message", "conversation", "account"]),
  /** The identifier of the content, read out of the web address they pasted. */
  targetId: z.uuid(),
  /** The order itself, in their words, or the text of the direction. */
  body: z.string().trim().min(1).max(5000),
});

export type SubmitOrderInput = z.input<typeof orderSchema> & {
  /** Built by a route handler, never anywhere else. */
  readonly gateway: TicketGateway;
  /** The fingerprint of the caller's address. Never a raw address. */
  readonly addressKey: string | null;
  /** The signed-in account, when there is one. An official rarely has one. */
  readonly accountId?: string | null;
};

/** Why an order was not taken. */
export type OrderRefusal = {
  readonly ok: false;
  readonly reason: "not-understood" | "could-not-save";
  readonly message: string;
};

/** What comes back once an order is on the record. */
export type OrderReceipt = {
  readonly ok: true;
  /** The reference the sender keeps. */
  readonly reference: string;
  /** What the rules decided, so the screen can print it honestly. */
  readonly decision: OrderDecision;
  /** True when the content really did go out of sight. */
  readonly held: boolean;
  /** How many people were sent a one-tap link. Zero is a real answer. */
  readonly confirmationsSent: number;
  /** True when the tamper-evident row was written. */
  readonly logged: boolean;
};

export type OrderOutcome = OrderReceipt | OrderRefusal;

/**
 * Take a lawful order.
 *
 * Counted against `api_route` — sixty a minute per address — and no tighter.
 * A court that has to send four orders in a morning must never be told to come
 * back later, and the desk is not a place worth flooding: everything it does is
 * written into a record that cannot be edited.
 */
export const submitLawfulOrder: ServerAction<SubmitOrderInput, OrderOutcome> = withLimit(
  "api_route",
  (input) => ({ accountId: input.accountId ?? null, addressKey: input.addressKey }),
  async (input): Promise<OrderOutcome> => {
    const parsed = orderSchema.safeParse(input);
    if (!parsed.success || !isOrderBasis(parsed.data.basis)) {
      return {
        ok: false,
        reason: "not-understood",
        message:
          "Fill in your name, your official email address, the web address of the content and the ground the order is made on.",
      };
    }

    const order = parsed.data;
    const basis = order.basis as OrderBasis;

    // Step 1 — one rule, in one file. Nothing below second-guesses it.
    const decision = decideOnOrder({
      senderEmail: order.senderEmail,
      basis,
      targetType: order.targetType,
    });

    // Step 2 — hold it, before anything slower happens. A hold that fails is
    // recorded and does not stop the rest: the order still gets a reference and
    // still reaches the founder.
    let held = false;
    if (decision.holdNow) {
      try {
        const result = await contentHold.hold({
          targetType: order.targetType,
          targetId: order.targetId,
          reason: decision.why,
        });
        held = result.held;
        if (!result.held && result.note) console.warn(`Lawful order: ${result.note}`);
      } catch {
        console.warn("Lawful order: the hold could not be applied. The order is still recorded.");
      }
    }

    // Step 3 — the ticket, on the lane this ground runs on.
    const now = new Date();
    const actHours = actHoursFor(basis);
    const hourInMs = 60 * 60 * 1000;

    let reference: string;
    try {
      const receipt = await createGrievanceTicket(input.gateway, {
        ticket: {
          kind: "grievance",
          // The tracker deliberately shows nothing revealing, so an unknown
          // category prints as "A complaint" there. That is the right answer
          // for a page anybody holding the link can open.
          category: "lawful_order",
          subject: `Lawful order — ${orderBasisSpec(basis).label}`,
          acknowledgeDueAt: new Date(
            now.getTime() + LAWFUL_ORDER_CLOCK.acknowledgeHours * hourInMs,
          ).toISOString(),
          resolveDueAt: new Date(now.getTime() + actHours * hourInMs).toISOString(),
        },
        name: order.senderName,
        email: order.senderEmail,
        body: order.body,
        regionClass: "other",
      });
      reference = receipt.reference;
    } catch {
      return {
        ok: false,
        reason: "could-not-save",
        message:
          "We could not record that just now. Nothing was sent to anybody. Send it again in a moment, or write to the grievance officer.",
      };
    }

    // Step 4 — the tamper-evident row. The two chain columns are filled in by
    // the database itself; whatever a caller sends for them is thrown away, so
    // the placeholder below is only there because the column cannot be empty.
    let logged = false;
    try {
      const { error } = await input.gateway.db.from("takedown_log").insert({
        sender: order.senderName,
        sender_domain: decision.senderDomain ?? "unreadable",
        domain_verified: decision.domainVerified,
        order_reference: order.orderReference ?? null,
        action: decision.action,
        target_type: order.targetType,
        target_id: order.targetId,
        row_hash: "0".repeat(64),
      });
      logged = !error;
      if (error) console.warn("Lawful order: the tamper-evident row was refused.");
    } catch {
      console.warn("Lawful order: the tamper-evident row could not be written.");
    }

    // Step 5 — the one-tap links.
    const confirmationsSent = await sendConfirmations({
      reference,
      basis,
      senderName: order.senderName,
      senderDomain: decision.senderDomain,
      orderReference: order.orderReference ?? null,
      decision,
      held,
    });

    return { ok: true, reference, decision, held, confirmationsSent, logged };
  },
);

/**
 * Send one message per recipient, and count how many were accepted.
 *
 * Never throws. A court order that arrived is a court order that arrived,
 * whatever our email company thinks about it.
 */
async function sendConfirmations(
  facts: Omit<OrderConfirmationInput, "recipient">,
): Promise<number> {
  const people = orderRecipients();
  if (people.length === 0) {
    console.warn(
      "Lawful order: nobody could be told. No published address for the grievance officer, and no named backup yet.",
    );
    return 0;
  }

  const email = getEmailService();
  if (!email.ready) {
    console.warn("Lawful order: no email settings, so no confirmation was sent.");
    return 0;
  }

  let sent = 0;
  for (const recipient of people) {
    const message = orderConfirmationEmail({ ...facts, recipient });
    try {
      await email.send({ to: recipient.email, subject: message.subject, text: message.text });
      sent += 1;
    } catch {
      console.warn(`Lawful order: the confirmation to ${recipient.role} was not accepted.`);
    }
  }
  return sent;
}

/** The six grounds, re-exported so a page has one import for the whole desk. */
export { ORDER_BASES };
