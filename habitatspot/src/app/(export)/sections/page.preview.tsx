import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  CategoryTiles,
  HowItWorks,
  OwnerCallToAction,
  SafetyStrip,
  TrustBento,
  ZeroBrokeragePromise,
} from "@/components/sections";
import { MODES, MODE_REGISTRY } from "@/features/mode-registry";

/**
 * The shared-sections sheet.
 *
 * Plain English: Stay, Buy and Jobs share six sections. This page draws all
 * six, three times over — once in each mode — so the founder can read the
 * words side by side and see, in one scroll, that:
 *
 *  - every section says something different in each mode, in that mode's own
 *    words and that mode's own colours;
 *  - no two sections on a page are the same shape;
 *  - each section makes exactly one point;
 *  - nothing is centred;
 *  - the safety strip and the promise strip never move, and they are the same
 *    blue in all three modes, because a warning must not change colour when
 *    the section does.
 *
 * It is a workbench, not a page of the site. It is only served while the site
 * is running on a developer's machine, and it is never indexed.
 */

export const metadata: Metadata = {
  title: "Shared sections",
  description: "The six sections Stay, Buy and Jobs share, in all three modes.",
  robots: { index: false, follow: false },
};

/** What each shape is, so a reviewer can check that none of them repeats. */
const SHAPES: readonly { name: string; shape: string; motion: string }[] = [
  {
    name: "Category tiles",
    shape: "A column of words that stays put, beside a grid of tall photographs.",
    motion: "Tiles rise in one after another as the grid reaches the screen. Hover lifts a tile 2 px.",
  },
  {
    name: "How it works",
    shape: "A heading over a numbered row of three square drawings.",
    motion: "The approved drawing holds its own: tiles lift in, the connector draws itself.",
  },
  {
    name: "Trust bento",
    shape: "Four panels of deliberately unequal size.",
    motion: "Panels rise in one after another, once.",
  },
  {
    name: "Safety strip",
    shape: "A filled band, statement on one side and the real scam scripts on the other.",
    motion: "None, ever. It is in the page the server sends.",
  },
  {
    name: "Owner or employer band",
    shape: "A split band: the one ask on the page, with three facts beside it.",
    motion: "The band rises in as a whole, once.",
  },
  {
    name: "Zero-brokerage promise",
    shape: "Three promises under three hairlines. No box, no picture, no button.",
    motion: "None, ever.",
  },
];

export default function SectionsPreviewPage() {
  // Never reachable on the live site.
  if (process.env.VERCEL_ENV === "production") notFound();

  return (
    <main id="main" className="bg-hs-ground text-hs-ink">
      <header className="mx-auto flex max-w-hs-content flex-col gap-5 px-hs-gutter py-hs-section">
        <p className="text-xs leading-[1.3] font-medium tracking-[0.08em] text-hs-accent-ink uppercase">
          Workbench
        </p>
        <h1 className="hs-display max-w-[24ch] text-[30px] leading-[1.08] font-semibold md:text-[44px]">
          The six sections all three modes share.
        </h1>
        <p className="max-w-hs-prose text-lg leading-[1.5] text-hs-ink-2 md:text-xl">
          Built once and drawn three times. Everything below is the real section with the real words —
          nothing on this page is a sketch. Read down one mode to see a page&rsquo;s rhythm; read across the
          three to see that a mode is a different argument and not the same page recoloured.
        </p>

        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {SHAPES.map((entry, index) => (
            <li
              key={entry.name}
              className="flex flex-col gap-2 border-t border-hs-line pt-4 text-base leading-[1.6]"
            >
              <p className="hs-display text-[18px] font-semibold">
                <span className="hs-tabular me-2 font-mono text-sm text-hs-muted">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {entry.name}
              </p>
              <p className="text-hs-ink-2">{entry.shape}</p>
              <p className="text-sm text-hs-muted">Movement: {entry.motion}</p>
            </li>
          ))}
        </ul>
      </header>

      {MODES.map((mode) => (
        <div key={mode} data-mode={mode} className="border-t border-hs-line bg-hs-ground text-hs-ink">
          <div className="mx-auto flex max-w-hs-content flex-col gap-hs-section px-hs-gutter py-hs-section">
            <div className="flex flex-col gap-2">
              <h2 className="hs-display text-[22px] font-semibold md:text-[28px]">
                {MODE_REGISTRY[mode].label}
              </h2>
              <p className="max-w-hs-prose text-base leading-[1.6] text-hs-muted">
                {MODE_REGISTRY[mode].tagline} The person on the other end of every conversation here is
                called the {MODE_REGISTRY[mode].counterparty}, and that word comes from the mode registry —
                so it is the same word on every page of this mode.
              </p>
            </div>

            <CategoryTiles mode={mode} />
            <HowItWorks mode={mode} />
            <TrustBento mode={mode} />
            <SafetyStrip mode={mode} />
            <OwnerCallToAction mode={mode} />
            <ZeroBrokeragePromise mode={mode} />
          </div>
        </div>
      ))}
    </main>
  );
}
