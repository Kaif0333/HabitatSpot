"use client";

// Brand group: the shared controls (toggle, icons, contact chip, skeleton, pricing hero object).
// Components live in src/components/visuals/brand/. They read colours ONLY from the hs tokens,
// so they follow <html data-mode> and .dark automatically.
import dynamic from "next/dynamic";
import type { GalleryEntry } from "@/gallery/types";
import { ToggleIcons } from "@/components/visuals/brand/ToggleIcons";
import { SkeletonCardDemo } from "@/components/visuals/brand/SkeletonCard";

const LiquidGlassToggleDemo = dynamic(() => import("@/components/visuals/brand/LiquidGlassToggle"), { ssr: false });
const MaskedContactChipDemo = dynamic(() => import("@/components/visuals/brand/MaskedContactChip"), { ssr: false });
const PricingHeroCardDemo = dynamic(() => import("@/components/visuals/brand/PricingHeroCard"), { ssr: false });
const OgComposerDemo = dynamic(() => import("@/components/visuals/brand/OgComposer"), { ssr: false });
const PosterManifestDemo = dynamic(() => import("@/components/visuals/brand/PosterManifestDemo"), { ssr: false });

export const entries: GalleryEntry[] = [
  {
    id: "shared-glass-toggle",
    name: "Liquid-glass mode toggle",
    group: "brand",
    usedWhere:
      "The floating Stay / Buy / Jobs switcher on every page: top bar on desktop, bottom bar on mobile. Tapping it changes the whole site's colour temperature.",
    technique:
      "A frosted pill (blur and saturate on whatever is behind it) with a white thumb that slides between the three segments on a spring, squashes slightly when pressed, and shows a soft light sweep on hover. Chrome and Edge also get a subtle refraction ripple behind the pill; Safari and Firefox fall back to plain blur. Works with arrow keys and screen readers.",
    size: "l",
    stage: "contrast",
    Component: LiquidGlassToggleDemo,
    notes:
      "Try it: click a segment and the whole gallery re-tints. Use the Hero / Docked switch in the corner to see the large and compact sizes morph into each other. Glass is only allowed here and on the contact chip.",
  },
  {
    id: "shared-toggle-icons",
    name: "Toggle icons (selected / unselected)",
    group: "brand",
    usedWhere:
      "Inside the three segments of the mode toggle, the mobile bottom-bar tabs, and the mode-choice cards on the home page.",
    technique:
      "The three clay icons (house = Stay, pin = Buy, briefcase = Jobs) used as-is. Selected: a soft accent disc appears behind it and it grows 8%. Unselected: 70% opacity and slightly less colour. Only scale, opacity and colour change, so nothing else on the page moves.",
    size: "s",
    stage: "ground",
    Component: ToggleIcons,
    notes: "Click an icon to preview its selected state. The same component is reused inside the toggle above, so both always match.",
  },
  {
    id: "shared-masked-contact-chip",
    name: "Masked contact chip",
    group: "brand",
    usedWhere:
      "Listing, plot and job detail pages where the owner's or employer's number stays hidden until the visitor unlocks it. Same chip in all three modes; only the accent changes.",
    technique:
      "A frosted pill showing '+91 98' followed by five blank blurred dots (never real digits, so nothing can leak) and a lock. First tap turns it into an 'Unlock contact - Premium' prompt in the mode accent. Second tap reveals the number with a blur-to-sharp settle and the chip becomes a solid white pill.",
    size: "s",
    stage: "ground",
    Component: MaskedContactChipDemo,
    notes: "It cycles by itself until you click it; then it follows your clicks. The revealed number here is fake demo data.",
  },
  {
    id: "shared-skeleton-shimmer",
    name: "Skeleton and shimmer loading card",
    group: "brand",
    usedWhere:
      "Shown in place of listing, plot and job cards while data loads, and behind photos before they decode, so the layout never jumps.",
    technique:
      "Plain blocks with the same rounded corners as a real card (24 outside, 16 for the photo, 6 for the text bars) in the mode's second neutral on a white card, with a soft highlight sweeping across every 1.6 seconds. Under reduced motion it is a still block.",
    size: "m",
    stage: "ground",
    Component: SkeletonCardDemo,
    notes: "Left card shimmers, right card is the static version that reduced-motion users see. Colours come from the tokens so it matches the card it replaces in every mode and in dark theme.",
  },
  {
    id: "shared-pricing-hero-object",
    name: "Pricing / Spotlight hero object",
    group: "brand",
    usedWhere: "Hero of the Pricing and Spotlight boosts page, above the plan cards; reused as the Spotlight upsell tile in all modes.",
    technique:
      "A matte cream card (not glass; a card is content) with three blank raised bars and one accent pip, rendered in 3D so it leans slightly. The clay star sits above it with its own soft shadow to the lower right. The whole object drifts up and down on a 4-second loop and leans up to 6 degrees toward the mouse. No tilt on touch screens or under reduced motion.",
    size: "m",
    stage: "ground",
    Component: PricingHeroCardDemo,
    notes: "Move the mouse over it to see the lean. The accent pip and star follow the mode; the cream face stays the same in dark theme on purpose so the object reads as a physical card.",
  },
  {
    id: "shared-og-email-set",
    name: "Social share image and email header",
    group: "brand",
    usedWhere:
      "The picture that appears when a HabitatSpot link is pasted into WhatsApp, iMessage, X, LinkedIn or Slack (1200 x 630) for the home page and the Stay, Buy and Jobs pages; and the 600 x 200 banner at the top of every email we send (booking, enquiry, application, chat alert), tinted to the mode the email is about.",
    technique:
      "Built as a normal web page, not a designed picture: the mode's hero still fills the left 55% and dissolves through a soft mask into a flat field of the mode's neutral; Spot stands on that seam at 38% of the height; the mark, wordmark, headline and web address are real text in our own type, kept inside the middle 80% so cropped previews never cut them. Buy and Jobs show a token-coloured placeholder with a 'video still slot' label until their hero stills are shot. At export time the same component is rendered to a PNG by next/og (ImageResponse) with Spot swapped for a pre-rendered sprite, so a headline or translation change never needs new artwork.",
    size: "xl",
    stage: "surface",
    Component: OgComposerDemo,
    notes:
      "Use the switcher: Root / Stay / Buy / Jobs changes the gallery mode (the composer reads the live colours), Social / Email swaps the size. Root is cream with Spot's peach window. Try dark theme: the field, ink and photo all re-balance from the same tokens. The shown size is a percentage of the real export size, noted under the card.",
  },
  {
    id: "shared-poster-and-manifest-rule",
    name: "Hero loop: poster, sizes and manifest",
    group: "brand",
    usedWhere:
      "Every video loop on the site: the Stay curtain hero now, the Buy and Jobs heroes when they are shot, and any looping clip on a page. One command prepares each clip the same way, so no oversized or watermarked video can reach a visitor.",
    technique:
      "A small script (scripts/video_prep.py) takes a raw clip, trims off a watermark edge if asked, makes the loop point invisible (the last half second melts into the first, or the clip plays forward then backward), then writes four silent videos - desktop and phone size, each in a modern small format (AV1) and a universal one (H.264) - plus the first frame as a poster picture at both sizes and a manifest listing every file with its exact byte size. Any file over 1.5 MB fails the run. On the page, LoopVideo shows the poster instantly, picks the right file for the device, plays only while on screen, keeps the poster if the browser refuses to autoplay, and never plays for people who asked for reduced motion.",
    size: "xl",
    stage: "surface",
    Component: PosterManifestDemo,
    notes:
      "Both loops here are the real files from public/media/stay. Watch the loop point on the wide one: no jump. The numbers under the videos are read from the manifest files, not typed in; the bars show each file against the 1.5 MB budget. The wide clip had a corner watermark, removed with a 4% crop. Turn on reduced motion in your system settings and reload: you get the still poster only.",
  },
];
