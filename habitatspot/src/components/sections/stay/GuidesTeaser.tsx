import Image from "next/image";
import Link from "next/link";
import { ArrowUpRightIcon } from "lucide-react";

import { modePath } from "@/features/mode-registry";

import { GUIDES } from "./copy";

/**
 * The guides teaser — the last thing on the page before the promise.
 *
 * Plain English: the one idea is that a short stay is the same listing taken by
 * the night, which is what people actually need when family come for a week.
 * The link goes to the Stay guides, which are written pieces with a name and a
 * date on them rather than thin pages made for a search engine.
 *
 * The shape here is a wide photographic band with the words sitting on the page
 * beside it — the only band on the page, so it reads as the end of the reading
 * rather than as another panel.
 */
export function StayGuidesTeaser() {
  const headingId = "stay-guides";

  return (
    <section
      aria-labelledby={headingId}
      className="overflow-hidden rounded-hs-card border border-hs-line bg-hs-surface"
    >
      <div className="grid items-stretch md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="relative aspect-[16/9] w-full md:aspect-auto md:min-h-[22rem]">
          <Image
            src="/assets/stay/lifestyle/stay-parents-visiting-16x9.webp"
            alt={GUIDES.photoAlt}
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover"
            draggable={false}
          />
        </div>

        <div className="flex flex-col justify-center gap-5 p-6 md:p-10">
          <p className="text-xs leading-[1.3] font-medium tracking-[0.08em] text-hs-accent-ink uppercase">
            {GUIDES.overline}
          </p>
          <h2
            id={headingId}
            className="hs-display max-w-[18ch] text-[30px] leading-[1.08] font-semibold text-hs-ink md:text-[38px]"
          >
            {GUIDES.heading}
          </h2>
          <p className="max-w-hs-prose text-base leading-[1.6] text-hs-ink-2 md:text-lg">
            {GUIDES.lead}
          </p>
          <p>
            <Link
              href={modePath.guides("stay")}
              className="hs-tap inline-flex items-center gap-2 rounded-hs-bar font-medium text-hs-accent-ink underline underline-offset-4 focus-visible:hs-focus-ring"
            >
              {GUIDES.link}
              <ArrowUpRightIcon aria-hidden="true" className="size-4" />
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}

export default StayGuidesTeaser;
