/**
 * Every word the Buy home page says, in one file.
 *
 * Plain English, because the founder will read this before anyone else does:
 * the eight sections of `/buy` are laid out in `Home.tsx`, and the sentences
 * they print live here. Keeping them apart means a wording change never turns
 * into a layout change, and the whole page can be read end to end — as a
 * visitor reads it — without opening a single component.
 *
 * Three rules were applied to every line below.
 *
 *  1. **Nothing is claimed that we do not do.** The promises are lifted from
 *     the product specification (§4.1 and §4.2) rather than reworded, because
 *     those sentences are the legal position of the business.
 *  2. **No invented numbers.** There is no count of listings, no rating and no
 *     testimonial on this page. The one set of figures — the worked example on
 *     the back of the deed card — is arithmetic the reader can check, and it
 *     is labelled as an example.
 *  3. **The caveat travels with the claim.** Wherever a boundary, a badge or a
 *     document is shown, the sentence saying who declared it is beside it, not
 *     in a footnote further down.
 */

/** Section 1 — the hero story. */
export const HERO = {
  /** The page's one headline. */
  heading: "Land, direct from the owner.",
  lead:
    "Plots, farmland, houses and flats, posted by the people who own them. Every listing carries the total price and the price per unit, you talk to the seller yourself, and nobody takes a commission out of the deal.",
  /**
   * Printed on the film itself, and it appears as the boundary is being drawn
   * rather than once it has closed. The claim and the caveat arrive together.
   */
  boundaryCaveat: "Indicative boundary, not a survey",
  /** What a screen reader is told the film shows. */
  videoAlt:
    "An aerial view descending at golden hour until one field fills the frame, with its boundary drawn on.",
  /** The two ways on from the hero. */
  primary: "Search land and property",
  secondary: "Post a property",
} as const;

/** Section 2 — the search. */
export const SEARCH = {
  overline: "Search",
  heading: "Where, how big, and your top figure.",
  lead:
    "Four questions and no wizard. Direct Owner Only is switched on in every Buy search from the start, so an agent's listing appears only if you ask for one.",
  /** The heading over the streamed panel while it is still arriving. */
  loadingLabel: "Search boxes loading",
} as const;

/** Section 3 — outline your plot. */
export const OUTLINE = {
  overline: "Boundaries",
  heading: "The owner draws the plot on the map.",
  lead:
    "Corner by corner, on satellite imagery. The area you see on a listing is worked out from that drawing rather than typed into a box — and where the owner's own figure disagrees with it, we show both and let them explain the gap.",
  /**
   * Product specification §4.1: this is the sentence that must appear wherever
   * a Buy boundary does. It never moves and it never fades in.
   */
  statutory:
    "Indicative boundary drawn by the owner. Not a survey. Verify title and encumbrance through the official land records before any payment.",
} as const;

/** Section 4 — price per unit, honestly. */
export const PRICE = {
  overline: "Price",
  heading: "Price per unit, on every listing.",
  lead:
    "The total, the plot area and the price per unit. The per-unit figure is worked out by us from the other two — a seller cannot type it in, and cannot leave it out. There is no “price on request” anywhere on this site.",
  /** The invitation under the card, which is also what the card's button says. */
  turnHint: "Turn the card over for the arithmetic.",
  /** The heading printed on the back of the card. */
  backHeading: "One plot, worked through",
  /** Says plainly that the figures are an example rather than a live listing. */
  exampleNote: "A worked example, in rupees, from the Hyderabad pilot.",
  /** The last line on the card back. */
  declaredNote:
    "The asking price and the plot area are the owner's own figures. The two per-unit lines are ours: the price divided by the declared area.",
} as const;

/** Section 5 — direct owner against agent. */
export const OWNER_VS_AGENT = {
  overline: "Who you are talking to",
  heading: "The owner first. An agent only if you ask.",
  lead:
    "Both kinds of seller are allowed here and both are labelled, in the same words, on the card and in the chat. What differs is which one you have to opt into.",
  owner: {
    title: "Direct Owner",
    declared: "Owner-declared",
    body:
      "The person posting says the property is theirs. The badge is earned after fourteen days, with at most three live listings in one micro-market, and it is taken away the moment any of that stops being true.",
  },
  agent: {
    title: "Registered agent",
    declared: "Number matched a public register",
    body:
      "An agent who supplied a registration number that matched a public register. That is the whole of what was checked — not the title, not the plot, not the price. Direct Owner Only leaves these out until you switch it off.",
  },
  /** The line under the pair. Says what we never do, in the spec's own words. */
  footnote:
    "We never check a title, an encumbrance or a survey, and we never say that we have.",
} as const;

/** Section 6 — compare plots side by side. */
export const COMPARE = {
  overline: "Size",
  heading: "Two acres is hard to picture. Three plots side by side is not.",
  lead:
    "Shortlisted plots are drawn to scale against each other from their real areas: four times the land is drawn twice as wide and twice as deep. The figure under each one is the same area in the units you have chosen.",
  /** Nothing here is a live listing, and the page says so. */
  exampleNote: "Three example plots, drawn to scale from their areas.",
} as const;

/** Section 7 — the documents the owner declares. */
export const DOCUMENTS = {
  overline: "Papers",
  heading: "The papers, as the owner declares them.",
  lead:
    "A seller ticks which documents they have. Nothing is uploaded to us, nothing is checked by us, and the tick is printed as what it is — their word — so you know exactly what to ask for before you travel.",
  /**
   * The three the Buy posting wizard asks about (product specification §3.5,
   * step 4). Each carries the same label, because each is the same kind of
   * claim.
   */
  tabs: [
    {
      name: "Title deed",
      note: "Ask to see the original, and check the name on it against the person you are talking to.",
    },
    {
      name: "Encumbrance certificate",
      note: "Shows loans and charges registered against the plot. Pull your own copy from the land-records office.",
    },
    {
      name: "Tax receipts",
      note: "Property tax paid up to date, in the seller's name. The oldest receipt tells you how long they have held it.",
    },
  ],
  /** Printed on every tab, never abbreviated. */
  declared: "Owner-declared",
  guideBefore: "Not sure what to ask for?",
  guideLink: "Documents to check before buying land",
  guideAfter: "walks through each one, with the official land-record site for your country.",
} as const;
