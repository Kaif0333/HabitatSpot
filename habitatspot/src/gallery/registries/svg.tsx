import dynamic from "next/dynamic";
import type { GalleryEntry } from "@/gallery/types";
import { LogoSystemDemo } from "@/components/visuals/svg/LogoSystemDemo";
import { AppIconPreview } from "@/components/visuals/svg/AppIconPreview";
import { MapPins } from "@/components/visuals/svg/MapPins";
import { DefaultAvatars } from "@/components/visuals/svg/DefaultAvatars";
import { NoPhotoCards } from "@/components/visuals/svg/NoPhotoCard";
import { Badges } from "@/components/visuals/svg/Badges";
import { DocumentsFolderDemo } from "@/components/visuals/svg/DocumentsFolder";

// Animated pieces (GSAP / Motion) are client-only and loaded on demand.
const HowItWorksSteps = dynamic(
  () => import("@/components/visuals/svg/HowItWorksSteps").then((m) => m.HowItWorksStepsDemo),
  { ssr: false },
);
const ChatBubbles = dynamic(
  () => import("@/components/visuals/svg/ChatBubbles").then((m) => m.ChatBubblesDemo),
  { ssr: false },
);

export const entries: GalleryEntry[] = [
  {
    id: "shared-logo-system",
    name: "Logo mark, wordmark and favicon",
    group: "svg",
    usedWhere: "Header, footer, loading screen, browser tab, app stores, share-image corner.",
    technique:
      "One hand-drawn pin shape (map pin with a doorway arch cut out) is the master. It is plain vector code, so it stays crisp at any size and takes its colour from the text colour around it: orange in Stay, green in Buy, blue in Jobs, or charcoal/white. The favicon is the same pin with a bigger arch and shorter tip so it still reads at 16 px.",
    size: "m",
    stage: "ground",
    Component: LogoSystemDemo,
    notes:
      "Switch modes: the first tile re-tints. Check the 16 px favicon still shows the arch. public/favicon.svg is written; the PNG icon, splash and manifest exports live in public/icons, public/splash and public/manifest.webmanifest (see the app-icon card).",
  },
  {
    id: "shared-app-icon-splash",
    name: "App icon preview (squircle)",
    group: "svg",
    usedWhere: "Home-screen icon, PWA install icon, app-store listing, splash first paint.",
    technique:
      "A rounded-square 'squircle' cut with a CSS mask, a soft top-to-bottom neutral gradient, a thin inner light on the top edge and the logo mark in the mode colour. Shown at three sizes so the founder can judge it small.",
    size: "m",
    stage: "surface",
    Component: AppIconPreview,
    notes:
      "No 3D here on purpose: this is the flat, always-correct fallback. The 3D rendered icon is a separate export task. The PNG exports now exist: public/icons (1024 store master, 512 and 192 PWA, 180 apple-touch-icon, 512 maskable) and public/splash (12 iOS launch images) are screenshots of this exact component, made by node scripts/export-icons.mjs; public/manifest.webmanifest points at them. See docs/icon-export.md.",
  },
  {
    id: "shared-map-pins",
    name: "Map pins, cluster, you-are-here",
    group: "svg",
    usedWhere: "Stay and Buy maps, Buy plot outline, Jobs location chips, mini-maps on listing pages.",
    technique:
      "Same pin silhouette as the logo, drawn on a 32 px grid. Listing pin in the mode colour with a white dot, featured pin in the second accent with a tiny star, cluster disc with a live count, and a 'you are here' dot whose ring pulses softly. Hovering or focusing any pin lifts it 2 px with a deeper shadow. Reduced-motion users see a still ring.",
    size: "m",
    stage: "surface",
    Component: MapPins,
    notes: "Pins are real buttons (keyboard reachable). For the live map they will be rasterised into a sprite from these exact shapes.",
  },
  {
    id: "shared-default-avatars",
    name: "Default avatars (no faces)",
    group: "svg",
    usedWhere: "Anyone without a photo: guests, owners, applicants, employers in chat, cards and reviews.",
    technique:
      "Eight faceless clay busts, each with its own hair or headwear: short crop, bun, curls, headscarf, cap, long hair, beard, turban. All one charcoal from the palette: hair and shoulders a little darker, the face a little lighter, so the head reads at 32 px; one hair-thin white line on the crown is the clay light. The round tile alternates between the two soft neutrals of the mode. The variant is chosen from the person's name or id, so the same person always gets the same avatar. No motion.",
    size: "m",
    stage: "surface",
    Component: DefaultAvatars,
    notes: "Judge it on the 32 px row: each one should still read as a person with a different head. Switch modes and dark: the tones flip with the tokens; the accent is never used.",
  },
  {
    id: "shared-no-photo-placeholders",
    name: "No-photo placeholders",
    group: "svg",
    usedWhere: "Listing, plot and job cards, and photo galleries, before photos are uploaded.",
    technique:
      "Three flat neutral tiles with a faint diagonal texture and the clay house / pin / briefcase icon at 96 px with a soft shadow, a dotted baseline and the words 'No photo yet' as real text (so it can be translated).",
    size: "l",
    stage: "surface",
    Component: NoPhotoCards,
    notes: "4:3 by default; a 1:1 version is one prop away.",
  },
  {
    id: "shared-how-it-works-steps",
    name: "How it works: 3 steps",
    group: "svg",
    usedWhere: "Landing page 'how it works' in all three modes, onboarding, help centre.",
    technique:
      "Three tiles with the clay icons and a numbered accent disc. The tiles rise in one after another and the connector lines draw themselves from left to right on load. Step text changes per mode (search → chat → visit / visit the plot / hire). Reduced-motion shows the finished row at once.",
    size: "l",
    stage: "ground",
    Component: HowItWorksSteps,
    notes: "Switch modes to see the words and icons swap; the line draw replays.",
  },
  {
    id: "buy-owner-vs-agent-badges",
    name: "Badge family (owner, agent, operator, hired, featured, premium)",
    group: "svg",
    usedWhere: "Listing cards, chat headers, the 'Direct owner, no agent' comparison, Jobs success strip.",
    technique:
      "Small matte pill badges with a tiny line-drawn glyph each: house-in-hand, clipboard, keys, check disc, star and a plain shield. The mode colour appears on at most one element per badge so the row never gets loud; text is 12 px and still readable. The three round discs are the larger version for the comparison section.",
    size: "l",
    stage: "surface",
    Component: Badges,
    notes: "'jobs-badge-hired' lives here too (the check-disc pill and the round disc). Agent is deliberately muted; owner is the one with colour.",
  },
  {
    id: "buy-documents-folder",
    name: "Documents folder (owner-declared)",
    group: "svg",
    usedWhere: "Buy trust section 'Documents the owner declares'; labels sit beside the tabs as real text.",
    technique:
      "A layered vector folder: back sheet, two peeking pages, front cover and three blank raised tabs, with soft light-from-above shading. A small second-accent dot marks 'owner-declared'. Hovering lifts the top tab 2 px.",
    size: "m",
    stage: "ground",
    Component: DocumentsFolderDemo,
    notes: "Tabs carry no words, so the same folder works in every language. Per-tab confirm animations can be wired later from the same data-tab hooks.",
  },
  {
    id: "stay-owner-chat-bubbles",
    name: "Owner / guest chat bubbles",
    group: "svg",
    usedWhere: "Stay landing 'Talk to the owner, not a broker' illustration; Stay chat empty state.",
    technique:
      "The clay chat-bubble icon placed twice at 60% scale: the larger owner bubble stays ivory, the smaller guest bubble is mirrored and tinted with the mode colour using a CSS mask. Three dots in each bubble animate as a typing indicator, taking turns. Reduced-motion shows the dots still.",
    size: "m",
    stage: "surface",
    Component: ChatBubbles,
    notes: "The tint is pure CSS, so it follows the mode without new image files.",
  },
];
