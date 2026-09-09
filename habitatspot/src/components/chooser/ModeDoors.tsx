"use client";

import Link from "next/link";

import { MODE_REGISTRY, MODES } from "@/features/mode-registry";
import { href } from "@/lib/href";
import { ToggleIcon } from "@/components/visuals/brand/ToggleIcons";

import { DOORS, SIX_WORDS, firstCategories } from "./copy";

/**
 * The three doors again, as plain rows — the readable way in.
 *
 * Plain English: the stage above is the picture; this is the sentence.
 * Somebody reading rather than looking, somebody on a keyboard, somebody with
 * scripting switched off and a search engine all meet the same three doors
 * here, in ordinary markup that the server sent.
 *
 * It is deliberately quiet. The three big pictures are already on the page
 * once, so this strip carries no pictures at all: a small icon, the name, the
 * six words, the first three categories, and the way in. Three columns above
 * the medium breakpoint under one hairline each; stacked rows on a phone, as
 * short as three 44-pixel rows can be, so the phone page does not grow long
 * on a repeat of what is already above.
 *
 * Nothing here moves. It is the second time the same three choices appear on
 * this page, and the second time should not compete with the first.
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
  return (
    <section aria-labelledby="hs-doors-heading" className={`flex flex-col gap-4 md:gap-6 ${className}`}>
      <div className="flex flex-col gap-1 md:flex-row md:items-end md:justify-between md:gap-8">
        <h2
          id="hs-doors-heading"
          className="hs-display text-[24px] leading-[1.15] font-semibold text-hs-ink md:text-[30px]"
        >
          {DOORS.heading}
        </h2>
        <p className="max-w-[46ch] text-[15px] leading-relaxed text-hs-ink-2">{DOORS.lead}</p>
      </div>

      <ul className="grid md:grid-cols-3 md:gap-6">
        {MODES.map((mode) => {
          const entry = MODE_REGISTRY[mode];
          return (
            <li key={mode} className="border-t border-hs-line">
              <Link
                href={href(`/${mode}`)}
                className="hs-tap group flex items-start gap-3 rounded-hs-bar py-3 focus-visible:hs-focus-ring md:py-5"
              >
                {/* Each icon keeps its own mode's colour, whatever mode the page
                    happens to be wearing — this page belongs to none. */}
                <ToggleIcon mode={mode} selected size={20} disc={false} className="mt-0.5" />

                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="hs-display text-[17px] leading-[1.3] font-semibold text-hs-ink transition-colors hs-dur-fast ease-hs-out group-hover:text-hs-accent-ink md:text-[18px]">
                    {entry.label}
                  </span>
                  <span className="text-[15px] leading-snug text-hs-ink-2">{SIX_WORDS[mode]}</span>
                  <span className="text-[13px] leading-[1.45] tracking-[0.01em] text-hs-muted">
                    {firstCategories(mode)}
                  </span>
                </span>

                <span className="grid size-11 shrink-0 place-items-center rounded-full text-hs-accent-ink transition-transform hs-dur-base ease-hs-out group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0">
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
