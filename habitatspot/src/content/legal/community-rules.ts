import { COMMUNITY_RULES_REMINDER } from "./reminders";
import type { LegalDocument } from "./types";
import { LEGAL_VERSIONS } from "./versions";

/**
 * The community rules.
 *
 * The one document on the site that is re-sent to everybody once a year. The
 * date it goes out is not typed into this page — it is read from
 * `reminders.ts`, which is also what the scheduled job reads, so the promise
 * on the page and the job that keeps it cannot drift apart.
 */
export const COMMUNITY_RULES_DOCUMENT: LegalDocument = {
  slug: "community-rules",
  name: "Community rules",
  metaDescription:
    "The rules for stays, property and jobs on HabitatSpot: no fee is ever asked of a seeker or a candidate, no picture is passed off as something it is not, and here is what happens when a rule is broken.",
  lead: "How to post, message and behave here — and what happens when somebody does not. These rules exist to keep the site worth using, not to catch you out.",
  who: "Everybody who posts or messages. Emailed to every account once a year.",
  versions: LEGAL_VERSIONS["community-rules"],
  sections: [
    {
      id: "the-five",
      heading: "Five rules that apply everywhere",
      blocks: [
        {
          kind: "list",
          ordered: true,
          items: [
            "Advertise only what is real and available right now. If it is gone, close the listing — it takes one tap.",
            "Never ask a seeker or a candidate for money. Not a registration charge, not a file charge, not a token amount, not a deposit to be shown a place. Owners and employers pay us; seekers and candidates pay nobody.",
            "Show the actual place or the actual job. Photographs must be of it, descriptions must match it, and a picture made by a computer must be labelled as one.",
            "Keep contact details out of listings, photographs and messages. They are exchanged through the site, once, after an unlock. This is what stops a stranger scraping your phone number.",
            "Treat people the way you would if they were standing in front of you. Threats, harassment, and wording that excludes people in ways the law does not allow are removed on the first occurrence.",
          ],
        },
      ],
    },
    {
      id: "stay",
      heading: "Stay & Rentals",
      blocks: [
        {
          kind: "list",
          items: [
            "Post the real all-in cost of the first month: rent, deposit, maintenance and any one-off charge. A figure that grows when somebody visits is the single most common complaint we receive.",
            "One listing per place. The same room posted five times to fill the page is removed, and it costs you the Direct Owner badge.",
            "If you are a paid operator of a hostel or a PG, say so — there is a badge for it. Being an operator is not a problem; pretending to be an individual owner is.",
            "No brokers or agents in Stay & Rentals at all. This part of the site exists so that seekers reach owners directly.",
            "Restrictions on who may live somewhere are set through the category, never written into the description. Women-only accommodation is a category we support; 'no people from ...' is not.",
            "Do not take a deposit before somebody has seen the place. We never collect money and we never send booking codes; anybody telling you otherwise is not us.",
          ],
        },
      ],
    },
    {
      id: "buy",
      heading: "Buy & Sell Property",
      blocks: [
        {
          kind: "list",
          items: [
            "Say plainly whether you are the owner, a registered agent, or a builder. An agent posts a registration number, and buyers can filter agents out — most do.",
            "The outline you draw on a plot is your own indication of where the boundary runs. It is not a survey, we do not check it, and every plot page says so.",
            "Record documents by name only. Never upload one, and never ask a buyer to send you one.",
            "Price the whole property and let the site work out the per-unit figure. Typing a per-unit price that does not match the total is a held listing.",
            "Do not claim an approval, a title position or a clearance you cannot support if asked. 'Owner-declared' is the strongest thing any badge on this site says.",
            "Never take money before a buyer has visited and checked the land records for that state themselves.",
          ],
        },
      ],
    },
    {
      id: "jobs",
      heading: "Jobs",
      blocks: [
        {
          kind: "callout",
          label: "On every job on this site",
          text: "No fees. HabitatSpot never charges candidates, and no employer may. Report anyone who asks you for money.",
        },
        {
          kind: "list",
          items: [
            "State the pay, or say plainly that it is not stated. A blank pay field is not allowed.",
            "Never ask a candidate for money, for a payment to a personal account, or for original documents to be handed over or held.",
            "Work in another country may only be advertised by a recruiter holding the licence the law requires, and only for the countries our rules allow. Everything else is blocked when you press publish.",
            "Advertise the job that exists. A description that turns out to be a different job, a commission-only role described as salaried, or a 'training fee' revealed later, ends the account.",
            "Do not exclude candidates by religion, caste, region, marital status, disability, sex, gender, sexual orientation, pregnancy or age. Where a genuine requirement of the job needs explaining, explain it in the description.",
            "Do not ask a candidate for a bank account, an identity number, or a photograph of a document in chat. No real employer needs any of those before an offer.",
          ],
        },
      ],
    },
    {
      id: "photographs",
      heading: "Photographs and descriptions",
      blocks: [
        {
          kind: "paragraph",
          text: "A photograph on HabitatSpot has one job: to show somebody what they would actually walk into. Every rule here follows from that.",
        },
        {
          kind: "list",
          items: [
            "Use your own photographs of the actual place. Photographs lifted from another listing are detected by matching the picture itself, not the file name.",
            "A picture made or substantially altered by a computer must be labelled as one. Labelled, it is allowed — for a plan, an impression of a plot, or a room that is being built. Unlabelled, it is removed and it counts against the account.",
            "Editing that changes what the place is — a wall removed, a view added, a size stretched — is not editing, and it is treated as a false listing.",
            "No photograph may contain a phone number, an email address, a payment code or a watermark carrying contact details. The picture checks catch these.",
            "No photograph of a person who has not agreed to be in it, and no photograph of the inside of a home somebody is still living in without their agreement.",
          ],
        },
      ],
    },
    {
      id: "contact-details",
      heading: "Contact details, and why they stay off the page",
      blocks: [
        {
          kind: "paragraph",
          text: "Every message is checked before it is stored, and anything that looks like a phone number, an email address, a payment handle, a social handle or a link is locked. The owner or employer unlocks a conversation with a subscription, and then both sides can see each other's details. That is how the site pays for itself without ever taking a commission — and it is also why nobody can harvest numbers from HabitatSpot.",
        },
        {
          kind: "paragraph",
          text: "People try to get around it: spelling digits out, splitting a number across lines, using the letter O for a zero, or asking somebody to move to another app. The checks catch most of that, in English and in Hindi. Three attempts in one conversation and you get a warning; after that your daily message limit is halved and the conversation goes to a person to look at.",
        },
        {
          kind: "paragraph",
          text: "If somebody asks you to move to another app before you have even met, that is worth being careful about. Almost every scam on a marketplace begins with getting the conversation off the marketplace.",
        },
      ],
    },
    {
      id: "scams",
      heading: "The scams we actually see",
      blocks: [
        {
          kind: "paragraph",
          text: "None of these is hypothetical. If you meet one, report it — the report takes twenty seconds and does not need an account.",
        },
        {
          kind: "records",
          fields: ["How it works", "What to do"],
          rows: [
            {
              title: "The token amount",
              values: [
                "A place well below the market price, an owner who is 'out of town', and a small advance asked for to hold it. The place does not exist.",
                "Never send money before visiting. There is no such thing as holding a place on HabitatSpot.",
              ],
            },
            {
              title: "The booking code",
              values: [
                "A message claiming to be from HabitatSpot, asking you to pay a fee or confirm a code to secure a viewing.",
                "We never collect money between users and we never send booking codes. Report the account.",
              ],
            },
            {
              title: "The registration charge for a job",
              values: [
                "An offer that arrives quickly, then a request for a training fee, a security deposit, a uniform charge or a payment for 'documentation'.",
                "No employer may ever charge you. Stop, and report it.",
              ],
            },
            {
              title: "The job abroad",
              values: [
                "Work in another country, a visa arranged for you, a fee to a personal account, and your passport asked for.",
                "Only a licensed recruiter may advertise work abroad. A fee or a passport request is a scam every time.",
              ],
            },
            {
              title: "The agent posing as the owner",
              values: [
                "Somebody claims to own a place, then asks for a brokerage or a 'consultancy' charge once you are interested.",
                "There is no brokerage on HabitatSpot. Report it and use the Direct Owner filter, which is on by default.",
              ],
            },
            {
              title: "The document request in chat",
              values: [
                "A request for your identity document, bank details or a signed paper before you have met anybody.",
                "Never send a document through chat. No genuine owner or employer needs one at that stage.",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "enforcement",
      heading: "What happens when a rule is broken",
      blocks: [
        {
          kind: "paragraph",
          text: "Enforcement is a ladder, not a switch, and it is weighted so that a competitor cannot report a rival off the site. A report counts for more when it comes from an established account, counts once per group of people reporting from the same place and device, and counts for a fifth when the reporter has their own listings in the same micro-market.",
        },
        {
          kind: "list",
          ordered: true,
          items: [
            "Checks run the moment you press publish. Something held is not deleted — you are told which rule fired and you can edit and publish again.",
            "A listing that reaches enough weighted reports from separate groups of people is hidden while a person looks at it. Anything unlawful is hidden first and reviewed afterwards.",
            "You are emailed automatically, told exactly which rule was applied, and given one tap to appeal. You have 30 days to use it.",
            "Something you have paid for is never hidden automatically. It is ranked lower, marked 'Under review', and a person decides.",
            "When no upheld report remains against a listing, it comes back on its own. Nobody has to remember to restore it.",
            "Repeated upheld reports, or any of the things in the banned list on the terms page, end the account.",
          ],
        },
        {
          kind: "paragraph",
          text: "Anything nobody has reviewed within 24 hours resolves by its own rule rather than sitting in a queue for ever.",
        },
      ],
    },
    {
      id: "reporting",
      heading: "Reporting something",
      blocks: [
        {
          kind: "paragraph",
          text: "The report form works without an account and without signing in. You pick a reason from a list — you never have to type what happened, though you can — and a ticket number appears at once, with a link to follow it. What you type is never sent to any analytics tool.",
        },
        {
          kind: "paragraph",
          text: "There is a reason on the list for 'this person appears to be under 18'. Please use it. The account is suspended while we look.",
        },
      ],
    },
    {
      id: "yearly-reminder",
      heading: "We send you these rules once a year",
      blocks: [
        {
          kind: "callout",
          label: "The yearly reminder",
          text: `${COMMUNITY_RULES_REMINDER.inWords}, every account on HabitatSpot is emailed this page. ${COMMUNITY_RULES_REMINDER.why}`,
        },
        {
          kind: "paragraph",
          text: "It is one email a year and it is not marketing. It cannot be turned off, in the same way the terms of use cannot be turned off, but it is deliberately short: what changed since last year, and a link to read the rest.",
        },
        {
          kind: "paragraph",
          text: "Separately, any change to these rules that alters what you agreed to is emailed to everyone at the time it happens, not saved up for the anniversary. The history at the bottom of this page shows every change.",
        },
      ],
    },
  ],
};
