"use client";

// Jobs group: the employer and job-seeker visuals. Components live in src/components/visuals/jobs/
// and read colours ONLY from the hs tokens, so they follow <html data-mode> and .dark automatically.
import dynamic from "next/dynamic";
import type { GalleryEntry } from "@/gallery/types";

const StopwatchFill = dynamic(() => import("@/components/visuals/jobs/StopwatchFill"), { ssr: false });
const NeverPayCard = dynamic(() => import("@/components/visuals/jobs/NeverPayCard"), { ssr: false });
const EmployerPostIllustration = dynamic(() => import("@/components/visuals/jobs/EmployerPostIllustration"), { ssr: false });
const IconsDrift = dynamic(() => import("@/components/visuals/jobs/IconsDrift"), { ssr: false });

export const entries: GalleryEntry[] = [
  {
    id: "jobs-post-stopwatch",
    name: "'Post a job in 60 seconds' stopwatch",
    group: "jobs",
    usedWhere: "The headline visual of the employer section on the Jobs page, next to the 'Post a job in 60 seconds' promise.",
    technique:
      "A stopwatch drawn in code (not a picture), so it always matches the current mode colours. When it appears, the ring fills clockwise and the single hand sweeps one full turn over 2.4 seconds while the number counts down from 60 to 0 as real text. It finishes with a tiny 2% settle so the end looks different from the start. If the visitor has asked for reduced motion, it simply shows the finished state.",
    size: "l",
    stage: "ground",
    Component: StopwatchFill,
    notes: "Press Replay to watch the sweep again. Switch modes: the rim takes the mode colour, the fill takes the secondary colour.",
  },
  {
    id: "jobs-safety-nofee",
    name: "'Never pay to get a job' safety visual",
    group: "jobs",
    usedWhere:
      "The trust and safety block on the Jobs page. The same piece reads 'Never pay before visiting' on the Stay and Buy pages.",
    technique:
      "One shared shield picture is used in all three modes; the tick inside it is recoloured in code so it follows the mode colour without generating a new image. Beside it sit two short lines of real text and a quiet link-style Report button. No glass, no coin, no glow.",
    size: "m",
    stage: "surface",
    Component: NeverPayCard,
    notes: "Switch modes to see the tick change colour and the wording swap between 'get a job' and 'before visiting'.",
  },
  {
    id: "jobs-employer-post-illustration",
    name: "Employer 'post a job' illustration",
    group: "jobs",
    usedWhere: "Beside the employer copy on the Jobs page ('Post once, hire direct'), and on the post-a-job empty state.",
    technique:
      "Three rounded job cards drawn in code rise one after another into a neat stepped stack; the top card carries one accent band and two blank bars (no fake text). The briefcase icon lands on top with a soft spring and a small Live pill with a slow-breathing dot confirms the post is up. Reduced motion shows the stack already built.",
    size: "m",
    stage: "ground",
    Component: EmployerPostIllustration,
    notes: "Press Replay to see the cards rise again. There is deliberately no glass panel behind it.",
  },
  {
    id: "jobs-hero-icons-drift",
    name: "Floating job icons around the headline",
    group: "jobs",
    usedWhere: "The Jobs hero: six clay icons float around the big headline, behind and beside the text.",
    technique:
      "Six icons (briefcase, key, star, shield, bell, chat) each sit at a different depth. They drift slowly on their own, lean up to 14 px toward the mouse (nearer ones move more, smoothed so nothing jumps), and slide up or down by about 20 px as the page scrolls. Shadows are added in code, so the icons stay crisp. Reduced motion shows them still.",
    size: "l",
    stage: "ground",
    Component: IconsDrift,
    notes:
      "The dashed box marks where the headline text goes. Move the mouse across the scene for the depth effect and scroll inside the box to preview the scroll movement. On the real page it follows the page scroll instead.",
  },
];
