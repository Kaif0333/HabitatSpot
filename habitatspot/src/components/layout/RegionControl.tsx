"use client";

import { GlobeIcon } from "lucide-react";
import { useCallback, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";

import { href } from "@/lib/href";
import { RegionSheet } from "@/features/region/RegionSheet";
import { REGION_CONTROL_LABEL } from "@/features/region/copy";
import { browserCookieJar, regionCookiesFrom } from "@/features/region/cookies";
import { idleRegionState } from "@/features/region/formState";
import { resolveRegionSettings, type RegionSettings } from "@/features/region/settings";

/**
 * The globe in the header: country, currency and units.
 *
 * Plain English, and the reason it is built this way:
 *
 *  · **Without scripting it is a link** to `/region`, which is the same four
 *    questions as a full page. Nothing is lost; the sheet is the quick way,
 *    not the only way.
 *  · **With scripting it opens the sheet in place**, and it opens instantly.
 *    The values it opens with are already on the device — the proxy writes the
 *    guessed country, currency and units into cookies our own scripts are
 *    allowed to read — so there is nothing to fetch. That also means the
 *    header itself stays a plain, prepared-ahead piece of the page: it never
 *    has to wait on "who is this and where are they?" before it can be drawn.
 *  · **Closing gives the keyboard back** to this button, so somebody using the
 *    keyboard is exactly where they were.
 */
export function RegionControl({ className }: { className?: string }) {
  const button = useRef<HTMLAnchorElement>(null);
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<RegionSettings | null>(null);
  const [guessed, setGuessed] = useState(true);
  // Counts the openings. It is used as the sheet's key, which is what makes
  // every opening a fresh one: somebody who changes the country to Germany,
  // thinks better of it and closes without saving finds India still selected
  // when they come back, because India is still what the site is using.
  const [opening, setOpening] = useState(0);

  const close = useCallback(() => {
    setOpen(false);
    button.current?.focus();
  }, []);

  function openSheet(event: MouseEvent<HTMLAnchorElement>) {
    // A modified click — a new tab, a new window — is left to the browser, and
    // lands on the full page. Only a plain click opens the sheet.
    if (event.defaultPrevented) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (event.button !== 0) return;

    event.preventDefault();
    // Read back from the device every time, so the sheet always opens showing
    // what the site is actually using — including a change saved a moment ago.
    const jar = regionCookiesFrom(browserCookieJar());
    setSettings(resolveRegionSettings({ saved: jar.saved }));
    setGuessed(!jar.chosenByHand);
    setOpening((count) => count + 1);
    setOpen(true);
  }

  return (
    <>
      <Link
        ref={button}
        href={href("/region")}
        aria-label={REGION_CONTROL_LABEL}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={openSheet}
        className={[
          "hs-tap inline-flex items-center justify-center rounded-hs-control text-hs-ink-2",
          "transition-[color,background-color] hs-dur-fast ease-hs-out",
          "hover:bg-hs-ground-2 hover:text-hs-ink focus-visible:hs-focus-ring",
          "motion-reduce:transition-none",
          className ?? "",
        ].join(" ")}
      >
        <GlobeIcon aria-hidden="true" className="size-5" />
      </Link>

      {/* Nothing of the sheet exists until it is first opened, so the header
          costs a button and no more on a page nobody opens it from. */}
      {settings ? (
        <RegionSheet
          key={opening}
          open={open}
          onClose={close}
          guessed={guessed}
          initial={idleRegionState(settings)}
        />
      ) : null}
    </>
  );
}

export default RegionControl;
