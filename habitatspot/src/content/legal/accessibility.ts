import { LEGAL_ENTITY } from "./entity";
import type { LegalDocument } from "./types";
import { LEGAL_VERSIONS } from "./versions";

/**
 * The accessibility statement.
 *
 * Written to be true rather than reassuring. Everything claimed here is
 * checked by something in the build — the automated pass, the tap-target rule,
 * the colour rule, the reduced-motion rule — and the places we fall short are
 * named rather than left out.
 */
export const ACCESSIBILITY_DOCUMENT: LegalDocument = {
  slug: "accessibility",
  name: "Accessibility",
  metaDescription:
    "How HabitatSpot is built to be used with a keyboard, a screen reader, a magnifier or reduced motion — what is checked on every change, where we still fall short, and how to tell us about a problem.",
  lead: "How HabitatSpot is built to be used by everybody, what we check on every single change, and the places we already know are not good enough yet.",
  who: "Anybody who uses a keyboard, a screen reader, a magnifier, or simply a small phone",
  versions: LEGAL_VERSIONS.accessibility,
  sections: [
    {
      id: "what-we-aim-at",
      heading: "What we are aiming at",
      blocks: [
        {
          kind: "paragraph",
          text: "HabitatSpot is built to meet the Web Content Accessibility Guidelines, version 2.2, at level AA, on every public page. That is the standard most laws point at, including the Indian standard for websites and the European accessibility rules.",
        },
        {
          kind: "paragraph",
          text: "We do not claim to have reached it everywhere. The section further down says where we know we have not. Finding somewhere else we have not is a favour to us, and there is a route at the bottom of this page for telling us.",
        },
      ],
    },
    {
      id: "what-is-built-in",
      heading: "What is built in, not bolted on",
      blocks: [
        {
          kind: "paragraph",
          text: "Each of these is part of the components themselves, so a new page gets them without anybody remembering to.",
        },
        {
          kind: "list",
          items: [
            "Everything you can tap is at least 44 pixels across to a finger, even where the drawing inside it is smaller. A check fails the build if something is not.",
            "Keyboard focus is a single visible ring, the same on every control on the site, and it never disappears. You can reach every part of every page with a keyboard alone, in an order that makes sense.",
            "Ordinary text meets a contrast of 4.5 to 1 or better against what is behind it, in the light look and the dark one, and in all three modes. Coloured text uses a separate, darker token from the colour used for a button, precisely so that reading it is not a struggle.",
            "Colour is never the only signal. A status is a word, an icon and a colour together — never a coloured dot on its own.",
            "Every picture that carries meaning has a description; pictures that are decoration are marked as decoration so a screen reader skips them rather than reading a file name.",
            "Every form control has a real label, in front of the field rather than inside it, so the label does not vanish the moment you start typing. An error says what to do, next to the field, and is announced.",
            "If your device is set to reduce motion, motion stops. Videos do not play by themselves, animations become a plain change of state, and nothing moves that you did not ask to move.",
            "Nothing flashes. There is no content on the site that flashes more than three times a second, because that can cause a seizure.",
            "The page can be enlarged to 200 per cent, and reflowed to a 320-pixel-wide window, without anything being cut off or needing to be dragged sideways.",
            "Headings are real headings in a real order, so a screen reader's own list of headings is a working table of contents for the page.",
            "Typefaces come from our own address rather than a font company, so they load even on a restricted network and nothing is told about you.",
            "The headline and, on a listing, the price are readable with scripting switched off. A check in the build fetches every public page type without scripting to prove it.",
          ],
        },
      ],
    },
    {
      id: "how-we-check",
      heading: "How we check, and how often",
      blocks: [
        {
          kind: "list",
          items: [
            "An automatic accessibility pass runs against every page type on every change, in two looks and three modes. The rule is zero violations, not 'nothing serious'.",
            "A separate check measures every tap target, looks for a colour typed in by hand, and fails on a page that asks another company's server for a typeface or a script.",
            "The reduced-motion setting is tested as its own state, not assumed.",
            "Before a stage is shown to anybody, the whole site is walked with a keyboard, and the wizards, the chat, the payment screen and the report form are walked with a screen reader by a person.",
            "This statement is reviewed at least once a year, at the same time as the community rules.",
          ],
        },
        {
          kind: "paragraph",
          text: "An automatic pass catches perhaps half of what matters. That is why the manual walk exists, and why the route at the bottom of this page matters more than either.",
        },
      ],
    },
    {
      id: "where-we-fall-short",
      heading: "Where we know we fall short",
      blocks: [
        {
          kind: "paragraph",
          text: "Honest list. Each of these has a workaround today and a fix planned.",
        },
        {
          kind: "records",
          fields: ["The problem", "What to do meanwhile"],
          rows: [
            {
              title: "The map",
              values: [
                "A map is a picture of a place, and no description of one is as useful as the map is to a sighted person.",
                "Everything the map filters is also a list, with the same results in the same order, and the list is the one we test. You never have to use the map to use the site.",
              ],
            },
            {
              title: "Drawing a plot boundary",
              values: [
                "Tapping corners on a satellite picture needs a pointer, and the keyboard version is slower and harder.",
                "You can walk the boundary with a phone's location instead, or type the area and leave the outline off. A listing without an outline is published normally.",
              ],
            },
            {
              title: "Video on the home pages",
              values: [
                "The short films behind the three home pages have no narration and no captions, because they have no speech.",
                "Nothing is said only in a video. Every one of them has a still picture behind it and text beside it that carries the whole message.",
              ],
            },
            {
              title: "Long tables on a small screen",
              values: [
                "Some tables — the processors list, for one — have too many columns to fit a phone.",
                "Those are printed as a labelled list rather than a table, which reads properly on a phone and in a screen reader. A few tables in the dashboard still scroll sideways.",
              ],
            },
            {
              title: "Photographs supplied by other people",
              values: [
                "We ask an owner to describe each photograph, but we cannot make a good description appear where somebody has not written one.",
                "Where no description was given, the picture is announced by what it is of — the listing's own title and the room type — rather than by a file name.",
              ],
            },
          ],
        },
      ],
    },
    {
      id: "tell-us",
      heading: "Telling us about a problem",
      blocks: [
        {
          kind: "paragraph",
          text: "If something here is unusable for you, that is a fault and we want it. Use the grievance desk on this site: it works without an account, it gives you a ticket number at once, and it is the same desk with the same clocks as every other complaint — acknowledged within 24 hours, resolved within 15 days.",
        },
        {
          kind: "paragraph",
          text: "It helps if you can say which page, what you were trying to do, and what you were using — a screen reader and its version, a magnifier, a keyboard alone. It is not required. 'The filter sheet traps my keyboard' is a perfectly good report.",
        },
        {
          kind: "paragraph",
          text: "If you would rather somebody simply did the thing for you — post a listing, send a message, read a page out — say so on the same ticket and a person will.",
        },
      ],
    },
    {
      id: "about-this-statement",
      heading: "About this statement",
      blocks: [
        {
          kind: "paragraph",
          text: `This statement covers ${LEGAL_ENTITY.websiteAddress} and every page on it, including the account, dashboard and chat areas. It is based on what we have tested ourselves. No outside audit has been done yet; when one is, its date and who did it are added here and the version below changes.`,
        },
      ],
    },
  ],
};
