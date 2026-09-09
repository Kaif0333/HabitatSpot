import type { BadgeKind } from "@/components/visuals/svg/Badges";
import { MODE_REGISTRY, type Mode } from "@/features/mode-registry";

/**
 * The words the six shared marketing sections say, mode by mode.
 *
 * Plain English, because a founder will read this file:
 *
 *  - Stay, Buy and Jobs share six sections — the category tiles, how it works,
 *    the trust bento, the safety strip, the owner-or-employer band and the
 *    zero-brokerage promise. They are built once so a fix lands on all three
 *    pages at the same time.
 *  - What makes each one feel like its own mode is the words, and the words
 *    live here. Anything that is already a fact about a mode — what one item
 *    is called, who is on the other end of the chat, what the post button
 *    says, which categories exist — is NOT copied here. It is read from
 *    `src/features/mode-registry.ts` at the moment the section is drawn, so
 *    there is only ever one copy of it.
 *  - Every claim below is one we can stand behind. The promises are quoted
 *    from `03-product-spec.md` §1 and §4.1 rather than reworded, because those
 *    sentences are the legal position of the business.
 *
 * Nothing in this file is styling. It is only what a person reads.
 */

/** The registry facts a sentence is allowed to borrow. */
function words(mode: Mode) {
  const entry = MODE_REGISTRY[mode];
  return {
    /** "owner" in Stay and Buy, "employer" in Jobs */
    counterparty: entry.counterparty,
    /** "stay" / "property" / "job" */
    itemNoun: entry.itemNoun,
    itemNounPlural: entry.itemNounPlural,
  };
}

/* ---------------------------------------------------------------------------
   1 · Category tiles
   ------------------------------------------------------------------------ */

export type CategoryCopy = {
  overline: string;
  heading: string;
  lead: string;
  /**
   * A category that has no approved photograph yet still deserves a way in.
   * One quiet line under the grid, rather than a tile with nothing in it.
   */
  extra?: { before: string; label: string; slug: string; after: string };
};

export const CATEGORY_COPY: Record<Mode, CategoryCopy> = {
  stay: {
    overline: "Categories",
    heading: "One bed, or the whole house.",
    lead: `The same site covers a single bed in a shared room and a house taken for a year. Pick the shape you are after and the search opens with it already set — and with the ${words("stay").counterparty} on the other end of every listing.`,
  },
  buy: {
    overline: "Categories",
    heading: "Land, plots and built property.",
    lead: "Each category opens the search with the filters that matter to it: plot area and land classification for a field, rooms and floor for a built home. Price per unit is shown on every card, so nothing hides behind a total.",
  },
  jobs: {
    overline: "Categories",
    heading: "Every kind of work, in one list.",
    lead: "A warehouse shift and a software role sit in the same list, in the same size of type, with pay on the card wherever the employer stated it. Nothing here is ranked above anything else.",
    extra: {
      before: "Work from anywhere?",
      label: "Remote roles",
      slug: "remote",
      after: "are listed too, and they use the same three fields.",
    },
  },
};

/* ---------------------------------------------------------------------------
   2 · How it works
   ------------------------------------------------------------------------ */

export type HowItWorksCopy = { heading: string; lead: string };

export const HOW_IT_WORKS_COPY: Record<Mode, HowItWorksCopy> = {
  stay: {
    heading: "Search, message the owner, go and see it.",
    lead: "Three steps, no wizard and no call centre. Nobody rings you: the whole conversation happens in writing, on this site, and you decide when to share a number.",
  },
  buy: {
    heading: "Search, message the owner, walk the plot.",
    lead: "Three steps. Read the papers in your own time, walk the land before any money moves, and keep the whole conversation here where you can scroll back through it.",
  },
  jobs: {
    heading: "Find the work, message the employer, get hired.",
    lead: "Three steps. Applying costs nothing, replies land in the same chat as the application, and there is no fee at any point in it — not to us, and not to anybody else.",
  },
};

/* ---------------------------------------------------------------------------
   3 · Trust bento
   ------------------------------------------------------------------------ */

export type TrustCopy = {
  overline: string;
  heading: string;
  /** The two badges shown in the wide cell, drawn by the approved badge set. */
  badges: readonly [BadgeKind, BadgeKind];
  declared: { title: string; body: string };
  masking: { title: string; body: string };
  money: { title: string; body: string };
  never: { title: string; items: readonly string[] };
};

export const TRUST_COPY: Record<Mode, TrustCopy> = {
  stay: {
    overline: "What we check, and what we do not",
    heading: "Owner-declared, and we say so on the listing.",
    badges: ["owner", "operator"],
    declared: {
      title: "Every badge names who said it.",
      body: "Direct Owner means the person posting says they own the place. Operator means a PG or hostel run as a business, so a real operator is not mistaken for a broker. Both are the poster's own word, printed as their word.",
    },
    masking: {
      title: "Your number stays yours.",
      body: "Messages stay on this site. Phone numbers, email addresses and payment handles are hidden in both directions until the owner unlocks the conversation, and that rule is held by the database rather than by the screen.",
    },
    money: {
      title: "Money never moves through us.",
      body: "There is no booking, no deposit and no token here. We never hold a rupee of yours and we never pass one between two people. The only money we take is from an owner who chooses to pay for Premium or Spotlight.",
    },
    never: {
      title: "What we never do.",
      items: [
        "Take a commission on your rent.",
        "Verify a document, an identity or an income — and we never claim we did.",
        "Sell, rent or hand over your contact details.",
        "Let a paid slot sit in the results without the words Featured · Paid placement.",
      ],
    },
  },

  buy: {
    overline: "What we check, and what we do not",
    heading: "Owner-declared, and we say so on the listing.",
    badges: ["owner", "agent"],
    declared: {
      title: "Every badge names who said it.",
      body: "Direct Owner is the seller's own word. A registration number shown against an agent means the number matched a public register, and nothing more. Direct Owner Only is switched on by default in the search, so an agent has to be asked for.",
    },
    masking: {
      title: "Your number stays yours.",
      body: "Messages stay on this site. Phone numbers, email addresses and payment handles are hidden in both directions until the owner unlocks the conversation, and that rule is held by the database rather than by the screen.",
    },
    money: {
      title: "Money never moves through us.",
      body: "No advance, no token, no escrow. We never hold your money and we never pass it between two people. The only money we take is from an owner who chooses to pay for Premium or Spotlight.",
    },
    never: {
      title: "What we never do.",
      items: [
        "Take a cut of a sale.",
        "Verify a title, an encumbrance or a survey — every boundary here is indicative, drawn by the owner.",
        "Sell, rent or hand over your contact details.",
        "Let a paid slot sit in the results without the words Featured · Paid placement.",
      ],
    },
  },

  jobs: {
    overline: "What we check, and what we do not",
    heading: "Employer-declared, and we say so on the post.",
    badges: ["hired", "featured"],
    declared: {
      title: "Every badge names who said it.",
      body: "A business number means a number was typed in and its shape checked. A confirmed company email means a code was answered at that company's own domain. Hired here is counted only when a candidate confirms a hire in chat — no count, no badge.",
    },
    masking: {
      title: "Your number stays yours.",
      body: "Applications and replies stay on this site. Phone numbers, email addresses and payment handles are hidden in both directions until the employer unlocks the conversation, and that rule is held by the database rather than by the screen.",
    },
    money: {
      title: "Money never moves through us.",
      body: "A candidate is never charged, by us or by an employer. We never hold money and we never pass it between two people. The only money we take is from an employer who chooses to pay for Premium or Spotlight.",
    },
    never: {
      title: "What we never do.",
      items: [
        "Take a placement fee, or a cut of a salary.",
        "Verify a company, an identity or a pay figure — and we never claim we did.",
        "Sell, rent or hand over your contact details.",
        "Let a paid slot sit in the results without the words Featured · Paid placement.",
      ],
    },
  },
};

/* ---------------------------------------------------------------------------
   4 · The safety strip
   ------------------------------------------------------------------------ */

export type SafetyCopy = {
  heading: string;
  body: string;
  scriptsTitle: string;
  /** Real lines people are sent. Naming them is what makes them stop working. */
  scripts: readonly string[];
  reportLabel: string;
};

export const SAFETY_COPY: Record<Mode, SafetyCopy> = {
  stay: {
    heading: "Never pay before visiting.",
    body: "No token, no advance and no booking fee until you have stood in the room and met the owner. HabitatSpot never collects money and never sends booking codes, so a message that asks for either did not come from us.",
    scriptsTitle: "What the ask usually sounds like",
    scripts: [
      "“Send a token today or the room goes to someone else.”",
      "“Pay the caretaker a site-visit charge and I will open the flat.”",
      "“Transfer one month in advance and I will share the address.”",
    ],
    reportLabel: "Report a listing that asks for money",
  },
  buy: {
    heading: "Never pay before visiting.",
    body: "Walk the land and read the papers first. No owner here should ask you for money to arrange a visit, and no boundary on this site is a survey. HabitatSpot never collects money and never holds a deposit.",
    scriptsTitle: "What the ask usually sounds like",
    scripts: [
      "“Pay a booking amount to hold the plot until Sunday.”",
      "“The registration fee has to be transferred before I show the documents.”",
      "“Send the advance and the papers will be couriered to you.”",
    ],
    reportLabel: "Report a listing that asks for money",
  },
  jobs: {
    heading: "Never pay to get a job.",
    body: "No employer on HabitatSpot may charge a candidate, for anything. There is no registration fee, no training charge, no uniform deposit and no security amount. If money is asked for at any point, that is the moment to walk away.",
    scriptsTitle: "What the ask usually sounds like",
    scripts: [
      "“Pay the registration fee to confirm your interview slot.”",
      "“Buy the uniform and the identity card through us first.”",
      "“Send a refundable deposit and the offer letter goes out today.”",
    ],
    reportLabel: "Report a job that asks for money",
  },
};

/* ---------------------------------------------------------------------------
   5 · The owner / employer band
   ------------------------------------------------------------------------ */

export type OwnerCopy = {
  heading: string;
  lead: string;
  facts: readonly string[];
  /** The quiet second button. The loud one is the mode's own post button. */
  secondaryLabel: string;
};

export const OWNER_COPY: Record<Mode, OwnerCopy> = {
  stay: {
    heading: "Own the place? Put it up yourself.",
    lead: "A room, a bed in a PG, a flat or a whole house. Posting takes a few minutes, costs nothing, and the person who replies is talking to you and not to an agency.",
    facts: [
      "Posting is free, and it stays free.",
      "Your phone number is never shown. Seekers reach you in chat.",
      "Close the listing the day the room is taken — one tap, no notice period.",
    ],
    secondaryLabel: "See what Premium adds",
  },
  buy: {
    heading: "Selling land? Put it up yourself.",
    lead: "A plot, a field, a house or a farmhouse. You draw the boundary, you set the price per unit, and buyers reach you directly instead of through three people who each want a cut.",
    facts: [
      "Posting is free, and it stays free.",
      "You draw the boundary yourself, and it is labelled indicative, never a survey.",
      "Your phone number is never shown. Buyers reach you in chat.",
    ],
    secondaryLabel: "See what Premium adds",
  },
  jobs: {
    heading: "Hiring? Put the job up yourself.",
    lead: "One shift or one hundred. Write the role, say the pay, and applications arrive in the same chat you answer them in — with no agency between you and the person who wants the work.",
    facts: [
      "Posting a job is free. Candidates are never charged, by us or by you.",
      "Applications arrive in chat, with contact details hidden both ways.",
      "A post runs for 30 days, then expires until you renew it.",
    ],
    secondaryLabel: "See what Premium adds",
  },
};

/* ---------------------------------------------------------------------------
   6 · The zero-brokerage promise
   ------------------------------------------------------------------------ */

export type PromiseLine = { title: string; body: string };

export type BrokerageCopy = { overline: string; lines: readonly [PromiseLine, PromiseLine, PromiseLine] };

/**
 * The three promises the whole business is built on. The first line of each is
 * the wording used on the front door, word for word — this strip is the same
 * promise, said again on the page where it has to be true.
 */
export const BROKERAGE_COPY: Record<Mode, BrokerageCopy> = {
  stay: {
    overline: "The promise",
    lines: [
      {
        title: "No brokerage.",
        body: "We take no cut of your rent and charge the owner no commission. A seeker pays us nothing, ever.",
      },
      {
        title: "No money between users.",
        body: "No deposit, no token, no booking. Money never moves between two people through this site.",
      },
      {
        title: "You talk to the owner yourself.",
        body: "Chat happens here, with numbers and email addresses hidden both ways until the owner unlocks the conversation.",
      },
    ],
  },
  buy: {
    overline: "The promise",
    lines: [
      {
        title: "No brokerage.",
        body: "We take no cut of a sale and charge the owner no commission. A buyer pays us nothing, ever.",
      },
      {
        title: "No money between users.",
        body: "No advance, no token, no escrow. Money never moves between two people through this site.",
      },
      {
        title: "You talk to the owner yourself.",
        body: "Chat happens here, with numbers and email addresses hidden both ways until the owner unlocks the conversation.",
      },
    ],
  },
  jobs: {
    overline: "The promise",
    lines: [
      {
        title: "No brokerage.",
        body: "We take no placement fee and no cut of a salary. A candidate pays us nothing, ever, and no employer may charge one.",
      },
      {
        title: "No money between users.",
        body: "No fee, no deposit, no charge for a uniform or a test. Money never moves between two people through this site.",
      },
      {
        title: "You talk to the employer yourself.",
        body: "Chat happens here, with numbers and email addresses hidden both ways until the employer unlocks the conversation.",
      },
    ],
  },
};

export { words as registryWords };
