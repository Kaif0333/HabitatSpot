import type { LegalDocument } from "./types";
import { LEGAL_VERSIONS } from "./versions";

/**
 * The cookies and storage page.
 *
 * The body of it — every single thing kept on a device, with what it is for,
 * how long it lasts and how to change it — is not written here. It is printed
 * from the consent feature's own register, so the published page and the
 * running code cannot disagree.
 *
 * The section with the id "your-choices" is linked to directly from the footer
 * for visitors in the United States. Do not rename that id.
 */
export const COOKIES_DOCUMENT: LegalDocument = {
  slug: "cookies",
  name: "Cookies and what is stored on your device",
  metaDescription:
    "Every cookie and stored item HabitatSpot keeps on your device, by name, with what it is for, how long it lasts and how to change it. No advertising, no screen recording.",
  lead: "Every single thing HabitatSpot keeps on your device, listed by name. There are no advertising cookies here, because there is no advertising on HabitatSpot.",
  who: "Everybody, and nothing at all is stored for you until you have an account",
  versions: LEGAL_VERSIONS.cookies,
  sections: [
    {
      id: "short-version",
      heading: "The short version",
      blocks: [
        {
          kind: "list",
          items: [
            "Nothing is kept on your device beyond what the site needs to work, unless you have an account and have said yes to more.",
            "That is why a signed-out visitor sees no cookie banner: there is nothing to ask about.",
            "There is no advertising pixel on HabitatSpot and no code that could load one.",
            "We buy no screen-recording service, so nothing here records what your screen looked like.",
            "The typefaces and the map both come from our own address, so no other company is told what you are reading or which street you are looking at.",
          ],
        },
      ],
    },
    {
      id: "how-we-ask",
      heading: "How the question is asked where you are",
      blocks: [
        {
          kind: "paragraph",
          text: "The shape of the question depends on where you are, which we work out from your connection at the edge of our network. The answer is always yours; only the shape changes.",
        },
        {
          kind: "pairs",
          termLabel: "Where you are",
          valueLabel: "What happens",
          rows: [
            [
              "The European Union, the European Economic Area, the United Kingdom or Switzerland",
              "Nothing beyond the strictly necessary happens until you agree. Product analytics stays off until you turn it on.",
            ],
            [
              "The United States",
              "Product analytics may run unless you turn it off, and if your browser sends a 'do not sell or share' signal we treat that on its own as a no — you do not have to tell us twice.",
            ],
            [
              "Everywhere else",
              "A short notice, once, with the switch always available in your settings and on this page.",
            ],
          ],
        },
        {
          kind: "paragraph",
          text: "Whichever shape you get, the buttons are the same size and the same colour. Refusing is exactly one tap, like agreeing. There is no quiet 'manage' link and no pre-ticked box anywhere on this site.",
        },
      ],
    },
    {
      id: "everything-we-store",
      heading: "Everything we keep on your device",
      blocks: [
        {
          kind: "paragraph",
          text: "This list is generated from the same register the site itself works from, so it cannot fall behind. If something is not on this list, we do not store it.",
        },
        { kind: "slot", slot: "storage-keys" },
      ],
    },
    {
      id: "your-choices",
      heading: "Your choices",
      blocks: [
        {
          kind: "paragraph",
          text: "One thing on HabitatSpot waits for your permission: product analytics, which records which parts of the site you used, tied to your account, so that we can fix what is confusing. It is written by our own server and never leaves it. Everything else on the list above is either how the site works or a setting you chose yourself.",
        },
        {
          kind: "list",
          ordered: true,
          items: [
            "To change your mind at any time: open your account settings and go to Privacy. The switch there is the same switch as the one on the banner, and turning it off also deletes what was collected under it.",
            "To have your browser answer for you: turn on the 'do not sell or share my personal information' signal — Global Privacy Control — in your browser or its extension. We read it on every request and treat it as a no, without asking you again.",
            "To clear what is already stored: use your browser's own controls for this site. Signing out clears the sign-in cookie by itself.",
            "To be forgotten completely: delete your account from the same Privacy screen. Everything goes 30 days later.",
          ],
        },
        {
          kind: "callout",
          label: "We do not sell your information",
          text: "HabitatSpot does not sell or share personal information for advertising, to anybody, in any country. The choice above exists because the law says you must be able to make it, not because there is a sale to stop.",
        },
      ],
    },
    {
      id: "what-we-do-not-do",
      heading: "What is not here, and will not be added quietly",
      blocks: [
        {
          kind: "list",
          items: [
            "No advertising or marketing cookie of any kind, ours or anybody else's.",
            "No session replay: nothing records what your screen looked like.",
            "No third-party script that runs before you have agreed to it. The one outside service your browser reaches on an ordinary visit is the invisible check that you are a person, on five named actions, and it is listed in the processors table on the privacy notice.",
            "No fingerprinting: we do not try to recognise a device by its shape.",
            "No cross-site tracking, and nothing shared with a data broker.",
          ],
        },
        {
          kind: "paragraph",
          text: "If any of that ever changes, it is a material change: the line appears in the history at the bottom of this page and everyone with an account is emailed before it happens.",
        },
      ],
    },
  ],
};
