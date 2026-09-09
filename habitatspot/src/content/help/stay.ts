import { href } from "@/lib/href";

import type { HelpSection } from "./types";

/**
 * Stay & Rentals — the questions people ask before they have seen a room.
 *
 * Every answer here comes from something that already exists in the product:
 * a rule in the product specification, a reason on the report form, or a case
 * in the edge-case register. The `sources` list on each one says which. The
 * long note in `types.ts` explains why that rule exists.
 */
export const STAY_HELP: HelpSection = {
  id: "stay",
  mode: "stay",
  title: "Stay & Rentals",
  blurb:
    "Rooms, flats, paying-guest houses and hostels — renting, visiting, and what a badge on a listing does and does not mean.",
  answers: [
    {
      slug: "brokerage-fee-to-see-a-room",
      question: "Do I have to pay brokerage to see a room?",
      summary:
        "No. The person looking never pays HabitatSpot anything, and we never take a cut of a rent.",
      answer: [
        "There is no brokerage on this site and no fee of any kind for the person looking. Searching, every filter, the map, reading a listing in full, saving one, setting up an alert and messaging the owner are all free, and they are meant to stay that way.",
        "Money only ever moves in one direction here: from an owner or an employer to HabitatSpot, for a subscription or a featured slot. Nothing an owner pays changes a word of what their listing says.",
      ],
      keywords: ["brokerage", "broker", "commission", "dalali", "fee", "charges", "free", "agent fee"],
      popular: true,
      seeAlso: [
        { label: "What HabitatSpot costs", href: href("/pricing") },
        { label: "Trust & Safety Centre", href: href("/trust") },
      ],
      sources: [
        {
          kind: "rule",
          where:
            "Product rules, rule 1 — zero brokerage: no cut of a rent, a sale or a salary, and nothing charged to a seeker",
        },
        { kind: "rule", where: "Product rules 5.1 — what is free for everyone, forever" },
      ],
    },
    {
      slug: "token-amount-to-hold-a-room",
      question: "The owner wants a token amount to hold the room. Should I pay it?",
      summary:
        "Not through us, and not before you have seen the place. No money passes between two people through HabitatSpot.",
      answer: [
        "HabitatSpot has no wallet, no escrow and no holding account. There is nowhere for your money to sit here, so a room cannot be reserved or blocked by paying us anything.",
        "Whatever an owner asks for is a private arrangement between the two of you, and we cannot get it back for you. Visit first. Pay on the day, directly, in a way you can prove afterwards.",
        "We never send a booking code, a payment link or an account number, and we never ask you for one. Anybody doing that on this site is not us — and asking you for money before you have seen anything is one tap on the report form.",
      ],
      keywords: [
        "token",
        "advance",
        "deposit",
        "booking",
        "hold",
        "block",
        "upfront",
        "escrow",
        "booking code",
        "payment link",
      ],
      popular: true,
      seeAlso: [
        { label: "Report somebody who asked you for money", href: href("/trust/report") },
        { label: "Why money never passes through us", href: href("/trust") },
      ],
      sources: [
        {
          kind: "rule",
          where: "Product rules, rule 2 — zero money between users: no bookings, deposits, tokens or escrow",
        },
        {
          kind: "reason",
          category: "asked_me_for_money",
          where: "Report form, a place to stay: 'They asked me for money'",
        },
        {
          kind: "case",
          where: "Edge-case register #32 — somebody pretends to be HabitatSpot staff and asks for a code",
        },
      ],
    },
    {
      slug: "what-owner-declared-means",
      question: "What does 'owner-declared' mean? Did you check the owner?",
      summary:
        "It means the person said it themselves and we have not checked it. We have seen no deed, no rent agreement, no bill and no identity document.",
      answer: [
        "Every claim on a listing belongs to the person who posted it. HabitatSpot is an advertising medium, not an agent or a broker: we do not visit places, we do not hold documents, and we do not judge them.",
        "The Direct Owner badge says one narrow thing. The account is at least 14 days old, it has at most three live listings in one neighbourhood, and no report against it has been upheld. It is lost automatically the moment any of those stops being true.",
        "So read a badge as a shape of behaviour, never as proof. The proof is the visit, and the papers the owner puts in your hand.",
      ],
      keywords: ["owner declared", "badge", "direct owner", "checked", "verified", "genuine", "proof", "operator"],
      seeAlso: [{ label: "What every badge means, and what we did not check", href: href("/trust") }],
      sources: [
        {
          kind: "rule",
          where:
            "Product rules 4.1 — the sentence printed on every Stay and Buy listing, which says in as many words that nothing on it has been checked",
        },
        { kind: "rule", where: "Product rules 4.2 — how the Direct Owner badge is earned and lost" },
      ],
    },
    {
      slug: "rent-is-not-what-the-advert-said",
      question: "The rent is not what the advert said. What do I do?",
      summary:
        "Report it. A price that moves the moment you ask about it is one of the reasons on the form, not something to negotiate.",
      answer: [
        "Choose 'The price is not the price' on the report form and tell us which listing it was. Anything you type in your own words stays between you and us — free text from a report is never sent to any analytics tool.",
        "When a price looks wrong for the area we ask the owner about it before the listing goes live. We question it; we never block it, because a cheap room is sometimes just a cheap room. Reports are what catch the rest.",
      ],
      keywords: ["price", "rent", "wrong price", "different", "increased", "bait", "changed"],
      seeAlso: [{ label: "Report a listing", href: href("/trust/report") }],
      sources: [
        {
          kind: "reason",
          category: "wrong_price",
          where: "Report form, a place to stay: 'The price is not the price'",
        },
        {
          kind: "case",
          where:
            "Edge-case register #12 — a price typed with an extra zero is questioned before publishing, never blocked",
        },
      ],
    },
    {
      slug: "listing-is-already-rented",
      question: "The room has gone but the advert is still up.",
      summary:
        "Report it as already rented. Every listing also expires by itself after 30 days, so a forgotten advert cannot sit here for a year.",
      answer: [
        "'It is already rented or sold' is one of the reasons on the report form, and it takes one tap.",
        "Separately, nothing here lasts indefinitely. A listing expires 30 days after it was posted and drops out of search and out of the sitemap the same day. The owner gets one reminder three days before, with a single tap to renew. Somebody who has stopped caring stops appearing.",
      ],
      keywords: ["already rented", "gone", "taken", "old", "expired", "out of date", "stale", "not available"],
      sources: [
        {
          kind: "reason",
          category: "already_rented_or_sold",
          where: "Report form, a place to stay: 'It is already rented or sold'",
        },
        {
          kind: "case",
          where: "Edge-case register #1 — a listing reaches 30 days and leaves search and the sitemap the same day",
        },
      ],
    },
    {
      slug: "are-there-brokers-in-stay",
      question: "Am I being shown brokers dressed up as owners?",
      summary:
        "Stay has no agent path at all. There is no way for an agent to post a room here, and an account that behaves like one loses its badge and goes to the review queue.",
      answer: [
        "Rentals on HabitatSpot are posted by the person who owns the place or runs it. There is no agent sign-up, no agent badge and no agent listing type in Stay — the whole path is missing rather than discouraged.",
        "Somebody genuinely running a paying-guest house with many beds at one address gets the Operator badge instead, so a real business is not mistaken for a broker. Many rooms at one address is treated differently from many addresses.",
        "None of that is a promise about a particular person. If somebody asks you for a finder's fee, report them — that is exactly what the reason list is for.",
      ],
      keywords: ["broker", "agent", "dalal", "middleman", "commission", "pg", "operator", "finder fee"],
      sources: [
        {
          kind: "case",
          where:
            "Edge-case register #13 — an agent posting in Stay is not possible; the badge is refused and the account is queued",
        },
        {
          kind: "case",
          where:
            "Edge-case register #14 — a family owner with twelve rooms at one address earns the Operator badge, not a broker flag",
        },
        { kind: "rule", where: "Product rules 4.2 — no agents in Stay at all" },
      ],
    },
  ],
};
