"use client";

// Jobs group: the employer and job-seeker visuals. Components live in src/components/visuals/jobs/
// and read colours ONLY from the hs tokens, so they follow <html data-mode> and .dark automatically.
import dynamic from "next/dynamic";
import type { GalleryEntry } from "@/gallery/types";

const StopwatchFill = dynamic(() => import("@/components/visuals/jobs/StopwatchFill"), { ssr: false });
const NeverPayCard = dynamic(() => import("@/components/visuals/jobs/NeverPayCard"), { ssr: false });
const EmployerPostIllustration = dynamic(() => import("@/components/visuals/jobs/EmployerPostIllustration"), { ssr: false });
const IconsDrift = dynamic(() => import("@/components/visuals/jobs/IconsDrift"), { ssr: false });
const GlassStreaksBackdrop = dynamic(() => import("@/components/visuals/jobs/GlassStreaksBackdrop"), { ssr: false });
const ApplyPhone = dynamic(() => import("@/components/visuals/jobs/ApplyPhone"), { ssr: false });

/** The same safety visual in its narrow layout, so both shapes are reviewable. */
function NeverPayCardStacked() {
  return <NeverPayCard layout="card" />;
}

/** The same employer illustration in its tall layout, for a narrow column. */
function EmployerPostPortrait() {
  return <EmployerPostIllustration layout="4x5" />;
}

export const entries: GalleryEntry[] = [
  {
    id: "jobs-post-stopwatch",
    name: "'Post a job in 60 seconds' stopwatch",
    group: "jobs",
    usedWhere: "The headline visual of the employer section on the Jobs page, next to the 'Post a job in 60 seconds' promise.",
    technique:
      "A stopwatch drawn in code (not a picture), so it always matches the current mode colours. The ring fills clockwise while the single hand sweeps one full turn over 2.4 seconds and the number counts down from 60 to 0 as real text, ending with a tiny 2% settle so the finish looks different from the start. On the page the whole sweep is tied to the scrollbar — scroll down and it fills, scroll back and it empties; in this gallery it plays once on its own and again on Replay. If the visitor has asked for reduced motion, it simply shows the finished state.",
    size: "l",
    stage: "ground",
    Component: StopwatchFill,
    notes:
      "Press Replay to watch the sweep again. Switch modes: the rim takes the mode colour, the fill takes the secondary colour. A screen reader hears one sentence, 'Stopwatch: posting a job takes about 60 seconds' — the counting digits are hidden from it, so nobody is read a bare '0 sec'.",
  },
  {
    id: "jobs-safety-nofee",
    name: "'Never pay to get a job' safety visual",
    group: "jobs",
    usedWhere:
      "The trust and safety block on the Jobs page. The same piece reads 'Never pay before visiting' on the Stay and Buy pages.",
    technique:
      "One shared clay shield is used in all three modes; the tick inside it is recoloured in code, so it follows the mode without a second image file. In Jobs a briefcase stands beside it, joined by a dotted path that draws itself once as the section scrolls into view — 'visit first' in one line. Stay and Buy show the shield on its own and change the words to 'Never pay before visiting'. Beside the picture sit two short lines of real text and a quiet link-style Report button. Two layouts ship from the same component: wide (words left, picture right) for a full section, and card (picture above, words below) for a narrow column. No glass, no coin, no glow.",
    size: "m",
    stage: "surface",
    Component: NeverPayCard,
    notes:
      "Switch modes to see the tick change colour, the wording swap between 'get a job' and 'before visiting', and the briefcase and dotted path appear in Jobs only. With reduced motion the dotted path is already drawn.",
  },
  {
    id: "jobs-safety-nofee-card",
    name: "'Never pay' safety visual — narrow card layout",
    group: "jobs",
    usedWhere:
      "The same promise where the space is narrow: a sidebar, the chat panel, the post-a-job wizard, or any phone-width column.",
    technique:
      "The identical component with one prop changed: the picture sits on top and the words underneath, centred, in a column that never grows past a phone's width. Shield, code-tinted tick, the Jobs briefcase and dotted path, and the per-mode wording are all exactly as in the wide version — nothing is drawn twice.",
    size: "s",
    stage: "surface",
    Component: NeverPayCardStacked,
    notes: "Judge the two layouts together: they must read as one piece, not two designs. Switch modes here as well.",
  },
  {
    id: "jobs-employer-post-illustration",
    name: "Employer 'post a job' illustration",
    group: "jobs",
    usedWhere: "Beside the employer copy on the Jobs page ('Post once, hire direct'), and on the post-a-job empty state.",
    technique:
      "Three rounded job cards drawn in code rise one after another, about a tenth of a second apart, into a neat stepped stack; the top card carries one accent band and two blank raised bars, and no card carries fake words, so the picture works in every language. A plus sign lifts in, the clay briefcase lands on top with a soft spring, and a small Live pill with a slow-breathing dot confirms the post is up. The sequence plays once when the section scrolls into view. It ships in two shapes from one component: 16:9 with the briefcase beside the stack, and 4:5 with the briefcase below it. Reduced motion shows the stack already built and the dot still.",
    size: "m",
    stage: "ground",
    Component: EmployerPostIllustration,
    notes: "Press Replay to see the cards rise again. There is deliberately no glass panel behind it.",
  },
  {
    id: "jobs-employer-post-illustration-4x5",
    name: "Employer 'post a job' illustration — 4:5 layout",
    group: "jobs",
    usedWhere: "The same illustration in a tall slot: the post-a-job wizard on a phone, a dashboard column, or a two-column section.",
    technique:
      "One prop changes the arrangement: the briefcase moves from beside the stack to below it and the whole piece narrows. The drawing, the colours and the rising sequence are identical to the 16:9 version.",
    size: "s",
    stage: "ground",
    Component: EmployerPostPortrait,
    notes: "Check that the stack still reads at this width and that the Live pill does not crowd the top card.",
  },
  {
    id: "jobs-hero-icons-drift",
    name: "Floating job icons around the headline",
    group: "jobs",
    usedWhere: "The Jobs hero: six clay icons float around the big headline, behind and beside the text.",
    technique:
      "Six icons sit at different depths. Two things move them, and neither runs on its own: the mouse, which they lean toward by 6 px at the back and 12 px at the front, and the page scroll, which slides them up or down by about 4% of the screen height and turns them by up to five degrees. The scroll movement is scrubbed, so it follows the scrollbar exactly rather than playing a little animation of its own. One icon sits behind the headline. Shadows are drawn in code and deepen with the depth, so the icons stay crisp. With reduced motion nothing is wired up at all and they rest in their middle position.",
    size: "l",
    stage: "ground",
    Component: IconsDrift,
    notes:
      "The six icons on screen (briefcase, chat, star, shield, bell, key) are stand-ins borrowed from the shared set. The Jobs icons they hold the place for — headset, delivery box, laptop, wrench, chef hat and shop bag — have not been made yet; each one drops into the same slot at the same size when it is. The dashed box marks where the headline text goes. Move the mouse across the scene for the depth effect and scroll inside the box to preview the scroll movement; on the real page it follows the page scroll.",
  },
  {
    id: "jobs-hero-glass-streaks-bg",
    name: "Jobs hero: daylight through frosted glass",
    group: "jobs",
    usedWhere: "Behind the big headline on the Jobs page. Also the calm, still version shown to visitors who prefer reduced motion.",
    technique:
      "Three wide bands of light lie behind a sheet of frost, and they stay where they are. Each band only breathes brighter and softer on an eight-second cycle, a third of a cycle apart from its neighbours, and the set as a whole slides two pixels and back — enough to feel alive, never enough to read as animation. The colours are read live from the tokens (the mode accent, the second accent and a pale daylight tone over the mode's ground), so the light follows the mode and dims in dark theme. The frost is a soft wash of the ground colour, not a live blur, which is why it costs almost nothing on a phone; the picture is drawn at no more than 30 frames a second and stops completely when it scrolls out of view or when reduced motion is on. No floating discs, no shimmer, no grain. On top sits the real hero: a small quiet label, the headline in the display face, a two-line subline, the accent 'Find work near me' pill and a plain 'Post a job' link, left-aligned on desktop and centred on phones, with the media slot on the right.",
    size: "xl",
    stage: "ground",
    Component: GlassStreaksBackdrop,
    notes:
      "Watch for twenty seconds: the light swells and fades and nothing travels across the frame. The dashed box on the right is where the Jobs hero loop will sit. Switch modes to see the light take that mode's colours, and try dark theme, where the whole picture is quieter. On a device with no 3D support the same three bands are painted as a plain still gradient. The headline, subline and buttons are the real hero layout, so judge the type and spacing here too.",
  },
  {
    id: "jobs-apply-phone",
    name: "'Apply in 3 taps' floating phone",
    group: "jobs",
    usedWhere: "The job-seeker section of the Jobs page, next to the 'Apply in 3 taps' promise.",
    technique:
      "A matte phone drawn in code — a plain rounded slab, no notch, no side buttons, no brand look. On the real page the phone sits beside the three written steps and plays the story through once, on a clock, when it first comes into view; nothing is pinned and nothing follows the scroll bar. Inside it our real apply screens play as live HTML: a job card (Barista, morning shift, pay, distance, employer badge); tap Apply and a short profile-confirm sheet slides up; tap Send and the chat opens with an 'Application sent' bubble and the site's own masked-contact chip at its small size; tap Open chat and the employer's first reply appears. Each tap shows a soft ripple, the phone leans up to 6 degrees toward the mouse and tips a few degrees more with every step, and it floats very slightly between taps.",
    size: "l",
    stage: "ground",
    Component: ApplyPhone,
    notes:
      "In the gallery it loops by itself; click the three dots (Apply, Send, Open chat) to step through by hand, which stops the loop. With reduced motion the phone sits still on the confirm step and the three dots still work, so the whole story is reachable without any movement and without any scrolling. The number on the chip is deliberately hidden: that is the contact-masking promise in miniature.",
  },
];
