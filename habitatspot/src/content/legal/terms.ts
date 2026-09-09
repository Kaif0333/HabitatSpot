import { entityValueOr } from "./entity";
import type { LegalDocument } from "./types";
import { LEGAL_VERSIONS } from "./versions";

/**
 * The terms of use.
 *
 * Written to be read, not to be survived: short sentences, no defined-term
 * blocks, no "hereinafter". Everything the product rules require is here —
 * our status as an advertising medium, no agency and no brokerage, money never
 * moving between users, what may not be posted, the permission you give us to
 * show your listing, the 18-and-over rule, how an account ends, the law that
 * applies, and the two disclaimers that matter most: property and work abroad.
 */
export const TERMS_DOCUMENT: LegalDocument = {
  slug: "terms",
  name: "Terms of use",
  metaDescription:
    "The agreement between you and HabitatSpot: we are an advertising medium, not a broker or an employer, money never moves between users through this site, and here is what may not be posted.",
  lead: "This is the agreement between you and HabitatSpot. It is short on purpose. If a sentence here is unclear, that is our mistake and we would like to be told.",
  who: "Anyone who uses the site, whether or not they have an account",
  versions: LEGAL_VERSIONS.terms,
  sections: [
    {
      id: "what-we-are",
      heading: "What HabitatSpot is, and what it is not",
      blocks: [
        {
          kind: "callout",
          label: "The sentence this whole agreement rests on",
          text: "HabitatSpot is an advertising medium. We are not a broker, agent, promoter or employer, we never take a commission, and money never moves between users through this site.",
        },
        {
          kind: "paragraph",
          text: "We give owners, sellers and employers somewhere to describe what they have, and we give seekers and candidates a way to find it and to write to them. That is the whole product. We do not own, visit, inspect, manage or represent any home, plot, property or job on the site, and we are not a party to whatever you and the other person agree between yourselves.",
        },
        {
          kind: "paragraph",
          text: "Because we take no commission, we have no interest in whether a deal happens. We make money in two ways only, both of them paid by the person advertising: a Premium subscription, and a Spotlight slot that puts a listing in a featured position for one cycle. Anything paid for is labelled on screen wherever it appears.",
        },
        {
          kind: "paragraph",
          text: "Seekers and candidates never pay us anything, and no employer or owner may ask them for money either. That rule is not negotiable and breaking it ends an account.",
        },
      ],
    },
    {
      id: "who-you-are-dealing-with",
      heading: "Who you are dealing with",
      blocks: [
        {
          kind: "paragraph",
          text: "HabitatSpot is run by the business named below. The same details appear on the refunds page and on every invoice.",
        },
        { kind: "slot", slot: "company-details" },
      ],
    },
    {
      id: "who-may-use-it",
      heading: "Who may use HabitatSpot",
      blocks: [
        {
          kind: "paragraph",
          text: "You must be 18 or over. We do not ask for your date of birth and we do not store one — you tick a box saying you are 18 or over when you sign up, and we take you at your word. If somebody tells us an account belongs to a person under 18, we suspend it while we look. There is no parental-consent route and no way for a person under 18 to post or apply.",
        },
        {
          kind: "list",
          items: [
            "One account per person. If you post on behalf of a business, use one account for that business and keep its details accurate.",
            "Give real details. A name that is not yours, a business number that belongs to somebody else, or a photograph of a place you have never seen is grounds for removal.",
            "Do not let anybody else use your account, and tell us if you think somebody has.",
            "Do not scrape the site, copy listings in bulk, or run software against it. Ordinary browsing is welcome; automated harvesting is not, and it is blocked at the door.",
            "Do not try to get around contact masking, the rate limits, or a suspension.",
          ],
        },
      ],
    },
    {
      id: "what-you-may-not-post",
      heading: "What may not be posted",
      blocks: [
        {
          kind: "paragraph",
          text: "This list is enforced by checks that run the moment you press publish, and by people afterwards. The community rules explain each one with examples; this is the list itself.",
        },
        {
          kind: "list",
          items: [
            "Anything that is not a real home, plot, property or job that is genuinely available right now.",
            "Somebody else's listing, photographs or wording, or photographs you do not have the right to use.",
            "Photographs that are not of the actual place, and pictures made by a computer presented as photographs. A computer-made picture is allowed only when it is labelled as one.",
            "Any request for money from a seeker or a candidate — a registration charge, a file charge, a token amount, a refundable deposit paid to see a place, or a payment to be considered for a job.",
            "Phone numbers, email addresses, payment handles, social handles or links in a listing, a photograph, a job description or a message. Contact details are exchanged through the site, once, after an unlock.",
            "Wording that excludes people in ways the law does not allow — by religion, caste, region, language, marital status, disability, sex, gender, sexual orientation, pregnancy or age. Accommodation restricted to women, and other restrictions the law itself permits, are set through the category rather than written into the text.",
            "Work abroad advertised without the recruiter licence that country and ours require, and any job that asks a candidate to hand over original documents.",
            "Anything unlawful: adult services, drugs, weapons, wildlife, stolen goods, or content a court has ordered removed.",
            "Intimate images of anybody, and any content involving a child.",
            "Pretending to be another person, a business, or a government body.",
            "Claims about ownership, approval or title that you cannot support if asked.",
            "Software or links meant to damage a device, and anything that attacks the site itself.",
          ],
        },
        {
          kind: "paragraph",
          text: "We may remove anything on this list without asking first, and for anything a court or a government body lawfully orders us to remove, we remove it first and review afterwards. You are always told which rule was applied, and you can appeal it in one tap.",
        },
      ],
    },
    {
      id: "your-listing",
      heading: "Your listing stays yours",
      blocks: [
        {
          kind: "paragraph",
          text: "You keep every right you have in what you post. You give us permission to store, resize, crop, compress and display your listing and its photographs so that the site can show them — on the listing page, in search results, in area pages, in the picture attached to a shared link, and in the alert emails somebody has asked for. The permission is worldwide, costs nothing, and exists only so the site can do its job.",
        },
        {
          kind: "paragraph",
          text: "It lasts while the listing is on the site, and for the twelve months a closed or expired listing stays in our records before it is erased. It ends then. We never sell your photographs, never license them to anybody else, and never use them to advertise HabitatSpot itself without asking you first.",
        },
        {
          kind: "paragraph",
          text: "By posting, you confirm that the place or job is real, that you have the right to advertise it, and that you have the right to use every photograph in it.",
        },
      ],
    },
    {
      id: "property",
      heading: "Property — what we have not checked",
      blocks: [
        {
          kind: "callout",
          label: "On every home and property listing",
          text: "Owner-declared. HabitatSpot has not verified this listing, its owner, or any document.",
        },
        {
          kind: "callout",
          label: "On every plot with an outline drawn on it",
          text: "Indicative boundary drawn by the owner. Not a survey. Verify title and encumbrance through the official land records before any payment.",
        },
        {
          kind: "paragraph",
          text: "Every badge on the site says who declared the thing it describes. A badge is never a statement by us that we checked a document, a title, an approval or an identity, because we do not. Where a badge says a number matched a public register, that is exactly what it means and no more.",
        },
        {
          kind: "paragraph",
          text: "Before you pay anybody anything: visit the place, meet the person, and check the title and encumbrance yourself through the official land records for that state. Never pay before visiting. We never collect money and we never send booking codes.",
        },
      ],
    },
    {
      id: "jobs",
      heading: "Jobs — no fees, and work abroad",
      blocks: [
        {
          kind: "callout",
          label: "On every job",
          text: "No fees. HabitatSpot never charges candidates, and no employer may. Report anyone who asks you for money.",
        },
        {
          kind: "paragraph",
          text: "Employers advertise here. We do not employ anybody through the site, we do not place candidates, and we are not a recruitment agency. Whether somebody is hired, on what terms, and whether they are paid, is between the employer and the candidate.",
        },
        {
          kind: "paragraph",
          text: "Work in another country may only be advertised by a recruiter holding the licence the law requires for that, and only where our rules for that country allow it. We block the ones we cannot support. An advertisement for work abroad that asks you for money, for your passport, or for a payment to a personal account is a scam every single time — leave it and report it.",
        },
      ],
    },
    {
      id: "chat-and-contact",
      heading: "Messages, and why contact details are hidden",
      blocks: [
        {
          kind: "paragraph",
          text: "Conversations happen on the site. Every message is checked for phone numbers, email addresses, payment handles and links before it is stored, and those parts are locked. The owner or employer can unlock a conversation's contact details with a subscription, and after that both sides can see them. That is how the site pays for itself, and it is also why a stranger cannot lift your phone number off a page.",
        },
        {
          kind: "paragraph",
          text: "About nine attempts in ten to slip a number past that check are stopped. We do not pretend it is all of them. Repeatedly trying to get around it slows your account down and then stops it.",
        },
        {
          kind: "paragraph",
          text: "Be decent to each other. Threats, harassment, and messages sent in bulk are grounds for removal on the first occurrence.",
        },
      ],
    },
    {
      id: "paying-us",
      heading: "Paying us",
      blocks: [
        {
          kind: "paragraph",
          text: "Premium and Spotlight are the only things sold on HabitatSpot, and only owners, sellers and employers can buy them. Prices are shown with tax included before you pay. A subscription renews each month until you cancel, and cancelling takes two taps.",
        },
        {
          kind: "paragraph",
          text: "Buying either one buys placement and tools. It does not buy a tenant, a buyer, a hire, or a promise that anybody will write to you. Anything paid for is labelled 'Featured · Paid placement' wherever it is shown, including on a phone.",
        },
        {
          kind: "paragraph",
          text: "The refunds and cancellation page is part of this agreement and sets out exactly when money comes back.",
        },
      ],
    },
    {
      id: "ending",
      heading: "Ending an account",
      blocks: [
        {
          kind: "paragraph",
          text: "You can close your account whenever you like, from your settings. Your listings come down at once and your profile stops being visible. Thirty days later everything is erased for good — profile, listings, photographs and the locked contact details in your conversations. Two things outlive that, because the law requires it: the record that an account existed and when it was used, kept for 180 days in a locked table, and payment and tax records, kept for eight years.",
        },
        {
          kind: "paragraph",
          text: "We can suspend or end an account for: an upheld report, content on the banned list, asking a seeker or candidate for money, pretending to be somebody else, repeatedly evading contact masking, or an order from a court or government body. We tell you which rule was applied and you have one tap to appeal, with thirty days to use it. If we have your money for a period you can no longer use, we return the unused part.",
        },
        {
          kind: "paragraph",
          text: "We may also stop offering the site, or part of it. If that happens you get reasonable notice, a way to take your own information with you, and a refund of anything paid for a period you cannot use.",
        },
      ],
    },
    {
      id: "responsibility",
      heading: "What we are responsible for, and what we are not",
      blocks: [
        {
          kind: "paragraph",
          text: "We are responsible for running the site properly, for keeping what you tell us private in the way our privacy notice describes, and for doing what we say we will do on these pages.",
        },
        {
          kind: "paragraph",
          text: "We are not responsible for what another person on the site says or does: whether a place exists as described, whether a job is real, whether somebody turns up, whether a deposit is returned, or whether a title is sound. We do not check any of those things and we say so on every listing. As far as the law allows, that is where our responsibility ends.",
        },
        {
          kind: "paragraph",
          text: "Nothing here takes away a right you have under consumer law, or any right that cannot be signed away. If a court decides one sentence of this agreement cannot stand, the rest of it still does.",
        },
      ],
    },
    {
      id: "law",
      heading: "The law that applies",
      blocks: [
        {
          kind: "paragraph",
          text: `This agreement is governed by ${entityValueOr("governingLaw", "the laws of India")}. A dispute is heard by the courts of ${entityValueOr("jurisdictionCity", "the city in India where the business is registered")}.`,
        },
        {
          kind: "paragraph",
          text: "HabitatSpot is open worldwide. If you use it from a country whose law gives you rights that cannot be given up by agreement, you keep those rights and this section does not touch them.",
        },
        {
          kind: "paragraph",
          text: "Before a court, please try the grievance desk. It is a real person, it answers within 24 hours, and it resolves within 15 days.",
        },
      ],
    },
    {
      id: "changes",
      heading: "Changes to this agreement",
      blocks: [
        {
          kind: "paragraph",
          text: "Every version of this document is kept, and the history at the bottom of this page says what changed and when. When a change alters what you agreed to, everyone with an account is emailed before it takes effect, and you can close your account instead of accepting it.",
        },
        {
          kind: "paragraph",
          text: "We will not change these terms quietly. There is no version of this page you cannot see.",
        },
      ],
    },
  ],
};
