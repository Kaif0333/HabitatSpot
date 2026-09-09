import Link from "next/link";
import { GlobeIcon, UserRoundIcon } from "lucide-react";

import { href } from "@/lib/href";
import { LogoMark, Wordmark } from "@/components/visuals/svg/LogoMark";

import { HeaderModeActions } from "./ModeLinks";
import { ModeToggleDocked } from "./ModeToggleDocked";
import { SHELL_WIDTH_CLASS, type ShellWidth } from "./shellWidth";

/**
 * The header — the bar across the top of every public page.
 *
 * Plain English, reading from the start of the line to the end:
 *
 *  · the wordmark, which goes back to the front door;
 *  · on a desktop screen, the liquid-glass mode toggle, docked in the middle;
 *  · the mode's own search link and its "post something" button;
 *  · the region control (country, currency, units) and the account button.
 *
 * Three rules it keeps:
 *
 *  1. **Nothing from another mode ever appears.** The only place all three
 *     modes are named is the toggle itself, which is a control for choosing
 *     between them. Every other word in this bar belongs to the mode you are
 *     already in.
 *  2. **It is not glass.** Glass on this site is the mode toggle and the
 *     masked contact chip, and nothing else. The bar is the page's own ground
 *     colour with one hairline under it, so text on it is always readable over
 *     whatever scrolls beneath.
 *  3. **Everything in it is at least 44 pixels to a finger**, including the
 *     controls whose drawing is smaller than that.
 *
 * The account button always says "Account" and always goes to `/me`. Somebody
 * signed out is sent straight on to the sign-in page by the proxy, so the
 * button is honest in both states and the whole bar can still be built ahead
 * of time — no page waits on "who is this?" before it can show its header.
 */
export function Header({ width }: { width: ShellWidth }) {
  return (
    <header className="hs-z-sticky sticky top-0 border-b border-hs-line bg-hs-ground">
      {/*
        Three columns: the wordmark, the toggle, the controls. The two outer
        columns take an equal share of whatever is left, which is what puts the
        toggle in the true middle of the bar rather than merely in the middle
        of the gap. Below the large breakpoint the middle column is empty and
        the bar reads simply as wordmark on one side, controls on the other.
      */}
      <div
        className={`mx-auto grid h-hs-bar-top w-full grid-cols-[1fr_auto_1fr] items-center gap-3 px-hs-gutter ${SHELL_WIDTH_CLASS[width]}`}
      >
        <Link
          href={href("/")}
          aria-label="HabitatSpot, back to the front door"
          className="hs-tap -ms-2 inline-flex w-fit shrink-0 items-center rounded-hs-control px-2 text-hs-ink transition-colors hs-dur-fast ease-hs-out hover:text-hs-accent-ink focus-visible:hs-focus-ring"
        >
          {/* The name is written out from the small breakpoint up. On a narrow
              phone the mark alone stands in for it, so the row still holds the
              search, the post button and the account controls without any of
              them being squeezed. */}
          <span className="hidden sm:inline-flex">
            <Wordmark size={26} />
          </span>
          <LogoMark size={26} className="sm:hidden" />
        </Link>

        <ModeToggleDocked />

        <nav aria-label="Main" className="flex min-w-0 items-center justify-end gap-1 sm:gap-2">
          <HeaderModeActions />

          <span aria-hidden="true" className="mx-1 hidden h-6 w-px bg-hs-line sm:block" />

          <Link
            href={href("/region")}
            aria-label="Country, currency and units"
            className="hs-tap inline-flex items-center justify-center rounded-hs-control text-hs-ink-2 transition-[color,background-color] hs-dur-fast ease-hs-out hover:bg-hs-ground-2 hover:text-hs-ink focus-visible:hs-focus-ring"
          >
            <GlobeIcon aria-hidden="true" className="size-5" />
          </Link>

          <Link
            href={href("/me")}
            aria-label="Account"
            className="hs-tap inline-flex items-center justify-center rounded-hs-control text-hs-ink-2 transition-[color,background-color] hs-dur-fast ease-hs-out hover:bg-hs-ground-2 hover:text-hs-ink focus-visible:hs-focus-ring"
          >
            <UserRoundIcon aria-hidden="true" className="size-5" />
          </Link>
        </nav>
      </div>
    </header>
  );
}

export default Header;
