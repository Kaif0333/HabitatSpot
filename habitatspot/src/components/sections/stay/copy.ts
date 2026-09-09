/**
 * The words the Stay home page says.
 *
 * Plain English, because a founder will read this file:
 *
 *  - Everything a visitor reads on `/stay` that is NOT already shared with Buy
 *    and Jobs is written here, once, in one place. The six shared sections keep
 *    their own words in `src/components/sections/copy.ts`; this file is only the
 *    four sections Stay has to itself, plus the hero.
 *  - Every claim below is one the product actually keeps. The promises are the
 *    sentences from `03-product-spec.md` rather than a livelier rewrite of them,
 *    because those sentences are the legal position of the business.
 *  - There are no counts, no ratings, no testimonials and no example prices.
 *    Nothing here is a number we cannot stand behind.
 *
 * Nothing in this file is styling. It is only what a person reads.
 */

/* ---------------------------------------------------------------------------
   1 · The hero story
   ------------------------------------------------------------------------ */

export const HERO = {
  overline: "Direct from the owner",
  /**
   * The headline, already split the way it is set on the page. Each line is
   * revealed on its own as the film runs, so the split is content, not styling.
   */
  headlineLines: ["A room of your own,", "talked over with the owner."] as const,
  /** The whole headline as one sentence, for the places that need it flat. */
  headline: "A room of your own, talked over with the owner.",
  lead: "Single rooms, PGs, flats and whole houses, posted by the people who own them. You message the owner here, in writing, and nobody takes a cut of your rent.",
  /** Describes the film for anybody who cannot see it. */
  filmAlt:
    "An empty room at dawn fills itself in: a bed and a desk rise into place, the curtains part, and the light turns golden.",
} as const;

/* ---------------------------------------------------------------------------
   2 · The search panel
   ------------------------------------------------------------------------ */

export const SEARCH = {
  /** Read by a screen reader; the boxes underneath carry their own labels. */
  heading: "Find a place to stay.",
} as const;

/* ---------------------------------------------------------------------------
   3 · Near your campus, near your work
   ------------------------------------------------------------------------ */

export const NEARBY = {
  overline: "Distance, measured",
  heading: "Rooms near your campus, or near your work.",
  lead: "The map answers one question: how far is this from the place you go to every day? Search by a landmark — a campus gate, a station, an office park — and every result carries its distance to that point.",
  points: [
    {
      title: "The landmark comes first.",
      body: "Type a college or a tech park and the results are ordered by how far they are from it. Paid Spotlight slots sit in their own rail, labelled Featured · Paid placement, and never inside the list.",
    },
    {
      title: "The pin is approximate on purpose.",
      body: "A listing's map point is rounded to about 200 metres, and the rounded one is the only point ever sent to a browser. The exact address is the owner's to give you in chat.",
    },
    {
      title: "Area pages that are not empty.",
      body: "A neighbourhood only gets a page of its own once five or more listings are live in it, so a search never sends you to a street with nothing on it.",
    },
  ],
  /** Said under the map, because the map is a picture here rather than a control. */
  mapNote:
    "The map above is an illustration of one campus junction. The working map, where the map itself is the filter, is on the results page.",
} as const;

/* ---------------------------------------------------------------------------
   4 · One night, or one year
   ------------------------------------------------------------------------ */

export const DURATION = {
  overline: "One listing, three lengths",
  heading: "One night, or one year.",
  lead: "The same room can be taken by the night, by the month or for a year, and one control in the search switches between them. Whichever you choose, the cost is shown the same way — the all-in figure, with the deposit and the monthly charges counted in, never a headline rent with the rest added at the door.",
  lengths: [
    {
      term: "One night",
      body: "A short stay is the same listing, taken by the night. It is what people use when family visit for a week, or when one lease starts a fortnight after the last one ended.",
    },
    {
      term: "One month",
      body: "The everyday case. PGs, single rooms and flats are quoted by the month, and the deposit is shown beside the rent rather than mentioned at the door.",
    },
    {
      term: "One year",
      body: "Take the whole house for a year and the conversation is still with the owner. There is no lock-in with us, because we are not a party to your agreement — we are the place the two of you met.",
    },
  ],
} as const;

/* ---------------------------------------------------------------------------
   5 · Talk to the owner, not a broker
   ------------------------------------------------------------------------ */

export const OWNER_CHAT = {
  overline: "No middleman",
  heading: "You talk to the owner. Nobody stands in between.",
  lead: "Every message goes to the person who owns the place, in writing, on this site. Phone numbers, email addresses and payment handles are hidden in both directions until the owner unlocks the conversation, and that rule is held by the database rather than by the screen.",
  /**
   * A real exchange, written the way one actually reads. No prices, because a
   * made-up rent on the front page would be a made-up number on the front page.
   */
  messages: [
    {
      from: "seeker" as const,
      who: "You",
      body: "Is the room free from the fifth? And does the rent you have listed already include maintenance?",
    },
    {
      from: "owner" as const,
      who: "The owner",
      body: "Free from the fifth, yes. Maintenance is in the rent; the deposit is separate and both are on the listing. Come and see it any evening this week.",
    },
  ],
  maskedNote:
    "A phone number typed into either of those messages arrives as five blank bars, in both directions, until the owner chooses to unlock the conversation.",
  photoAlt: "An owner handing over a set of keys at the door of a flat.",
  /** The two things a signed-out visitor is offered here. */
  actions: {
    heading: "When you find one you like",
    message: "Message the owner",
    save: "Save it for later",
    /** What the sign-in prompt says, and it only ever says it after a tap. */
    promptTitle: "Sign in to carry on",
    promptBody:
      "Messages, saved rooms and your enquiries all sit in one account, so a conversation you start on a phone is on your laptop as well. Nothing on this page needs an account until you tap one of these.",
    logIn: "Log in",
    signUp: "Create an account",
    dismiss: "Not now",
    /** What the same block says to somebody who is already signed in. */
    signedInBody:
      "You are signed in, so keeping a room and messaging its owner both work from the moment you open a listing.",
    signedInLink: "Find a room",
  },
} as const;

/* ---------------------------------------------------------------------------
   9 · Guides teaser
   ------------------------------------------------------------------------ */

export const GUIDES = {
  overline: "Guides",
  heading: "Parents visiting? Short stays near campus.",
  lead: "A short stay is the same listing taken by the night, and near a college it is usually the plainest way to put family up for a week. The guides are short, dated and signed, and they cover what actually goes wrong: what a deposit should be, what a PG has to show you before you pay, and what “all in” has to include.",
  link: "Read the Stay guides",
  photoAlt: "A family arriving at a rented room with bags, being shown in by the owner.",
} as const;
