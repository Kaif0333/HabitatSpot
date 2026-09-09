"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";

import { MODE_REGISTRY, MODES } from "@/features/mode-registry";
import { gsap, gsapTargets, useSceneGSAP } from "@/lib/gsap";
import { href } from "@/lib/href";
import { MOTION_DISTANCE } from "@/lib/motion";
import { ToggleIcon } from "@/components/visuals/brand/ToggleIcons";
import { MODE_MEDIA } from "@/components/visuals/three/RootTriptych";

import { DOORS, SIX_WORDS, firstCategories } from "./copy";

/**
 * The three mode cards — the plain, readable way in.
 *
 * Plain English: the triptych above these is the picture; this is the sentence.
 * Somebody reading rather than looking, somebody on a keyboard, somebody with
 * scripting switched off and a search engine all meet the same three doors here,
 * in ordinary markup that the server sent.
 *
 * They are wide rows rather than three columns of card, on purpose. Three equal
 * columns with an icon on top is the shape every template ships; a row you read
 * from the start of the line — picture, name, what it is, the way in — is the
 * shape of a list of doors, and it is the second time the same three choices
 * appear on this page, so it must not look like the first.
 *
 * **The arrival.** The whole list fades up as one block, so the three doors
 * appear together and none of them is ranked above the others by arriving
 * first. The words are in the page the server sent; this only changes how they
 * turn up, so with scripting off — or with "reduce motion" on — they are simply
 * there.
 */

/** The way-in mark at the end of a row. A line and a head, drawn, never an emoji. */
function ArrowEnd() {
  return (
    <svg
      viewBox="0 0 24 24"
      width={20}
      height={20}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="rtl:-scale-x-100"
    >
      <path d="M4 12h15" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

export function ModeDoors({ className = "" }: { className?: string }) {
  const list = useRef<HTMLUListElement | null>(null);

  useSceneGSAP(
    ({ tokens, still }) => {
      const host = list.current;
      if (!host || still) return;
      const [target] = gsapTargets(host);
      if (!target) return;
      // One target, one movement: the three rows cannot arrive one at a time
      // because there is only one thing moving.
      gsap.from(target, {
        opacity: 0,
        y: MOTION_DISTANCE.md,
        duration: tokens.slow,
        ease: "power3.out",
      });
    },
    { scope: list },
  );

  return (
    <section
      aria-labelledby="hs-doors-heading"
      className={`flex flex-col gap-6 ${className}`}
    >
      <div className="flex max-w-[46ch] flex-col gap-2">
        <h2
          id="hs-doors-heading"
          className="hs-display text-[26px] leading-[1.15] font-semibold text-hs-ink md:text-[30px]"
        >
          {DOORS.heading}
        </h2>
        <p className="text-[15px] leading-relaxed text-hs-ink-2">{DOORS.lead}</p>
      </div>

      <ul
        ref={(element: HTMLUListElement | null) => {
          list.current = element;
        }}
        className="flex flex-col gap-3"
      >
        {MODES.map((mode) => {
          const entry = MODE_REGISTRY[mode];
          const media = MODE_MEDIA[mode];
          return (
            <li key={mode}>
              <Link
                href={href(`/${mode}`)}
                className="hs-tap group grid grid-cols-[72px_1fr_auto] items-center gap-4 rounded-hs-card border border-hs-line bg-hs-surface p-3 shadow-hs-rest transition-[transform,box-shadow,border-color] hs-dur-base ease-hs-out hover:-translate-y-0.5 hover:border-hs-accent hover:shadow-hs-lift focus-visible:hs-focus-ring motion-reduce:hover:translate-y-0 md:grid-cols-[112px_1fr_auto] md:gap-5"
              >
                {/* The mode's own first hero frame. 16 px inside the card's 24 px,
                    which is the concentric rule from the design system. */}
                <span className="relative block aspect-[4/3] overflow-hidden rounded-hs-photo bg-hs-ground-2">
                  <Image
                    src={media.landscape}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 112px, 72px"
                    draggable={false}
                    className="select-none"
                    style={{ objectFit: "cover", objectPosition: media.objectPosition.landscape }}
                  />
                </span>

                <span className="flex min-w-0 flex-col gap-1">
                  <span className="flex items-center gap-2">
                    {/* Each icon keeps its own mode's colour, whatever mode the
                        page happens to be wearing — this page belongs to none. */}
                    <ToggleIcon mode={mode} selected size={20} disc={false} className="md:size-[26px]" />
                    <span className="hs-display text-[17px] leading-tight font-semibold text-hs-ink md:text-[21px]">
                      {entry.label}
                    </span>
                  </span>
                  <span className="text-[14px] leading-snug text-hs-ink-2 md:text-[15px]">{SIX_WORDS[mode]}</span>
                  {/* The mode's first three categories. Hidden on the narrowest screens
                      rather than cut off mid-word. */}
                  <span className="hidden truncate text-[13px] leading-snug text-hs-muted sm:block">
                    {firstCategories(mode)}
                  </span>
                </span>

                <span className="grid size-8 place-items-center rounded-full text-hs-accent-ink md:size-11 transition-transform hs-dur-base ease-hs-out group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0">
                  <ArrowEnd />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default ModeDoors;
