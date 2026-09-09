"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

import { href } from "@/lib/href";
import { isMode, type Mode } from "@/lib/mode";

import { returningCopy } from "./copy";

/**
 * "Last time you were in Stay & Rentals."
 *
 * Plain English: somebody who has used the site before almost always wants the
 * same mode again, and making them pick it a second time is rude. So we offer
 * it — as one line with a link, not as a redirect.
 *
 * Why it is not a redirect, which is the important part: the front door is the
 * page a search engine reads to learn what HabitatSpot is. Sending anybody
 * straight through to /stay would mean a crawler never sees the chooser at all,
 * and the site would look like a single-mode product. So the proxy redirects
 * nobody (build plan, Part 3.4) and this line is added by the browser after the
 * page has painted, from what the browser itself remembered. A crawler, and a
 * first-time visitor, see the three doors and nothing else.
 *
 * It appears under the doors rather than above them, so that when it arrives it
 * pushes nothing anybody is reading.
 *
 * "Chose wrong?" forgets the remembered mode. It is the only way we offer to
 * un-remember it without opening the browser's own settings, so it says plainly
 * what it does.
 */

/** Where the browser keeps the last mode. Written by `applyMode` in clientStore. */
const REMEMBERED_MODE_KEY = "hs:mode";

/**
 * A tiny store, so the line is read from the browser rather than held in React
 * state. The server, and the very first client render, both answer "nobody has
 * been here" — which is what the server sent — and the real answer arrives on
 * the render straight after, with nothing in the page having to change hands.
 */
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  // Another tab switching mode counts as a change here too.
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readRememberedMode(): Mode | null {
  try {
    const stored = localStorage.getItem(REMEMBERED_MODE_KEY);
    return isMode(stored) ? stored : null;
  } catch {
    // A browser with storage switched off is simply a first-time visitor here.
    return null;
  }
}

/** Nothing is remembered until somebody has actually opened a mode. */
const noneRemembered = () => null;

function forgetRememberedMode() {
  try {
    localStorage.removeItem(REMEMBERED_MODE_KEY);
  } catch {
    // Nothing to forget if nothing could be stored.
  }
  for (const onChange of listeners) onChange();
}

export function ReturningVisitor({ className = "" }: { className?: string }) {
  const remembered = useSyncExternalStore(subscribe, readRememberedMode, noneRemembered);

  if (!remembered) return null;

  const copy = returningCopy(remembered);

  return (
    <p
      className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] leading-relaxed text-hs-ink-2 ${className}`}
    >
      <span>{copy.said}</span>
      <Link
        href={href(`/${remembered}`)}
        className="hs-tap inline-flex items-center justify-start rounded-hs-bar font-medium text-hs-accent-ink underline underline-offset-4 transition-colors hs-dur-fast ease-hs-out focus-visible:hs-focus-ring"
      >
        {copy.carryOn}
      </Link>
      <button
        type="button"
        onClick={forgetRememberedMode}
        className="hs-tap inline-flex items-center justify-start rounded-hs-bar text-hs-muted underline underline-offset-4 transition-colors hs-dur-fast ease-hs-out hover:text-hs-ink focus-visible:hs-focus-ring"
      >
        {copy.forget}
      </button>
    </p>
  );
}

export default ReturningVisitor;
