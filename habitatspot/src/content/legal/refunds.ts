import type { LegalDocument } from "./types";
import { LEGAL_VERSIONS } from "./versions";

/**
 * Refunds and cancellation.
 *
 * This is the page the payment company reads before it will let money be
 * taken, so it has to carry the registered name, the registration number, the
 * registered address and a support address. All four are printed from
 * `entity.ts` through the company-details block, never typed in here.
 */
export const REFUNDS_DOCUMENT: LegalDocument = {
  slug: "refunds",
  name: "Refunds and cancellation",
  metaDescription:
    "Cancel a HabitatSpot subscription in two taps at any time. A Spotlight slot that never displayed is refunded automatically. Complaints acknowledged in 48 hours, resolved in 30 days.",
  lead: "What you can buy, how to stop paying for it, and exactly when money comes back. Seekers and candidates never pay us anything, so none of this applies to them.",
  who: "Owners, sellers and employers — the only people who ever pay us",
  versions: LEGAL_VERSIONS.refunds,
  sections: [
    {
      id: "what-you-can-buy",
      heading: "What there is to buy",
      blocks: [
        {
          kind: "paragraph",
          text: "Two things, and nothing else. Both are bought by the person advertising, never by the person looking.",
        },
        {
          kind: "records",
          fields: ["What it gives you", "How it is billed"],
          rows: [
            {
              title: "Premium",
              values: [
                "Unlimited contact unlocks, instant alerts when somebody writes to you, a tie-break in ranking against an otherwise equal listing, the Premium label, your own numbers, and higher photograph and listing limits.",
                "Monthly, renewing automatically until you cancel.",
              ],
            },
            {
              title: "Spotlight",
              values: [
                "One of three featured positions in one micro-market for one cycle — a week in Stay and Jobs, four weeks in Buy — labelled 'Featured · Paid placement' wherever it appears.",
                "A single payment per cycle. It does not renew by itself.",
              ],
            },
          ],
        },
        {
          kind: "paragraph",
          text: "Both buy attention and tools. Neither buys a tenant, a buyer, a hire, or a promise that anybody will write to you. We say that here because it is the honest thing to say before you pay, not afterwards.",
        },
      ],
    },
    {
      id: "cancelling",
      heading: "Cancelling",
      blocks: [
        {
          kind: "callout",
          label: "The rule",
          text: "You can cancel a subscription at any time, in two taps, from your own dashboard. There is no notice period, no cancellation charge, and nobody to talk to first.",
        },
        {
          kind: "paragraph",
          text: "Cancelling stops the next payment. You keep everything Premium gives you until the end of the period you have already paid for, and then the account quietly returns to the free tier — your listings stay up, your conversations stay readable, and nothing is deleted.",
        },
        {
          kind: "paragraph",
          text: "A Spotlight slot is bought one cycle at a time and does not renew on its own, so there is nothing to cancel. If you cancel a cycle that has not started, it is refunded in full.",
        },
      ],
    },
    {
      id: "refunds",
      heading: "Refunds — the rule, and its two exceptions",
      blocks: [
        {
          kind: "paragraph",
          text: "The period you are in the middle of is not refunded, because you had the use of it. That is the general rule, and there are two exceptions where the money comes back without you having to argue for it.",
        },
        {
          kind: "list",
          ordered: true,
          items: [
            "If the site failed and you could not use what you paid for — an outage, or a fault of ours that stopped Premium working — we refund the days you lost, whether or not you noticed and asked. Where the fault is ours we would rather refund too much than too little.",
            "If a Spotlight slot never displayed, the whole payment is refunded automatically. We know when a slot did not run, because we record every impression it was supposed to get, so the refund is triggered by our own records and not by your complaint.",
          ],
        },
        {
          kind: "paragraph",
          text: "A refund goes back to the card, account or handle it was paid from. Our side of it is done the same working day; the payment company and your bank usually take five to seven working days after that, and we cannot make them faster.",
        },
        {
          kind: "paragraph",
          text: "We do not refund a period because a listing did not get the response you hoped for, and we do not refund an account we ended for asking a candidate for money, for a listing that was not real, or for pretending to be somebody else.",
        },
      ],
    },
    {
      id: "how-to-ask",
      heading: "How to ask for a refund",
      blocks: [
        {
          kind: "list",
          ordered: true,
          items: [
            "Open your dashboard, then Premium or Spotlight, and find the payment in the list.",
            "Choose 'Ask for a refund' beside it and pick a reason. A ticket number appears at once.",
            "You get an email confirming it within 48 hours, and an answer within 30 days — usually the same week.",
          ],
        },
        {
          kind: "paragraph",
          text: "If you would rather not use the form, the grievance desk on this site reaches the same person and starts the same clock.",
        },
      ],
    },
    {
      id: "invoices",
      heading: "Prices, tax and invoices",
      blocks: [
        {
          kind: "paragraph",
          text: "Every price on HabitatSpot is shown with tax already included, before you pay. Nothing is added at the last screen. An invoice is issued for every payment, carrying the business's registered details and tax number, and you can download it from your dashboard at any time. Payment and tax records are kept for eight years because tax law requires it.",
        },
        {
          kind: "paragraph",
          text: "Card and bank details never reach our servers. The payment screen is the payment company's own, and what comes back to us is only whether the payment succeeded.",
        },
      ],
    },
    {
      id: "complaints",
      heading: "Consumer complaints",
      blocks: [
        {
          kind: "callout",
          label: "The clocks we hold ourselves to",
          text: "Every complaint is acknowledged within 48 hours and resolved within 30 days. A complaint about somebody pretending to be you, about your own work being copied, or about misinformation is answered within 72 hours.",
        },
        {
          kind: "paragraph",
          text: "Complaints go to the named officer on the grievance desk, not to a shared inbox. You get a ticket number and you can follow it with that number alone, without signing in. If we miss a clock, say so on the same ticket and it goes to the top of the queue.",
        },
        {
          kind: "paragraph",
          text: "Going to us first is not a condition of going anywhere else. You keep every right you have under consumer law, including the right to take a complaint to the consumer forum where you live.",
        },
      ],
    },
    {
      id: "chargebacks",
      heading: "If you ask your bank to reverse a payment",
      blocks: [
        {
          kind: "paragraph",
          text: "Please talk to us first — a refund from us is faster than a reversal through a bank, and it does not put the account on hold. If a reversal is raised, Premium pauses on that account while the payment company decides, and it comes back on its own if the payment stands. Nothing is deleted at any point.",
        },
      ],
    },
    {
      id: "who-you-are-paying",
      heading: "Who you are paying",
      blocks: [
        {
          kind: "paragraph",
          text: "These are the details of the business behind HabitatSpot. They are printed here from the single place they are recorded, so this page, the invoices and the terms of use cannot disagree.",
        },
        { kind: "slot", slot: "company-details" },
      ],
    },
  ],
};
