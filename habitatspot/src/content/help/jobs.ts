import { href } from "@/lib/href";

import type { HelpSection } from "./types";

/**
 * Jobs — fees that should never exist, wording that shuts people out, and what
 * an employer badge actually proves.
 */
export const JOBS_HELP: HelpSection = {
  id: "jobs",
  mode: "jobs",
  title: "Jobs",
  blurb:
    "Applying, the fees no employer may ever charge you, and how to read what a job advert and an employer page are telling you.",
  answers: [
    {
      slug: "employer-asked-for-a-registration-fee",
      question: "The employer wants a registration fee before the interview. Is that normal?",
      summary:
        "No. No employer may charge a candidate anything on HabitatSpot — not a registration fee, not training, not a deposit, not a uniform.",
      answer: [
        "The line printed on every job says it plainly: no fees. HabitatSpot never charges candidates, and no employer may. Report anyone who asks you for money.",
        "Fee words are caught while an advert is being typed. The employer is shown the rule and offered an edit there and then. If one slips through anyway, two independent reports hide it automatically.",
        "You do not need an account to report it, and it takes one tap: 'They asked me for money'.",
      ],
      keywords: [
        "registration fee",
        "fee",
        "training fee",
        "deposit",
        "security deposit",
        "uniform",
        "charges",
        "money",
        "payment",
      ],
      popular: true,
      seeAlso: [
        { label: "Report a job advert", href: href("/trust/report") },
        { label: "What we do about fee scams", href: href("/trust") },
      ],
      sources: [
        {
          kind: "rule",
          where: "Product rules 4.1 — the sentence on every job: 'No fees … no employer may. Report anyone who asks you for money.'",
        },
        {
          kind: "reason",
          category: "asked_me_for_money",
          where: "Report form, a job advert: 'They asked me for money — a registration fee, a training fee, a deposit'",
        },
        {
          kind: "case",
          where:
            "Edge-case register #15 — a job post asking for a registration fee is caught at typing time; two reports auto-hide one that slips through",
        },
      ],
    },
    {
      slug: "does-applying-cost-anything",
      question: "Does it cost me anything to apply for a job here?",
      summary:
        "Nothing, ever. There are no fees for candidates in Jobs at all, and the site has no way to show a candidate a payment screen even by accident.",
      answer: [
        "Searching, reading a job in full, applying, chatting with an employer and saving a search are free, and they are meant to stay free. A candidate paying to be considered for work is the exact thing this site was built against.",
        "Employers may buy a subscription or a featured slot. That buys them tools and position. It never buys them a candidate, and we are never paid for a hire.",
      ],
      keywords: ["free", "cost", "charges", "apply", "subscription", "pay to apply", "candidate"],
      seeAlso: [{ label: "What HabitatSpot costs", href: href("/pricing") }],
      sources: [
        { kind: "rule", where: "Product rules 5.1 — free for everyone, forever, including applying and chatting" },
        {
          kind: "rule",
          where: "Product rules 5.4 — seekers and candidates never see a payment surface at all",
        },
      ],
    },
    {
      slug: "advert-rules-people-out",
      question: "An advert rules people out by gender, caste or religion. What happens to it?",
      summary:
        "It is held before anybody sees it, with the exact phrase quoted back to whoever wrote it. Report any that gets through.",
      answer: [
        "Wording that shuts people out is checked at the moment a job is posted, and the advert is held with the phrase that triggered the check shown to the employer. A genuine occupational need — a female warden for a girls' hostel — can be allowed by an administrator, and only with a written reason kept on the record.",
        "'Wording that shuts people out' is also a reason on the report form, for job adverts, listings and messages alike.",
      ],
      keywords: [
        "discrimination",
        "male only",
        "female only",
        "caste",
        "religion",
        "marital status",
        "region",
        "bias",
        "unfair",
      ],
      seeAlso: [{ label: "Report a job advert", href: href("/trust/report") }],
      sources: [
        {
          kind: "reason",
          category: "discriminatory_wording",
          where: "Report form, a job advert: 'Wording that shuts people out'",
        },
        {
          kind: "case",
          where:
            "Edge-case register #16 — a post saying 'male only' or naming a caste is held with the exact phrase shown; an occupational need needs a written reason",
        },
      ],
    },
    {
      slug: "can-i-find-work-abroad",
      question: "Can I find a job abroad on HabitatSpot?",
      summary:
        "Not at the moment. Overseas work is switched off, and an advert that mentions it is held until a person has read it.",
      answer: [
        "Overseas recruitment is where the worst of the fee scams live, and doing it properly means a recruiting agent's licence number on every advert. Until that is in place we would rather have nothing here than have it half-built.",
        "So a job advert mentioning work in another country is held pending review rather than published. When overseas work does open, the licence number will be required before an advert can go live.",
      ],
      keywords: ["abroad", "overseas", "foreign", "visa", "international", "gulf", "outside india"],
      sources: [
        {
          kind: "case",
          where:
            "Edge-case register #17 — a job post mentioning work abroad is held pending review; overseas posts are switched off at launch",
        },
      ],
    },
    {
      slug: "is-this-job-still-open",
      question: "How do I know a job advert is still open?",
      summary:
        "Every advert expires 30 days after it was posted, and each employer's reply rate and hire count sit on their own page, in public.",
      answer: [
        "Nothing here stays up indefinitely. An advert nobody renews disappears from search on its thirtieth day, whether the vacancy was filled or forgotten.",
        "The two numbers on an employer's page are the honest pressure on a ghost advert: how often they actually reply, and how many people confirmed in chat that they were hired here. Both are counted from what happened on this site, and both are visible before you apply.",
      ],
      keywords: ["still open", "filled", "ghost job", "expired", "old advert", "reply rate", "hired here"],
      sources: [
        {
          kind: "case",
          where:
            "Edge-case register #18 — 30-day expiry ends a filled job anyway; the public reply rate and hire count are the anti-ghost-job pressure",
        },
        { kind: "rule", where: "Product rules 4.2 — the 'Hired here' count is earned only from confirmations in chat" },
      ],
    },
    {
      slug: "what-company-email-confirmed-means",
      question: "What does 'Company email confirmed' actually prove?",
      summary:
        "That somebody received a code at an address on that company's own domain. It says nothing about the job, the pay, or how the company treats people.",
      answer: [
        "Employers climb a short ladder here, and every rung is a small checkable fact rather than a judgement: a business or tax number whose shape we checked, a code confirmed at the company's own domain, and a count of candidates who said in chat that they were hired.",
        "None of the three is a recommendation, and each badge says so when you tap it — one sentence on what we did look at, and one on what we did not.",
      ],
      keywords: ["badge", "company email", "business number", "employer badge", "verified", "hired here", "proof"],
      seeAlso: [{ label: "Every badge, explained", href: href("/trust") }],
      sources: [
        {
          kind: "rule",
          where:
            "Product rules 4.2 — the employer ladder: declared business number, company email confirmed, 'Hired here' count, each with a tap-to-explain sheet",
        },
      ],
    },
  ],
};
