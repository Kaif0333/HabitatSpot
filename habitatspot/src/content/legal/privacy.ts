import { PROCESSORS_INTRODUCTION } from "./processors";
import type { LegalDocument } from "./types";
import { LEGAL_VERSIONS } from "./versions";

/**
 * The privacy notice.
 *
 * Everything the product rules require is here and in this order: what we
 * hold, why, and what allows us to; who else touches it and where they are;
 * what crosses a border; how long each thing is kept; every right and how to
 * use it without asking us; who to complain to, here and to a regulator.
 *
 * Two blocks on this page are not written by hand and must never be. The
 * processors table is generated from the service register, so a company we use
 * but have not named cannot exist. The list of what is kept on your device is
 * generated from the consent feature, so the page cannot drift from the code.
 */
export const PRIVACY_DOCUMENT: LegalDocument = {
  slug: "privacy",
  name: "Privacy notice",
  metaDescription:
    "What HabitatSpot holds about you, why, who else touches it and where they are, how long we keep it, and how to get, correct or erase it yourself in minutes.",
  lead: "What we hold about you, why we hold it, who else sees it, and how to get it back, change it or erase it. Every rights request is handled by you, in your own settings, in minutes.",
  who: "Everybody — you do not need an account to read this",
  versions: LEGAL_VERSIONS.privacy,
  sections: [
    {
      id: "short-version",
      heading: "The short version",
      blocks: [
        {
          kind: "list",
          items: [
            "We ask for as little as the site can work with. There is no date of birth anywhere in our database, and no identity document is ever uploaded to us.",
            "Your phone number is never on a page anybody can read. It is kept apart from everything else and is revealed only inside one conversation, after the owner or employer unlocks it.",
            "We sell nothing about you, to anybody, ever. There is no advertising on HabitatSpot and no code that could load an advertising script.",
            "The map and the address search never learn who you are: your browser asks us, and our own server asks them.",
            "You can download everything we hold, correct it, or erase it, from your own settings, without writing to us.",
          ],
        },
      ],
    },
    {
      id: "who-is-responsible",
      heading: "Who is responsible for your information",
      blocks: [
        {
          kind: "paragraph",
          text: "The business that runs HabitatSpot decides what is collected and why, and is answerable for it. Its details are on the refunds page and in the terms of use. For anything about your personal information, the person to write to is named at the bottom of this page.",
        },
        {
          kind: "paragraph",
          text: "HabitatSpot is open worldwide and the business is in India, so Indian data protection law applies to everything we do. Where you are in the European Union, the European Economic Area, the United Kingdom or Switzerland, the rights that law gives you apply too, and the sections below are written so that both are satisfied by the same behaviour rather than by two different promises.",
        },
      ],
    },
    {
      id: "what-we-hold",
      heading: "What we hold, why, and what allows us to",
      blocks: [
        {
          kind: "paragraph",
          text: "This is the whole list. Nothing is collected that is not on it. 'The agreement with you' means we need it to give you the thing you asked for; 'our legitimate interest' means we have weighed our reason against your privacy and written down why it is fair; 'your consent' means nothing happens until you say yes, and you can change your mind.",
        },
        {
          kind: "records",
          fields: ["Why we hold it", "What allows us to"],
          rows: [
            {
              title: "Your email address",
              values: [
                "To create the account, to sign you in, and to send you the notifications you asked for.",
                "The agreement with you.",
              ],
            },
            {
              title: "Your name and photograph, if you add one",
              values: [
                "So the person you are writing to can see who is writing. Both are optional and a shortened name is shown in public.",
                "The agreement with you.",
              ],
            },
            {
              title: "Your phone number, if you add one",
              values: [
                "For one purpose only: so it can be revealed inside a conversation after an unlock. It is kept in a separate table that no ordinary page can read.",
                "The agreement with you.",
              ],
            },
            {
              title: "Your listing: text, photographs and location",
              values: [
                "To show the listing. The exact point is kept apart from the rounded point; the public page and the map show the rounded one, about 200 metres across.",
                "The agreement with you.",
              ],
            },
            {
              title: "Your messages",
              values: [
                "To deliver the conversation. Contact details inside a message are stored locked, in a table with no read permission at all, and are released only by an unlock inside that conversation.",
                "The agreement with you.",
              ],
            },
            {
              title: "Device and log information",
              values: [
                "The network address, the browser, and what was asked for. Used to stop scraping, fraud and abuse, and to work out what broke.",
                "Our legitimate interest in keeping the site working and its users unharassed.",
              ],
            },
            {
              title: "Page counts, with no name attached",
              values: [
                "To know whether the site works. Counted on our own server against a visitor number that is worked out fresh each day and thrown away, so it is never tied to you.",
                "Our legitimate interest in knowing whether the site works.",
              ],
            },
            {
              title: "Product analytics",
              values: [
                "Which parts of the site people actually use, tied to an account, so we can fix what is confusing. Written by our own server, never by a script in your browser.",
                "Your consent, asked once, quietly, after you sign in. Off until you say yes.",
              ],
            },
            {
              title: "What you have paid for",
              values: [
                "To give you what you bought and to keep the tax records the law requires. Card and bank details never reach our servers — the payment company handles those.",
                "The agreement with you, and the law.",
              ],
            },
            {
              title: "Reports, appeals and tickets",
              values: [
                "To look into what was reported, to answer you, and to show that we acted. A free-text reason is never sent to any analytics tool.",
                "Our legal duty to act on complaints, and our legitimate interest in a site people are not cheated on.",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "what-we-never-collect",
      heading: "What we never collect",
      blocks: [
        {
          kind: "list",
          items: [
            "Your date of birth. There is no column for one anywhere in the database. Being 18 or over is a tick.",
            "Your religion, caste, community, health or any other special category of information. We do not ask and there is nowhere to put it.",
            "Identity or ownership documents. In the property flow you may record that a document exists, by name — no file is ever uploaded to us.",
            "Card, bank or payment-instrument numbers. Those go straight to the payment company from the payment screen.",
            "Your exact location, unless you ask for it: the phone's location is used only when you tap to use it, and even then the published point is rounded.",
            "Anything at all about a signed-out visitor beyond what the site needs to work. That is why no cookie banner appears until you have an account.",
          ],
        },
      ],
    },
    {
      id: "contact-masking",
      heading: "Why your phone number is not on any page",
      blocks: [
        {
          kind: "paragraph",
          text: "This is the one thing we build most carefully, so it is worth explaining. Contact details are never stored on any row that another person is allowed to read. Every message is checked before it is written down, and the parts that look like a phone number, an email address, a payment handle or a link are stored separately, in a table that has no read permission for anybody at all — not for another user, and not for an ordinary page of ours.",
        },
        {
          kind: "paragraph",
          text: "The only way those parts come back is one function that checks three things: that you are in that conversation, that the account has an active subscription, and that it is under 200 unlocks a day. It records the unlock, then returns the details to both sides of that one conversation. Nobody can harvest numbers from HabitatSpot, and that is enforced by the database rather than by our good intentions.",
        },
      ],
    },
    {
      id: "processors",
      heading: "Who else touches your information",
      blocks: [
        { kind: "paragraph", text: PROCESSORS_INTRODUCTION },
        { kind: "slot", slot: "processors" },
      ],
    },
    {
      id: "transfers",
      heading: "Where it lives, and when it crosses a border",
      blocks: [
        {
          kind: "paragraph",
          text: "The database, the sign-in system and the photographs all sit in one region, chosen once and not changeable afterwards. That region is named in the table above. Email leaves that region: it is sent from the European Union. The payment company is in India. Hosting and the invisible check that you are a person, not a script, run on worldwide networks operated by companies in the United States. The satellite picture behind the plot-drawing tool is served by a company in the United States, but our own server fetches it, so they never see you.",
        },
        {
          kind: "paragraph",
          text: "Where information reaches a company outside India or outside Europe, it travels under that company's own standard contractual protections, and only ever the part of it named in the table. For most of the rows the honest answer is that nothing of yours reaches them at all.",
        },
        {
          kind: "paragraph",
          text: "Two deliberate choices are worth naming. The typefaces this page is set in are our own files, served from our own address, so no type company is told that you are reading. And the map, the satellite picture and the address search all go through our own server, because a request for a map tile otherwise tells a stranger exactly which street you were looking at.",
        },
      ],
    },
    {
      id: "retention",
      heading: "How long we keep things",
      blocks: [
        {
          kind: "paragraph",
          text: "These are not intentions. Each line is a scheduled job that runs whether or not anybody is watching.",
        },
        {
          kind: "pairs",
          termLabel: "What",
          valueLabel: "How long",
          rows: [
            [
              "An account nobody has signed into",
              "24 months from the last sign-in, with a warning email before anything is erased",
            ],
            ["A conversation", "24 months after the last message in it"],
            [
              "A listing that has expired or been closed",
              "12 months, then erased. The public page says the listing is gone from the first day",
            ],
            [
              "A candidate profile that employers can see",
              "12 months from the day you agreed to it, and you can renew it",
            ],
            ["Server and security logs", "180 days"],
            [
              "The record that a deleted account existed",
              "180 days in a locked table, because the law requires it to be kept",
            ],
            ["Payment and tax records", "8 years, because tax law requires it"],
            ["Page counts and product analytics", "13 months"],
            [
              "A report, a ticket or an appeal",
              "Kept while it is open, then for as long as the account it concerns, so that an appeal can be answered",
            ],
          ],
        },
      ],
    },
    {
      id: "your-rights",
      heading: "Your rights, and how to use them yourself",
      blocks: [
        {
          kind: "paragraph",
          text: "Every one of these is a button in your own settings, under Privacy. You do not have to write to us, quote a law, or prove who you are twice. We promise an answer within one month because that is the legal clock; in practice these take minutes.",
        },
        {
          kind: "records",
          fields: ["What it means", "How to use it"],
          rows: [
            {
              title: "Get a copy of everything",
              values: [
                "One file with your profile, your listings, your messages, your saved searches and your payment history.",
                "Settings, then Privacy, then 'Download my information'. The file is produced while you wait.",
              ],
            },
            {
              title: "Correct something",
              values: [
                "Anything wrong about you, put right.",
                "Edit it in your profile or your listing. If something cannot be edited on screen, the grievance desk will change it.",
              ],
            },
            {
              title: "Erase your account",
              values: [
                "Everything goes: profile, listings, photographs, and the locked contact details in your conversations.",
                "Settings, then Privacy, then 'Delete my account'. Listings come down at once; the erasure completes 30 days later.",
              ],
            },
            {
              title: "Change your mind about consent",
              values: [
                "Product analytics stops the moment you turn it off, and what was collected under it is deleted.",
                "Settings, then Privacy, then the analytics switch. Also reachable from the cookies page.",
              ],
            },
            {
              title: "Object, or ask us to pause",
              values: [
                "Tell us to stop using something we hold on the grounds of our own legitimate interest, or to hold it without using it while a disagreement is sorted out.",
                "The grievance desk. Answered within 15 days.",
              ],
            },
            {
              title: "Nominate somebody",
              values: [
                "Name a person who may act for you if you die or cannot act for yourself. Indian data protection law provides for this and we support it.",
                "Settings, then Privacy, then 'Nominate someone'.",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "device",
      heading: "What is kept on your device",
      blocks: [
        {
          kind: "paragraph",
          text: "Every single thing HabitatSpot stores on your device is listed by name on the cookies page, with what it is for, how long it lasts and how to change it. In short: nothing at all is stored for a signed-out visitor beyond what the site needs to work, which is why no banner appears; there are no advertising cookies because there is no advertising; and there is no screen-recording service because we buy none.",
        },
      ],
    },
    {
      id: "under-18",
      heading: "People under 18",
      blocks: [
        {
          kind: "paragraph",
          text: "HabitatSpot is for adults. We do not knowingly hold information about anybody under 18, we ask for no date of birth, and there is no route for a person under 18 to post, apply or be advertised for. If you believe an account belongs to somebody under 18, report it — the account is suspended while we look, and if it is, everything on it is erased.",
        },
      ],
    },
    {
      id: "if-something-leaks",
      heading: "If something leaks",
      blocks: [
        {
          kind: "paragraph",
          text: "We tell the regulator without delay and follow with a full report within 72 hours. Everybody affected is told directly, in plain language: what happened, exactly what of theirs was involved, and what to do about it. There is no size of leak we treat as too small to report, and we do not wait to be asked.",
        },
      ],
    },
    {
      id: "complaining",
      heading: "Complaining — to us, and to a regulator",
      blocks: [
        {
          kind: "paragraph",
          text: "Start with us. There is a named person, they answer within 24 hours, and they resolve within 15 days — 72 hours where the complaint is about somebody pretending to be you, about your own work being copied, or about misinformation.",
        },
        { kind: "slot", slot: "grievance-contact" },
        {
          kind: "paragraph",
          text: "You never have to come to us first, and you can go over our heads at any point. In India, that is the Data Protection Board of India, set up under the Digital Personal Data Protection Act 2023. In the European Union or the European Economic Area, it is the data protection authority of the country you live in. In the United Kingdom it is the Information Commissioner's Office. In Switzerland it is the Federal Data Protection and Information Commissioner.",
        },
      ],
    },
    {
      id: "changes",
      heading: "Changes to this notice",
      blocks: [
        {
          kind: "paragraph",
          text: "The history at the bottom of this page lists every version with the date and what changed. When a change alters what we do with your information, everybody with an account is emailed before it takes effect. Nothing on this page is ever rewritten without a line in that history.",
        },
      ],
    },
  ],
};
