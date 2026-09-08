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
// The 3D face of the app icon: WebGL, so client-only and loaded on demand.
const AppIcon3DPreview = dynamic(
  () => import("@/components/visuals/svg/AppIcon3D").then((m) => m.AppIcon3DPreview),
  { ssr: false },
);

export const entries: GalleryEntry[] = [
  {
    id: "shared-logo-system",
    name: "Logo mark, wordmark and favicon",
    group: "svg",
    usedWhere: "Header, footer, loading screen, browser tab, app stores, share-image corner.",
    technique:
      "One hand-drawn pin shape (map pin with a doorway arch cut out) is the master. It is plain vector code, so it stays crisp at any size and takes its colour from the text colour around it: orange in Stay, green in Buy, blue in Jobs, or charcoal #2B2B2B where it is printed on its own, white on a dark or cobalt ground. The favicon is the same pin with a bigger arch and a tip a fifth shorter, so it still reads at 16 px, and it switches to white by itself in a dark browser tab. When the mode changes the mark re-tints in 200 ms, faster than the page around it, and not at all under reduced motion.",
    size: "m",
    stage: "ground",
    Component: LogoSystemDemo,
    notes:
      "Switch modes: the first tile re-tints. Check the 16 px favicon still shows the arch. public/logo.svg and public/favicon.svg are written from this exact drawing, and favicon.ico is packed from the 16, 32 and 48 px PNGs by node scripts/export-icons.mjs — the same run that writes public/icons, public/splash and the map-pin sprites.",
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
      "This is the flat, always-correct fallback and it is still the source of every exported file: public/icons (1024 store master, 512 and 192 PWA, 180 apple-touch-icon, 512 maskable) and public/splash (12 iOS launch images, all on the one warm neutral ground) are screenshots of this exact component, made by node scripts/export-icons.mjs; public/manifest.webmanifest points at them. See docs/icon-export.md. The 3D face is the next card.",
  },
  {
    id: "shared-app-icon-3d",
    name: "App icon, 3D face (cream pin)",
    group: "svg",
    usedWhere:
      "The store listing and any place the icon is shown large. On a device the installed icon is still the flat export; this is the object the artwork is judged against.",
    technique:
      "The same pin, this time as a real object: the logo outline pushed out into a solid with a small bevelled edge, in matte cream, lit by the same three lights as Spot and viewed dead-on so it never looks like a photograph of a scene. The doorway arch is a real hole through the body with a cream plate behind it, and that plate carries a warm peach glow — the only colour on the icon, and the same in all three modes, because an app icon must not change when the site does. It sits in the same squircle, on the same gradient ground, with the same shadow as the flat icon, and it is drawn once and then left alone: nothing spins, nothing floats.",
    size: "m",
    stage: "surface",
    Component: AppIcon3DPreview,
    notes:
      "Judge the 48 px one first: if the arch closes up at that size, the 3D face is wrong. On a device with no 3D support it falls back to the flat icon automatically, at the same size. It is also on /icon-export beside the flat face for a side-by-side look; the exported PNGs are still made from the flat one.",
  },
  {
    id: "shared-map-pins",
    name: "Map pins, cluster, you-are-here",
    group: "svg",
    usedWhere: "Stay and Buy maps, Buy plot outline, Jobs location chips, mini-maps on listing pages.",
    technique:
      "Same pin silhouette as the logo, drawn on a 32 px grid, with the doorway arch inlaid in the opposite tone instead of a white dot — so a pin is unmistakably ours even at map size. Three tones: the mode colour, charcoal, and white with a charcoal arch, for whatever the imagery underneath needs. A Spotlight pin is the charcoal pin with a small star; a cluster is an accent disc with a live count (99+ above ninety-nine); 'you are here' is a cobalt dot with a softly pulsing ring, cobalt in every mode so it is never confused with a listing. Hover or keyboard focus lifts a pin 2 px with a deeper shadow, and the selected pin grows to 1.2 on a spring. Reduced-motion users see a still ring.",
    size: "m",
    stage: "surface",
    Component: MapPins,
    notes:
      "Pins are real buttons (keyboard reachable, and they announce whether they are selected). For the live map these exact shapes are rasterised into sprites at 128 and 256 px by node scripts/export-icons.mjs, nine of them: a pin per mode, charcoal and white pins, a cluster per mode and the you-are-here dot.",
  },
  {
    id: "shared-default-avatars",
    name: "Default avatars (no faces)",
    group: "svg",
    usedWhere: "Anyone without a photo: guests, owners, applicants, employers in chat, cards and reviews.",
    technique:
      "Eight faceless clay busts, each with its own hair or headwear: short crop, bun, curls, headscarf, cap, long hair, beard, turban. They are drawn in eight fixed tints — cream, ivory, stone, sage, olive, terracotta, cool grey and charcoal — which are locked once and never follow the mode, the accent or dark theme; seven sit on a charcoal tile and the charcoal one flips to a cream tile, so every pairing clears the contrast rule. One hair-thin white line on the crown and a soft shadow along the lower edge are the clay light. Both the silhouette and the tint come from the person's name or id, worked out separately, so the same person always gets the same avatar and two neighbours in a list rarely match. No motion at all.",
    size: "m",
    stage: "surface",
    Component: DefaultAvatars,
    notes:
      "Judge it on the 32 px row: each one should still read as a person with a different head. Switch modes and dark theme and nothing should move — that is the point; these tiles are the one thing on the site that never re-tints.",
  },
  {
    id: "shared-no-photo-placeholders",
    name: "No-photo placeholders",
    group: "svg",
    usedWhere: "Listing, plot and job cards, and photo galleries, before photos are uploaded.",
    technique:
      "A flat neutral tile with a faint diagonal texture and the clay house / pin / briefcase icon at 28% of the tile height with a soft shadow, over a dotted baseline, with the words 'No photo yet' as real text (so it can be translated). The neutral belongs to the kind of listing, not to the page, so a Stay card, a Buy card and a Jobs card sitting in one row still look like themselves. Three shapes ship: 4:3, 1:1 and 4:5. Once a real photo arrives it fades in over the same tile in 200 ms, so the card never jumps.",
    size: "l",
    stage: "surface",
    Component: NoPhotoCards,
    notes:
      "The three tiles here are the three shapes at the same width. The skeleton loading card uses this same placeholder behind its photo block, which is why the two always match.",
  },
  {
    id: "shared-how-it-works-steps",
    name: "How it works: 3 steps",
    group: "svg",
    usedWhere: "Landing page 'how it works' in all three modes, onboarding, help centre.",
    technique:
      "A proper numbered list — three tiles, each with a small accent disc carrying its number, so a screen reader reads it as steps one, two, three. Each tile is a little scene drawn in code rather than a flat icon: a doorstep with an arch and a clay key for Stay, a dashed plot with a survey stake for Buy, a tick tile for Jobs, with the clay house, pin or briefcase set into the first two. When the section reaches the lower part of the screen the tiles rise in one after another and the connector lines draw themselves from left to right; the Jobs tick pops last. Step wording changes per mode (search → chat → visit / visit the plot / hire). Reduced motion shows the finished row at once.",
    size: "l",
    stage: "ground",
    Component: HowItWorksSteps,
    notes: "Switch modes to see the words, the icons and the little scenes swap; the entrance replays each time so you can watch it again.",
  },
  {
    id: "buy-owner-vs-agent-badges",
    name: "Badge family (owner, agent, operator, hired, featured, premium)",
    group: "svg",
    usedWhere: "Listing cards, chat headers, the 'Direct owner, no agent' comparison, Jobs success strip.",
    technique:
      "Six small matte pill badges with a tiny line-drawn glyph each: house-in-hand, clipboard, keys, a plump tick, a star and a plain shield. The mode colour appears on at most one element per badge so the row never gets loud; text is 12 px and still readable. Four of them also exist as round discs for the comparison section and the Jobs success strip: the disc is one matte body, its rim simply the face colour a shade deeper, with the clay light and a soft contact shadow — no sticker ring, no gloss. Hovering a disc lifts it 2 px and gives it one small wobble; the row fades and scales in the first time it is scrolled to. The owner disc breathes very slightly, by deepening its shadow, never by glowing.",
    size: "l",
    stage: "surface",
    Component: Badges,
    notes:
      "'jobs-badge-hired' lives here too: the tick-disc pill and the round 'Hired here' disc, shown at 48, 72 and 120 px, which is the range the Jobs pages use. Owner, agent and operator discs are shown at 64, 128 and 256 px. Agent is deliberately muted; owner is the one with colour. The Blueprint card draws this family in Buy, so switch the gallery to Buy to judge it against the card, then check Stay and Jobs.",
  },
  {
    id: "buy-documents-folder",
    name: "Documents folder (owner-declared)",
    group: "svg",
    usedWhere: "Buy trust section 'Documents the owner declares'; labels sit beside the tabs as real text.",
    technique:
      "A layered vector folder: back sheet, two peeking pages, front cover and three blank raised tabs, with soft light-from-above shading, turned 10 degrees in real perspective so it sits as an object rather than a sticker. Its colours are locked to the Buy palette — deep green, terracotta and stone tabs on a cream body — and do not follow the mode, because this is a Buy-only piece. A small teal medallion with an eight-point star on the cover is the deed seal. Declaring a document slides that tab up 6 px and brightens it a touch; when all three are declared the seal gives one gentle pulse.",
    size: "m",
    stage: "ground",
    Component: DocumentsFolderDemo,
    notes:
      "Use the three buttons underneath (Title deed, Encumbrance certificate, Tax receipts) — the tabs themselves carry no words, so the same folder works in every language, and the folder is a picture, not a control. Switch modes: the folder deliberately does not change. With reduced motion the tabs jump to their position and the seal does not pulse.",
  },
  {
    id: "stay-owner-chat-bubbles",
    name: "Owner / guest chat bubbles",
    group: "svg",
    usedWhere: "Stay landing 'Talk to the owner, not a broker' illustration; Stay chat empty state.",
    technique:
      "The clay chat-bubble icon placed twice from one file: the larger owner bubble stays ivory, the smaller guest bubble is mirrored and tinted with the mode's second accent — the peach in Stay, where this piece lives — using a CSS mask, so there is no second image to make. Each bubble floats 6 px up and down on a 3.5-second loop, half a cycle apart, so they never bob together. Three dots in each bubble animate as a typing indicator, taking turns, owner first. Reduced motion holds both bubbles still and shows the dots at full strength.",
    size: "m",
    stage: "surface",
    Component: ChatBubbles,
    notes: "The tint is pure CSS, so it follows the mode without new image files: switch to Buy or Jobs and the guest bubble turns teal or violet.",
  },
];
