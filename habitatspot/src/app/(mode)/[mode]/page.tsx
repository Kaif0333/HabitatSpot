import type { Metadata } from "next";

import { StayHome } from "@/components/sections/stay/Home";
import { BuyHome } from "@/components/sections/buy/Home";
import { JobsHome } from "@/components/sections/jobs/Home";
import { assertMode, type Mode } from "@/features/mode-registry";
import { pageMetadata } from "@/server/seo";

/**
 * The mode home — `/stay`, `/buy`, `/jobs`.
 *
 * Plain English: the three modes share one address shape, so they share one
 * file. This file does two small things and nothing else:
 *
 *  1. It checks the mode is one of the three (anything else is a page that does
 *     not exist) and hands the page over to that mode's own home, which lives
 *     with the sections it is built from.
 *  2. It writes the page's title, its one-sentence description, its canonical
 *     address and its share picture — per mode, from the one place the site
 *     answers "what address is this?".
 *
 * The three homes deliberately have the same shape — `{ mode, searchParams }` —
 * so this file never grows a special case. Everything that makes Stay feel like
 * Stay is inside `src/components/sections/stay/`, and the same for the other
 * two.
 */

// See the note in the mode shell one folder up: the mode guard answers "page
// not found" for anything that is not stay, buy or jobs, which is exactly its
// job but looks like a failure to the framework's dry run. Do not dry-run this
// page.
export const instant = false;

/** The three mode homes, keyed by mode. */
const HOME = {
  stay: StayHome,
  buy: BuyHome,
  jobs: JobsHome,
} as const;

/**
 * What a search engine, a share card and an answer engine are told about each
 * of the three front pages.
 *
 * The title patterns are the ones in the Blueprint's page map. The site name is
 * NOT written here — the root layout adds " · HabitatSpot" to every title, and
 * writing it twice is how a title ends up saying it twice.
 */
const META: Record<Mode, { title: string; description: string }> = {
  stay: {
    title: "Rent rooms, PGs and flats direct from owners",
    description:
      "Single rooms, PGs, flats and whole houses, posted by the people who own them. Message the owner here, see the all-in cost before you go, and pay no brokerage.",
  },
  buy: {
    title: "Buy land and property direct from owners",
    description:
      "Plots, farmland, houses and flats listed by their owners, with the price per unit shown on every card and an indicative boundary you can see before you visit.",
  },
  jobs: {
    title: "Jobs near you — apply in chat, never pay a fee",
    // Word for word the sentence the Jobs home module wrote for itself, so the
    // two cannot disagree about what `/jobs` says it is.
    description:
      "Shifts, trades, delivery, telecalling and software roles, posted by the people doing the hiring. Apply in chat, keep your number private, and never pay a fee.",
  },
};

export async function generateMetadata({ params }: PageProps<"/[mode]">): Promise<Metadata> {
  const mode = assertMode((await params).mode);
  const { title, description } = META[mode];

  return pageMetadata({ title, description, path: `/${mode}`, share: mode });
}

export default async function ModeHomePage({ params, searchParams }: PageProps<"/[mode]">) {
  const mode = assertMode((await params).mode);
  const Home = HOME[mode];

  return <Home mode={mode} searchParams={searchParams} />;
}
