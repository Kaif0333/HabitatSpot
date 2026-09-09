import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MODES, type Mode } from "@/lib/mode";
import { SearchBar, searchShape, type SearchValues } from "@/components/forms/SearchBar";

/**
 * The search-bar sheet.
 *
 * Plain English: this page draws the one search bar in all three of its
 * shapes, in the light and the dark theme, at its full size and at the slim
 * size that sits above a page of results — and once more with a search already
 * typed into it, which is what a visitor sees when they arrive from a shared
 * link.
 *
 * It is a workbench, not a page of the site. It is only served while the site
 * is running on a developer's machine and on a preview build, and it is never
 * indexed.
 */

export const metadata: Metadata = {
  title: "Search bar",
  description: "One search bar, three shapes, at both sizes and in both themes.",
  robots: { index: false, follow: false },
};

/** A search somebody could really have made, one per mode. */
const FILLED: Readonly<Record<Mode, SearchValues>> = {
  stay: {
    where: "Kothrud, Pune, India",
    budget: "12000",
    basis: "monthly",
    occupancy: "double",
  },
  buy: {
    where: "Shamirpet, Hyderabad, India",
    area: "2400",
    "area-unit": "sqft",
    price: "3500000",
    classification: "residential",
  },
  jobs: {
    role: "Delivery rider",
    where: "Hyderabad, India",
    type: "part-time",
  },
};

/** What to look at, written for somebody who is not going to read the code. */
const CHECKS: readonly string[] = [
  "Tab through it: every box takes focus, and the ring around the focused box is the same ring the whole site uses.",
  "In the Where box, type three letters and wait a moment. Suggestions arrive from our own server, never from the lookup company directly. Down and up arrows move through them, Enter takes one, Escape closes the list.",
  "Keep typing while the suggestions are still loading. What you typed is never written over — that is the whole point of this box.",
  "Switch scripting off in the browser and press the button. It still searches: the bar is a real form and the answers travel in the address.",
  "Every box, and the button, is at least 44 pixels tall to a thumb.",
];

/** One mode, one theme. */
function Panel({ mode, dark }: { mode: Mode; dark: boolean }) {
  const shape = searchShape(mode);

  return (
    <div
      data-mode={mode}
      className={`${dark ? "dark " : ""}flex flex-col gap-6 rounded-hs-card border border-hs-line bg-hs-ground p-5`}
    >
      <header className="flex items-baseline justify-between gap-3">
        <h2 className="hs-display text-[22px] leading-tight font-semibold text-hs-ink">
          {shape.label}
        </h2>
        <span className="rounded-hs-pill bg-hs-ground-2 px-3 py-1 font-mono text-[11px] text-hs-ink-2">
          {dark ? "dark" : "light"}
        </span>
      </header>

      <section className="flex flex-col gap-2">
        <h3 className="text-[13px] font-semibold tracking-[0.06em] text-hs-ink-2 uppercase">
          Full size · the mode home page
        </h3>
        <SearchBar mode={mode} />
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="text-[13px] font-semibold tracking-[0.06em] text-hs-ink-2 uppercase">
          Slim · above a page of results, with a search already in it
        </h3>
        <SearchBar mode={mode} tone="bar" values={FILLED[mode]} />
      </section>
    </div>
  );
}

export default function SearchBarPage() {
  if (process.env.VERCEL_ENV === "production") notFound();

  return (
    <main className="mx-auto flex w-full max-w-hs-wide flex-col gap-10 px-hs-gutter py-hs-section">
      <header className="flex max-w-hs-prose flex-col gap-4">
        <h1 className="hs-display text-[32px] leading-tight font-semibold text-hs-ink">
          One search bar, three questions
        </h1>
        <p className="text-[16px] leading-[1.6] text-pretty text-hs-ink-2">
          Stay asks where, what you can pay, whether that is by the month or by the night, and
          who the room is for. Buy asks where, how big a plot, how much, and what the land is
          classified as. Jobs asks what work, where, and what kind of arrangement. Three
          questions, one piece of code — so a fault is fixed once and the three never drift
          apart.
        </p>
        <ul className="flex flex-col gap-2">
          {CHECKS.map((check) => (
            <li
              key={check}
              className="flex gap-3 text-[15px] leading-[1.55] text-pretty text-hs-ink-2"
            >
              <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-hs-pill bg-hs-accent" />
              <span>{check}</span>
            </li>
          ))}
        </ul>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        {MODES.map((mode) => (
          <Panel key={`${mode}-light`} mode={mode} dark={false} />
        ))}
        {MODES.map((mode) => (
          <Panel key={`${mode}-dark`} mode={mode} dark />
        ))}
      </div>
    </main>
  );
}
