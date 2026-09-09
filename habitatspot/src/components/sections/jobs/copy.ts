/**
 * The words the Jobs home page says.
 *
 * Plain English, because a founder will read this file:
 *
 *  - Everything below is what a visitor to `/jobs` actually reads. It is kept
 *    apart from the code that draws the page so a sentence can be changed
 *    without touching a layout, and so every claim on the page can be checked
 *    in one sitting.
 *  - Four of the eight sections take their words from the SHARED file one
 *    folder up (`../copy.ts`) — the category tiles, the never-pay band, the
 *    employer facts and the mode's own button labels. They are not repeated
 *    here. A promise that exists in two places will disagree with itself
 *    eventually.
 *  - Every claim is one we can stand behind today. The sixty-second path is
 *    the five questions written in `03-product-spec.md` §3.6; the "Hired here"
 *    rule is §4.6; the never-pay rule is §4.1. Nothing here invents a count, a
 *    rating or a testimonial, and nothing here promises something the posting
 *    flow does not do.
 */

/* ---------------------------------------------------------------------------
   1 · The hero
   ------------------------------------------------------------------------ */

export const HERO_COPY = {
  overline: "Every kind of work",
  /** The one headline on the page. The film underneath it is this sentence. */
  heading: "Every kind of work, on one street.",
  lead: "The camera runs down a street past a cafe, a scooter, a glass office, a workshop and a headset desk. That is the whole idea: a warehouse shift and a software role sit in the same list here, both posted by the person doing the hiring.",
  /** The quiet second door, for the other side of the market. */
  employerLink: "Hiring instead?",
  /** Read out in place of the film for anyone who cannot see it. */
  mediaAlt:
    "A camera moves down a bright miniature street, passing a cafe counter, a delivery scooter, a glass office, a workshop bench and a desk with a headset on it.",
} as const;

/* ---------------------------------------------------------------------------
   2 · The search
   ------------------------------------------------------------------------ */

export const SEARCH_COPY = {
  heading: "Three fields, then the list.",
  lead: "The kind of work, where you can get to, and the type of contract. Nothing else is asked of you before you see what is there.",
} as const;

/* ---------------------------------------------------------------------------
   3 · Apply in three taps
   ------------------------------------------------------------------------ */

export const APPLY_COPY = {
  overline: "Applying",
  heading: "Apply in three taps.",
  lead: "No cover letter, no form to fill in before you are allowed to look, and no phone call. What the phone shows here are the real screens — the ones you meet when you tap Apply.",
  steps: [
    {
      title: "Open the job.",
      body: "Pay, hours, distance and who is hiring are on the card before you tap anything. Where the employer did not state pay, the card says so rather than leaving a gap.",
    },
    {
      title: "Send your profile.",
      body: "One sheet to check and one button. Your profile is written once and goes with every application after that.",
    },
    {
      title: "Answer in chat.",
      body: "The reply lands in the same thread as the application, so the whole conversation is in one place and you can scroll back through it.",
    },
  ],
  foot: "Phone numbers and email addresses are hidden in both directions until the employer unlocks the conversation, and that rule is held by the database rather than by the screen.",
} as const;

/* ---------------------------------------------------------------------------
   4 · Post a job in sixty seconds
   ------------------------------------------------------------------------ */

export const POST_COPY = {
  overline: "Posting",
  heading: "Post a job in 60 seconds.",
  lead: "Five questions and a publish button. The flow was built to that number and it is timed in the posting flow itself, because a promise about time is easy to make and easy to check.",
  /** The five steps of §3.6, in the order the wizard asks them. */
  steps: [
    "Role and category, and how many people you need.",
    "Pay, hours and work mode.",
    "Where the work is, or remote.",
    "What the job involves, in your own words.",
    "Read it back, and publish.",
  ],
  foot: "Stating pay is not compulsory. A post that leaves it out says “pay not stated” on every card rather than showing a blank, and every post runs for 30 days and then expires until you renew it.",
} as const;

/* ---------------------------------------------------------------------------
   7 · Hired here
   ------------------------------------------------------------------------ */

export const HIRED_COPY = {
  overline: "Badges",
  heading: "Hired here is counted, not claimed.",
  lead: "One badge on this site is earned rather than declared. It appears on an employer only after a candidate confirms, in the chat where the hiring happened, that they were hired. No confirmation, no badge and no number.",
  lines: [
    {
      title: "What earns it",
      body: "A candidate saying yes in the conversation that led to the job. Nothing an employer types about itself can produce this badge.",
    },
    {
      title: "What it does not mean",
      body: "We have not checked the company, the pay or anybody's identity, and we never say we have. Every other badge on this site is the employer's own word, printed as their word.",
    },
    {
      title: "Where you see it",
      body: "On the employer's page and on their job cards, carrying the count as it stands that day — and absent entirely until the first one is confirmed.",
    },
  ],
  /** Said in one sentence to a screen reader in place of the drawn badge. */
  badgeAlt: "The Hired here badge: a violet tick on a cool white disc inside a thick accent rim.",
} as const;

/* ---------------------------------------------------------------------------
   8 · For employers
   ------------------------------------------------------------------------ */

export const EMPLOYER_COPY = {
  overline: "For employers",
  /**
   * The heading and the three facts come from the shared employer band
   * (`OWNER_COPY.jobs`), so the words on this page and the words on the Stay
   * and Buy pages can never drift apart. Only the line below is new: it is the
   * sentence that belongs to Jobs alone.
   */
  aside: "Applications arrive as messages, not as a spreadsheet you have to open. You answer them the same way you answer anyone else on this site.",
} as const;
