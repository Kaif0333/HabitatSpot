import Image from "next/image";
import Link from "next/link";
import { modePath, type Mode } from "@/features/mode-registry";
import { CATEGORY_COPY } from "./copy";
import { Reveal } from "./Reveal";
import { SectionHead } from "./SectionHead";
import { categoryTiles } from "./tiles";

/**
 * Category tiles — the way into the mode's category pages.
 *
 * Plain English: a column of words on one side, a grid of tall photographs on
 * the other. Each photograph is one category, and tapping it opens the search
 * already filtered to it. The words stay beside the grid as you scroll past on
 * a wide screen, so you always know what you are looking at.
 *
 * The photographs are the ones approved in the asset review, in the small web
 * format, at four-by-five. Which file belongs to which category is decided in
 * `tiles.ts` — a category with no approved photograph is offered as a plain
 * link rather than given an empty box.
 *
 * The picture is decorative here: the category's name is real text underneath
 * it, inside the same link, so a screen reader reads the name once and not
 * twice. Hovering lifts the tile two pixels and deepens its shadow by one
 * step, and nothing else — no zoom, no tilt, no glow.
 */

export type CategoryTilesProps = {
  mode: Mode;
  className?: string;
};

export function CategoryTiles({ mode, className = "" }: CategoryTilesProps) {
  const copy = CATEGORY_COPY[mode];
  const tiles = categoryTiles(mode);
  const headingId = `categories-${mode}`;

  return (
    <section aria-labelledby={headingId} className={className}>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] lg:gap-16">
        <div className="lg:sticky lg:top-[calc(var(--hs-bar-top)+2rem)] lg:self-start">
          <SectionHead
            overline={copy.overline}
            heading={copy.heading}
            lead={copy.lead}
            headingId={headingId}
          />
          {copy.extra ? (
            <p className="mt-6 text-base leading-[1.6] text-hs-muted">
              {copy.extra.before}{" "}
              <Link
                href={modePath.category(mode, copy.extra.slug)}
                className="rounded-hs-bar font-medium text-hs-accent-ink underline underline-offset-4 focus-visible:hs-focus-ring"
              >
                {copy.extra.label}
              </Link>{" "}
              {copy.extra.after}
            </p>
          ) : null}
        </div>

        <Reveal as="ul" className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:gap-6">
          {tiles.map((tile) => (
            <li key={tile.slug}>
              <Link
                href={modePath.category(mode, tile.slug)}
                className="block rounded-hs-card ease-hs-out hs-dur-fast transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-hs-lift focus-visible:hs-focus-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <span className="relative block aspect-[4/5] overflow-hidden rounded-hs-photo bg-hs-skeleton">
                  <Image
                    src={tile.src}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 280px, (min-width: 640px) 30vw, 45vw"
                    className="object-cover"
                    draggable={false}
                  />
                </span>
                <span className="hs-display mt-3 block text-[17px] leading-[1.3] font-semibold text-hs-ink md:text-[18px]">
                  {tile.label}
                </span>
              </Link>
            </li>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
