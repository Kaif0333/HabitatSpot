"use client";

import type { MouseEvent } from "react";

/**
 * "Skip to the main content" — the first thing a keyboard reaches on every
 * page.
 *
 * Plain English: somebody using a keyboard, a switch or a screen reader moves
 * through a page one control at a time. Without this link they would have to
 * walk past the wordmark, the mode toggle, the search link and the account
 * button on every single page before reaching what they came for. This link is
 * the first thing in the page, invisible until it is focused, and it jumps
 * straight past the header.
 *
 * It is a real link with a real target (`#main`), so it works with scripting
 * switched off. The small piece of browser code is only there so that the
 * heading of the main region actually receives focus afterwards — otherwise
 * some browsers move the view but leave the keyboard where it was, which is
 * the classic half-working skip link.
 */
export function SkipLink() {
  function jumpToMain(event: MouseEvent<HTMLAnchorElement>) {
    const main = document.querySelector<HTMLElement>("main");
    // No main region on this page? Let the plain link do whatever it can.
    if (!main) return;

    event.preventDefault();
    // A main region is not normally focusable. Making it focusable only when
    // somebody actually asks to go there keeps it out of everybody else's tab
    // order.
    if (!main.hasAttribute("tabindex")) main.setAttribute("tabindex", "-1");
    main.focus();
    main.scrollIntoView();
  }

  return (
    <a
      href="#main"
      onClick={jumpToMain}
      // It is always a real, full-size control: it simply waits above the top
      // of the screen until somebody moves the keyboard on to it, and then
      // slides into view. Hiding it the usual way would shrink it to a single
      // pixel, and a single pixel is not something anybody can press.
      className="hs-tap hs-z-toast fixed top-4 start-4 inline-flex -translate-y-[300%] items-center rounded-hs-control border border-hs-line bg-hs-surface px-5 py-3 text-[15px] font-medium text-hs-ink shadow-hs-float transition-transform hs-dur-fast ease-hs-out focus:translate-y-0 focus-visible:hs-focus-ring motion-reduce:transition-none"
    >
      Skip to the main content
    </a>
  );
}

export default SkipLink;
