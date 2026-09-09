import { href } from "@/lib/href";

import type { HelpSection } from "./types";

/**
 * Buy & Sell Property — papers, boundaries, and who you are actually talking to.
 *
 * Five answers, not six. There are five real questions here; a sixth would be
 * one we made up to square off the page. See the note in `types.ts`.
 */
export const BUY_HELP: HelpSection = {
  id: "buy",
  mode: "buy",
  title: "Buy & Sell Property",
  blurb:
    "Plots, flats and houses — what we checked (very little), what the boundary drawing is worth, and where the real answers live.",
  answers: [
    {
      slug: "did-you-check-the-property-papers",
      question: "Have you checked the papers on this property?",
      summary:
        "No. We never look at a title, an encumbrance certificate or any other document. Everything on a property listing is owner-declared.",
      answer: [
        "HabitatSpot is an advertising medium. We are not a broker, agent, promoter or employer, we never take a commission, and money never moves between users through this site. That includes the papers: we do not hold them, read them or form a view on them.",
        "The sentence printed on every plot says what to do instead — verify title and encumbrance through the official land records before any payment. That office is the only place an answer counts, and asking it costs very little next to what a property costs.",
        "Take your own lawyer through the documents before any money changes hands, not after.",
      ],
      keywords: [
        "title",
        "papers",
        "documents",
        "encumbrance",
        "ec",
        "registry",
        "land records",
        "khata",
        "patta",
        "legal check",
        "verified",
      ],
      popular: true,
      seeAlso: [
        { label: "What we checked and what we did not", href: href("/trust") },
        { label: "Terms of use", href: href("/legal/terms") },
      ],
      sources: [
        {
          kind: "rule",
          where: "Product rules, rule 3 — zero liability: we never verify title, identity, income or a company",
        },
        {
          kind: "rule",
          where: "Product rules 4.1 — the exact sentence printed on every plot, about title and encumbrance",
        },
      ],
    },
    {
      slug: "is-the-plot-boundary-accurate",
      question: "Is the boundary drawn on the map accurate?",
      summary:
        "It is the owner's own drawing, not a survey. We work out its area and show that against the area they typed in, and that is the whole of what we do.",
      answer: [
        "Every outline carries the same line: indicative boundary drawn by the owner, not a survey. Two people can draw the same field differently, and neither drawing moves a boundary stone.",
        "The site does one useful thing with it. It calculates the area of the shape and compares it with the area declared; more than a tenth apart and the listing shows a mismatch. An outline that is impossible — lines crossing themselves, or hundreds of acres in a city — is held for review before anybody sees it.",
        "Treat the drawing as a way to find the plot, and the land records office as the way to know its edges.",
      ],
      keywords: ["boundary", "outline", "survey", "map", "area", "acres", "guntha", "mismatch", "plot"],
      sources: [
        {
          kind: "rule",
          where: "Product rules 4.1 — 'Indicative boundary drawn by the owner. Not a survey.' on every plot",
        },
        {
          kind: "case",
          where:
            "Edge-case register #11 — a nonsense boundary: the area is computed anyway, a mismatch is shown, absurd ones are held",
        },
      ],
    },
    {
      slug: "seller-wants-a-token-amount",
      question: "The seller wants a token amount today to keep it for me.",
      summary:
        "No money passes between two people through HabitatSpot, and a token paid before the papers are read is the hardest money in the world to get back.",
      answer: [
        "There is no escrow, no wallet and no holding account on this site. We cannot hold a token for you, we cannot return one, and we never send a payment link or an account number.",
        "Read the papers with your own lawyer first. If the pressure to pay arrives before the papers do, that is the report form: 'They asked me for money'.",
      ],
      keywords: ["token", "advance", "booking amount", "hold", "deposit", "payment link", "upi", "escrow"],
      seeAlso: [{ label: "Report somebody who asked you for money", href: href("/trust/report") }],
      sources: [
        {
          kind: "rule",
          where: "Product rules, rule 2 — zero money between users: no tokens, no escrow, no reserving anything",
        },
        {
          kind: "reason",
          category: "asked_me_for_money",
          where: "Report form, a property for sale: 'They asked me for money'",
        },
      ],
    },
    {
      slug: "what-the-registered-agent-badge-means",
      question: "This listing says Registered agent. What was actually checked?",
      summary:
        "A registration number was typed in, its shape was checked, and it was looked up against the public register of that state. Nothing beyond that.",
      answer: [
        "We did not check whether they are instructed on this particular property, and we did not check what they will charge you. A registration number is a fact about a person, not about a plot.",
        "An agent can never hold the Direct Owner badge, and the Direct Owner Only filter is switched on by default — so you see owners first unless you deliberately ask not to.",
        "This badge exists only for property sales. There are no agents in Stay at all.",
      ],
      keywords: ["agent", "registered", "registration number", "broker", "commission", "direct owner"],
      seeAlso: [{ label: "Every badge, explained", href: href("/trust") }],
      sources: [
        {
          kind: "rule",
          where:
            "Product rules 4.2 — the Registered agent badge: number supplied, format checked, looked up; never eligible for Direct Owner",
        },
      ],
    },
    {
      slug: "same-property-on-two-accounts",
      question: "I have seen the same property posted by two different accounts.",
      summary:
        "Report it as a duplicate. Matching photographs put both listings in one group, both lose the Direct Owner badge, and a person looks at them together.",
      answer: [
        "We fingerprint photographs. When the same pictures appear under two accounts, neither listing is hidden automatically — that would be far too easy to abuse against a rival — but both lose the owner badge and go to the queue as a pair.",
        "One person posting the same property twice is caught earlier, while they are posting it, and offered the chance to edit the first listing instead of adding a second.",
      ],
      keywords: ["duplicate", "same photos", "reposted", "twice", "copied", "stolen photos"],
      sources: [
        { kind: "reason", category: "duplicate", where: "Report form, a property: 'The same place, posted more than once'" },
        {
          kind: "case",
          where:
            "Edge-case register #4 — two accounts posting the same photographs are grouped, both lose the badge, neither is auto-hidden",
        },
        {
          kind: "case",
          where: "Edge-case register #3 — the same person posting the same place twice is caught at posting time",
        },
      ],
    },
  ],
};
