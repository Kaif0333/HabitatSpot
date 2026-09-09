import { href } from "@/lib/href";

import type { HelpSection } from "./types";

/**
 * Money and payments — what is free, what the two paid things do, and what
 * happens when somebody stops paying.
 *
 * No price is written here. Prices live in one place, the pricing page, which
 * reads them from the admin configuration; a number typed into a help answer
 * would be out of date the first time one changed.
 */
export const PAYMENTS_HELP: HelpSection = {
  id: "payments",
  title: "Money and payments",
  blurb:
    "What is free and stays free, what a subscription and a featured slot actually do, why a phone number in chat is hidden, and how refunds work.",
  answers: [
    {
      slug: "what-does-habitatspot-cost",
      question: "What does HabitatSpot cost?",
      summary:
        "Nothing at all for anyone looking. Owners and employers can buy a subscription or a featured slot; everything else is free.",
      answer: [
        "Seekers and candidates never pay us anything. Searching, every filter, the map, reading a listing or a job in full, saving, alerts, chatting and applying are free for good.",
        "On the advertising side, posting listings and jobs, editing them, replying to everybody who writes to you and using the dashboard are free too — one live listing on a brand-new account, five once it is three days old and its email address is confirmed. Two things are paid: Premium, a monthly subscription, and Spotlight, a featured slot in one area for one cycle.",
        "The prices are on the pricing page, shown with tax included, and cancelling takes two taps.",
      ],
      keywords: ["price", "cost", "free", "subscription", "premium", "spotlight", "charges", "fees", "plan", "billing"],
      popular: true,
      seeAlso: [
        { label: "Prices, in full", href: href("/pricing") },
        { label: "Refunds and cancellation", href: href("/legal/refunds") },
      ],
      sources: [
        { kind: "rule", where: "Product rules 5.1 — the whole business model: who buys what, and what stays free" },
        { kind: "rule", where: "Product rules 5.3 — prices are shown with tax included, and cancelling takes two taps" },
        { kind: "rule", where: "Product rules 5.4 — money is asked for in exactly one place, inline in the chat" },
        {
          kind: "rule",
          where: "Product rules 4.8 — the trust ladder: one listing on a brand-new account, five at the next rung",
        },
      ],
    },
    {
      slug: "why-is-the-number-in-my-chat-hidden",
      question: "Why is the phone number in my message hidden?",
      summary:
        "Contact details are hidden in both directions until the owner or employer opens that conversation. The real digits are never stored anywhere the other side can read them.",
      answer: [
        "Every message goes through the redactor on the server before it is stored, in both directions. Anything shaped like a phone number, an email address, a payment handle, a social handle or a link becomes a locked chip. The sender is shown a short note explaining why, so nobody thinks their message failed to send.",
        "The real values sit in a table with no read permission at all. The only way to open them is the unlock, which the owner or employer buys for one conversation. Once a conversation is opened it stays open for good, even if that subscription later ends.",
        "It is honest to say this catches most of it and not all of it. Somebody determined will spell a number out in a way no filter catches. That is why the answer to a stranger asking for money is the report form, not a cleverer filter.",
      ],
      keywords: [
        "hidden",
        "masked",
        "phone number",
        "contact",
        "unlock",
        "unhide",
        "chips",
        "email hidden",
        "blocked number",
      ],
      seeAlso: [
        { label: "What Premium includes", href: href("/pricing") },
        { label: "Why contact masking exists", href: href("/trust") },
      ],
      sources: [
        {
          kind: "rule",
          where:
            "Product rules 4.3 — contact masking: redacted before storage, the real spans in a table with no read policy, unlocked by the paying side",
        },
        {
          kind: "case",
          where: "Edge-case register #19 — a phone number typed in chat is masked before it is stored, in both directions",
        },
        {
          kind: "case",
          where:
            "Edge-case register #22 — repeated attempts to get around masking: a soft warning, then a daily cap, then the queue",
        },
      ],
    },
    {
      slug: "do-i-lose-unlocked-contacts-if-i-cancel",
      question: "If I cancel Premium, do I lose the contacts I already unlocked?",
      summary:
        "No. Every contact you have already unlocked stays visible for good, in every subscription state, cancelled included.",
      answer: [
        "Unlocks are yours once bought. Cancelling, a failed renewal or simply letting a subscription lapse never takes one away.",
        "What stops is new unlocks, the instant alerts and the analytics. A cancellation runs to the end of the period you have already paid for. If a renewal merely fails, everything keeps working while the charge is retried, with one plain banner and one email — no lock-out drama.",
      ],
      keywords: ["cancel", "unlock", "premium", "subscription", "lapse", "renewal failed", "lose access", "expired"],
      seeAlso: [{ label: "What Premium includes", href: href("/pricing") }],
      sources: [
        {
          kind: "rule",
          where:
            "Product rules 5.6 — subscription states: unlocks already bought are never taken away, in any state",
        },
        {
          kind: "case",
          where: "Edge-case register #26 — an owner unlocks a contact and then cancels: everything unlocked stays visible forever",
        },
        {
          kind: "case",
          where: "Edge-case register #34 — a failed renewal keeps everything working while it retries, with one banner and one email",
        },
      ],
    },
    {
      slug: "does-paying-move-me-to-the-top",
      question: "Does paying push my listing to the top?",
      summary:
        "Only a featured slot does, and it is labelled 'Featured · Paid placement' everywhere it appears. Premium is a tie-break, never a position.",
      answer: [
        "Premium breaks a tie between listings already close to each other in the same distance band. It cannot lift a listing above a better match for what somebody searched for, and it is not sold as a ranking lever.",
        "A Spotlight slot is the one thing that buys position. It lasts one cycle in one area, and it is labelled as paid on every card, every list row and every chat row, on a phone as well as on a computer. Paid placement that is not labelled is an advertisement pretending to be a result, and that is the thing we are trying not to be.",
      ],
      keywords: ["ranking", "top", "boost", "premium", "spotlight", "featured", "position", "promote", "first"],
      seeAlso: [{ label: "What each product does and does not include", href: href("/pricing") }],
      sources: [
        {
          kind: "rule",
          where:
            "Product rules 5.2 — Premium never guarantees a position; only a Spotlight slot buys one, and the labels stay distinct",
        },
        { kind: "rule", where: "Product rules, rule 7 — paid placement is always labelled, on mobile too" },
      ],
    },
    {
      slug: "spotlight-slot-got-no-views",
      question: "My Spotlight slot got no views. Do I get my money back?",
      summary:
        "Yes, automatically and in full. Zero Spotlight views in 48 hours triggers the refund and an email explaining it. Nobody has to ask.",
      answer: [
        "A slot that never displayed is our failure rather than a purchase you regret, so it is refunded without anybody opening a ticket for it.",
        "The other two outcomes are written on the Spotlight page before anyone pays. A featured listing that is reported mid-cycle is never hidden automatically — it is pushed down with an 'Under review' chip and reaches a person. Cleared, and the fee is credited to your next cycle. Upheld, and it is forfeited.",
      ],
      keywords: ["spotlight", "refund", "featured", "no views", "slot", "money back", "credit", "under review"],
      seeAlso: [{ label: "Refunds and cancellation", href: href("/legal/refunds") }],
      sources: [
        {
          kind: "case",
          where:
            "Edge-case register #38 — zero Spotlight views in 48 hours triggers an automatic full refund with an email; no one has to ask",
        },
        {
          kind: "case",
          where:
            "Edge-case register #39 — a Spotlight listing reported mid-cycle is de-ranked, not auto-hidden; cleared means a credit, upheld means forfeited",
        },
        { kind: "rule", where: "Product rules 5.5 — the refund outcomes are published before anyone pays" },
      ],
    },
    {
      slug: "refund-for-this-month",
      question: "Can I have a refund for this month's subscription?",
      summary:
        "Normally no, and the refunds policy says exactly that before you buy. The exception is our own failure, which is refunded without argument.",
      answer: [
        "A month already used is not refunded. That is written on the refunds page, in those words, before the payment screen — a policy that only turns up afterwards is not a policy.",
        "Where the failure is ours — a slot that never showed, a feature that did not work — the money comes back and you do not have to make a case for it.",
      ],
      keywords: ["refund", "money back", "cancel", "charged", "billing", "policy", "invoice"],
      seeAlso: [{ label: "Refunds and cancellation", href: href("/legal/refunds") }],
      sources: [
        {
          kind: "case",
          where:
            "Edge-case register #42 — a refund for the current month: the policy says no except for platform failure, and says so before the purchase",
        },
        { kind: "rule", where: "Product rules 5.5 — platform failures are refunded without argument" },
      ],
    },
  ],
};
