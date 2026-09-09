import { href } from "@/lib/href";

import type { HelpSection } from "./types";

/**
 * Your account — signing in, one account across the three modes, reports,
 * appeals, and deleting everything.
 *
 * The timing answer below prints the real clocks the grievance desk runs on.
 * The unit tests beside this folder fail if the numbers on the page and the
 * numbers in `src/server/tickets/clocks.ts` ever drift apart.
 */
export const ACCOUNT_HELP: HelpSection = {
  id: "account",
  title: "Your account",
  blurb:
    "Signing in without a phone number, one account across all three modes, what happens when you report something, and how to delete everything.",
  answers: [
    {
      slug: "why-no-phone-number",
      question: "Why do you not ask for my phone number?",
      summary:
        "Because everything happens in chat on this site. No message to your phone, no code by text, no call — one email code when the account is created, and that is all.",
      answer: [
        "A phone number is the thing people are most often burned by, and the moment a site collects one it becomes something that can leak, be sold, or be lost. So we do not hold one in order to sign you in.",
        "You sign in with Google, or with an email address and a password. A single code goes to that address once, when the account is made. After that, every conversation lives here, where contact details are hidden in both directions until somebody pays to open them.",
      ],
      keywords: ["phone", "otp", "sms", "whatsapp", "mobile number", "signup", "code", "login", "sign in"],
      seeAlso: [{ label: "Privacy notice", href: href("/legal/privacy") }],
      sources: [
        {
          kind: "rule",
          where:
            "Product rules, rule 5 — no WhatsApp, no SMS, no phone code: all contact is on-site chat, with one email code at signup",
        },
        { kind: "rule", where: "Product rules, rule 4 — contact stays private, enforced in the database" },
      ],
    },
    {
      slug: "one-account-for-all-three-modes",
      question: "Do I need a separate account for renting, buying and jobs?",
      summary:
        "No. One account covers all three, and switching between them never asks you to sign in again.",
      answer: [
        "Stay, Buy and Jobs are three views of one site. Your saved items, your conversations and your settings follow you across all of them.",
        "The toggle in the header changes what you are looking for. It never changes who you are.",
      ],
      keywords: ["account", "modes", "switch", "separate login", "one login", "stay buy jobs", "sign in again"],
      sources: [
        {
          kind: "rule",
          where: "Product rules, rule 6 — one account, three modes; switching modes never asks anyone to log in again",
        },
      ],
    },
    {
      slug: "how-long-until-my-report-is-answered",
      question: "I reported something. How long until somebody looks at it?",
      summary:
        "You get a ticket number the same second. Ordinary complaints are acknowledged within 24 hours and settled within 15 days; the serious lanes are far faster.",
      answer: [
        "The number appears the instant the form is sent, and it is what you use to follow the complaint afterwards. None of it needs an account.",
        "Ordinary complaints are acknowledged within 24 hours — usually the same minute — and settled within 15 days. Somebody pretending to be another person or company is settled within 72 hours. A report that a user is under 18, or that the content itself is unlawful, is held the moment it arrives and settled within 24 hours.",
        "An order from a court or a government department is acted on within 3 hours, and it arrives at a separate desk rather than through this form.",
      ],
      keywords: [
        "report",
        "ticket",
        "complaint",
        "how long",
        "grievance",
        "response time",
        "reply",
        "officer",
        "track",
      ],
      popular: true,
      seeAlso: [
        { label: "The grievance desk and its clocks", href: href("/trust/grievance") },
        { label: "Report something", href: href("/trust/report") },
      ],
      sources: [
        { kind: "clock", clock: "standard", where: "Grievance desk, ordinary complaints" },
        { kind: "clock", clock: "impersonation", where: "Grievance desk, impersonation" },
        { kind: "clock", clock: "urgent", where: "Grievance desk, a user under 18 or unlawful content" },
        { kind: "clock", clock: "lawful-order", where: "Grievance desk, a lawful order from a court or a department" },
      ],
    },
    {
      slug: "my-listing-was-hidden",
      question: "My listing was hidden. How do I get it back?",
      summary:
        "You get an email naming the rule that fired and a one-tap appeal. When no upheld report remains against it, the listing restores itself.",
      answer: [
        "Nothing here is hidden by a raw count of reports. Reports are weighted: a brand-new account counts for a fifth, a cluster of accounts counts once between them, and somebody with their own listings in the same neighbourhood counts for a fifth as well. Three complaints from three rivals do not add up to a removal.",
        "When something is held anyway, we say which rule fired and quote the text that triggered it, rather than sending a vague notice. The appeal is one tap and it does not queue behind everything else.",
      ],
      keywords: ["hidden", "held", "removed", "appeal", "under review", "blocked", "restore", "reported", "taken down"],
      seeAlso: [{ label: "How reports are weighed", href: href("/trust") }],
      sources: [
        {
          kind: "case",
          where:
            "Edge-case register #43 — three competitor accounts mass-reporting a listing: weighting stops it, new accounts count a fifth",
        },
        {
          kind: "case",
          where:
            "Edge-case register #44 — a wrongly hidden listing: the owner is emailed the rule, appeals with one tap, and it restores itself",
        },
      ],
    },
    {
      slug: "signup-refused-my-email",
      question: "Signup says my email address cannot be used.",
      summary:
        "Throwaway and disposable addresses are turned away at signup, before an account exists. Use an address you can actually receive post at.",
      answer: [
        "One person with fifty accounts is how brigading, duplicate listings and fee scams get their reach, and disposable addresses are how those fifty accounts get made. So a known throwaway domain is refused at the door rather than dealt with later.",
        "If an ordinary address of yours is being refused and it is not a throwaway one, tell us and we will correct the list. That is a mistake on our side, not on yours.",
      ],
      keywords: ["signup", "email", "rejected", "refused", "disposable", "temporary email", "cannot sign up", "blocked"],
      seeAlso: [{ label: "Ask us about it", href: href("/contact") }],
      sources: [
        {
          kind: "case",
          where:
            "Edge-case register #47 — a throwaway email domain is refused by the blocklist at signup, before the account exists",
        },
      ],
    },
    {
      slug: "delete-my-account",
      question: "How do I delete my account, and what happens to my messages?",
      summary:
        "Two taps in the privacy centre. Your listings come down immediately, and everything is erased for good after 30 days.",
      answer: [
        "There is no retention maze and no phone call. Open your settings, then the privacy centre, then Delete account.",
        "Straight away: the account is hidden, your listings are removed and you disappear from search. Your side of every conversation becomes 'Account deleted' — the other person keeps their own messages, because those are their words and their record too.",
        "After 30 days a scheduled job erases the profile, the listings, the photograph files themselves and the hidden contact details. Sign-in and access logs move to a locked table and are purged 180 days after that, because the law requires them to be kept that long.",
        "You do not have to delete everything to change something. The same privacy centre offers four smaller things:",
      ],
      points: [
        "Download my data — a file, produced in minutes.",
        "Correct my details, where something about you is wrong.",
        "Withdraw consent for anything you agreed to earlier.",
        "Nominate somebody to act for you.",
      ],
      keywords: ["delete", "close account", "erase", "remove", "data", "download my data", "privacy", "withdraw consent"],
      seeAlso: [{ label: "Privacy notice", href: href("/legal/privacy") }],
      sources: [
        {
          kind: "rule",
          where:
            "Product rules 3.13 — delete my account: two taps, immediate hiding, hard erasure after 30 days, logs purged after 180",
        },
        {
          kind: "case",
          where:
            "Edge-case register #27 — a deleted account with live chats: their side reads 'Account deleted' and the other person keeps their own messages",
        },
      ],
    },
  ],
};
