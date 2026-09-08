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
const StoryVideoDemo = dynamic(() => import("@/components/visuals/brand/StoryVideoDemo"), { ssr: false });

export const entries: GalleryEntry[] = [
  {
    id: "shared-glass-toggle",
    name: "Liquid-glass mode toggle",
    group: "brand",
    usedWhere:
      "The floating Stay / Buy / Jobs switcher on every page: top bar on desktop, bottom bar on mobile. Tapping it changes the whole site's colour temperature.",
    technique:
      "A frosted pill — an 18 px blur with a little added saturation on whatever is behind it — held together by a one-pixel ring of light traced around its rim, which is what makes it read as a piece of glass rather than a grey box. The thumb behind the selected mode is a wash of that mode's second accent, not white, and it slides between the segments on a spring and squashes slightly when pressed. The large version is 58% of its container and 56 px tall; the docked version drops to 44 px and loses the soft disc behind each icon. Arrow keys, Home and End move between the three, and a screen reader announces which one is chosen.",
    size: "l",
    stage: "contrast",
    Component: LiquidGlassToggleDemo,
    notes:
      "Try it: click a segment and the whole gallery re-tints. Use the Hero / Docked switch in the corner to see the large and compact sizes morph into each other. Glass is only allowed here and on the contact chip. With reduced motion the thumb moves instantly and the squash is dropped.",
  },
  {
    id: "shared-toggle-icons",
    name: "Toggle icons (selected / unselected)",
    group: "brand",
    usedWhere: "Inside the three segments of the mode toggle, the mobile bottom-bar tabs, and the mode-choice cards on the home page.",
    technique:
      "The three clay icons (house = Stay, pin = Buy, briefcase = Jobs) used as-is at 24 px. Selected: a soft accent disc appears behind it, the icon grows 8% and its own colour is pushed toward the mode colour by a tinted layer cut to the icon's shape — the tint is done in code, so there is only ever one picture per icon. Unselected: 55% opacity and 60% of the colour drained out, which is what makes the chosen one obvious without shouting. Only scale, opacity and colour change, so nothing else on the page moves.",
    size: "s",
    stage: "ground",
    Component: ToggleIcons,
    notes:
      "Click an icon to preview its selected state. The same component is reused inside the toggle above, so both always match. With reduced motion only the opacity changes — no growing, no draining.",
  },
  {
    id: "shared-masked-contact-chip",
    name: "Masked contact chip",
    group: "brand",
    usedWhere:
      "Listing, plot and job detail pages where the owner's or employer's number stays hidden until the visitor unlocks it. Same chip in all three modes; only the accent changes.",
    technique:
      "A frosted pill showing '+91' followed by five solid raised bars — blank blocks, never blurred digits, so there is nothing to sharpen up or read off the screen — and a lock. First tap turns it into an 'Unhide contact · Premium' prompt in the mode accent. Second tap reveals the number with a blur-to-sharp settle and the chip becomes a solid white pill with a tick. It comes in two sizes: the full 44 px chip for a detail page and a 28 px one for inside a chat bubble, which is the one the apply-phone card uses.",
    size: "s",
    stage: "ground",
    Component: MaskedContactChipDemo,
    notes: "Three chips, each starting on a different state; click any of them to step it through hidden, unhide, revealed. The revealed number here is fake demo data.",
  },
  {
    id: "shared-skeleton-shimmer",
    name: "Skeleton and shimmer loading card",
    group: "brand",
    usedWhere: "Shown in place of listing, plot and job cards while data loads, and behind photos before they decode, so the layout never jumps.",
    technique:
      "Plain blocks with the same rounded corners as a real card (24 px outside, 16 px for the photo, 6 px for the text bars, a pill for the chip) in that mode's own skeleton colours, with a soft highlight sweeping across every 1.6 seconds. Every block travels at the same speed over the same distance, so the sweep reads as one light crossing the card rather than four separate shimmers. The photo block is the real no-photo placeholder, so the card that is loading and the card that has no picture are the same object.",
    size: "m",
    stage: "ground",
    Component: SkeletonCardDemo,
    notes:
      "Left card shimmers, right card is the static version that reduced-motion users see — and it stops for them twice over, in the code and again in CSS, so it can never slip through. Colours come from the tokens so it matches the card it replaces in every mode and in dark theme.",
  },
  {
    id: "shared-pricing-hero-object",
    name: "Pricing / Spotlight hero object",
    group: "brand",
    usedWhere: "Hero of the Pricing and Spotlight boosts page, above the plan cards; reused as the Spotlight upsell tile in all modes.",
    technique:
      "A matte cream card (not glass; a card is content) with three blank raised bars and one accent pip, rendered in 3D. It rests already turned 12 degrees, so it reads as an object even in a screenshot, and leans up to 8 degrees further toward the mouse — chased smoothly frame by frame rather than sprung, so it never wobbles. The whole object drifts up and down on a slow 8-second loop. The clay star sits above it with its own soft shadow, tilting and drifting a little more than the card so it feels closer, and it takes the mode's second colour from a tinted layer cut to the star's shape — again, one picture, tinted in code. No tilt on touch screens; under reduced motion it holds completely still at its resting angle.",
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
      "Built as a normal web page, not a designed picture: that mode's own approved hero still fills the left 64% and dissolves through a soft mask into a flat field of the mode's neutral; Spot stands on that seam at 38% of the height, facing forward and holding still. The mark, wordmark, headline and web address are real text in our own type, kept inside the middle 80% so cropped previews never cut them. At export time a browser screenshots this exact component at the exact pixel size and squeezes each file down to its budget — 300 KB for a share image, 80 KB for an email banner — so a headline or translation change never needs new artwork.",
    size: "xl",
    stage: "surface",
    Component: OgComposerDemo,
    notes:
      "Use the switcher: Root / Stay / Buy / Jobs changes the gallery mode (the composer reads the live colours), Social / Email swaps the size. Root is cream with Spot's peach window. Try dark theme: the field, ink and photo all re-balance from the same tokens. The shown size is a percentage of the real export size, noted under the card. Twelve files come out of node scripts/export-og.mjs (a share image in two formats plus an email banner, for each of the four variants) from the /og-export page, and all three modes now draw their own approved hero still rather than a placeholder.",
  },
  {
    id: "shared-poster-and-manifest-rule",
    name: "Hero loop: poster, sizes and manifest",
    group: "brand",
    usedWhere:
      "Every video loop on the site: the three mode heroes, the chooser panels and any looping clip on a page. One command prepares each clip the same way, so no oversized or watermarked video can reach a visitor.",
    technique:
      "A small script (scripts/video_prep.py) takes a raw clip, trims off a watermark edge if asked, makes the loop point invisible (the last half second melts into the first, or the clip plays forward then backward), then writes four silent videos — desktop and phone size, each in a modern small format and a universal one — plus the first frame as a poster picture at both sizes and a manifest listing every file with its exact byte size. Any file over 1.5 MB fails the run. A wide clip and its tall partner can be paired in the same run, and then one LoopVideo on the page serves the 16:9 files to desktops and the 9:16 files to phones, poster included, from the very first paint. On the page LoopVideo shows the poster instantly, picks the right file for the device, plays only while on screen, keeps the poster if the browser refuses to autoplay, and downloads no video at all for people who asked for reduced motion.",
    size: "xl",
    stage: "surface",
    Component: PosterManifestDemo,
    notes:
      "Both loops here are the real files from public/media/stay: a 7.5-second wide clip whose loop point is cross-faded, and a 15.9-second tall one that plays forward then backward. Watch the loop point on the wide one: no jump. The numbers under the videos are read from the manifest files, not typed in; the bars show each file against the 1.5 MB budget. The wide clip had a corner watermark, removed with a 4% crop. node scripts/check-media.mjs re-checks every folder — all four videos, both posters, the byte counts and the 16:9 / 9:16 pairing — and fails if anything is missing or over budget. Turn on reduced motion in your system settings and reload: you get the still poster only.",
  },
  {
    id: "story-video",
    name: "Story video player",
    group: "brand",
    usedWhere:
      "The hero at the top of each of the three mode pages, where the picture tells a ten-second story instead of looping: on Stay an empty room at dawn furnishes itself and warms into golden-hour light; on Buy the camera falls from 400 m onto a single plot; on Jobs it rolls along a street and settles on a desk.",
    technique:
      "The same prepared files as any loop, played a different way. The first frame is on screen instantly as a still picture, so the page opens on the dawn room, the high aerial or the street before any code runs. Only the clip's basic details are fetched until the hero is 35% on screen; then the file is loaded properly and the story plays once, silently, with no loop. When it finishes the video is simply left where it stopped, so the furnished room stays on screen rather than snapping back to the empty one. While it runs it reports where the playhead is, once per screen refresh, so other pieces can draw in step with it — the Buy plot outline is traced as the camera comes down. Scrolling away pauses a story mid-way; coming back resumes it, and a finished story is left alone (a page can ask for it to start over instead). A page can also offer its own Replay button. If the browser refuses to autoplay, or the files are missing, the still stays and the page is told the story is over, so nothing waits for something that will never happen.",
    size: "xl",
    stage: "surface",
    Component: StoryVideoDemo,
    notes:
      "Watch the percentage under the video: it counts up while the story runs and reads 'story ended' when it stops on the last frame — that is the number the Buy plot outline follows. Press Replay to run it again from the start. The Stay hero-story files are prepared later, so today the picture stays and it jumps straight to 'story ended'; that is the intended fallback, not a bug. Under reduced motion there is no video at all: the hero is the MID still — the furnished golden-hour room, the end of the story rather than the beginning — and the page is told immediately that the story is finished.",
  },
];
