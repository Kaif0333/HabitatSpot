"use client";

import { XIcon } from "lucide-react";
import { useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";

import { RegionForm } from "./RegionForm";
import { REGION_CLOSE, REGION_LEAD_SHORT, REGION_TITLE } from "./copy";
import type { RegionFormState } from "./formState";

/**
 * The region sheet: country, currency, units and language, over the page.
 *
 * Plain English, and the three decisions behind it:
 *
 *  1. **It is the browser's own dialog.** A real `<dialog>` element traps the
 *     keyboard inside itself, closes on Escape, makes the page behind it
 *     unreachable to a screen reader, and does all of that without a single
 *     line of our own. Rebuilding that by hand is how a sheet ends up with a
 *     keyboard that wanders off behind it.
 *  2. **A sheet on a phone, a card on a desktop.** On a narrow screen it rises
 *     from the bottom edge, rounded at the top, clear of the phone's home bar,
 *     where a thumb already is. From the small breakpoint up it is a card in
 *     the middle of the screen. Same markup, one breakpoint.
 *  3. **It opens instantly.** Everything it needs — the guessed country, the
 *     currency, the units — is already on the device, so there is nothing to
 *     fetch and nothing to wait for. The rise is 250 ms of movement over
 *     content that is already there, and under "reduce motion" it is simply
 *     there.
 */
export function RegionSheet({
  open,
  onClose,
  initial,
  guessed,
}: {
  open: boolean;
  onClose: () => void;
  initial: RegionFormState;
  guessed: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  // Opening and closing a dialog, and the one frame of movement that goes with
  // it, are jobs for the browser itself rather than for React's state: the
  // panel is marked "settled" on the element, which is what the transition
  // below listens to. Nothing re-renders to make the sheet move.
  useEffect(() => {
    const element = dialog.current;
    // Held in a plain variable so the tidy-up below works on the same element
    // this run opened, whatever has happened to the page since.
    const card = panel.current;
    if (!element || !card) return undefined;

    if (!open) {
      if (element.open) element.close();
      return undefined;
    }

    if (!element.open) element.showModal();
    // One frame later, so the browser has something to move *from*.
    const frame = requestAnimationFrame(() => {
      card.dataset.settled = "true";
    });

    return () => {
      cancelAnimationFrame(frame);
      card.dataset.settled = "false";
    };
  }, [open]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="region-sheet-title"
      // Escape, and the browser's own close, both come back here so the button
      // that opened the sheet knows it is shut and can take focus back.
      onClose={onClose}
      onClick={(event) => {
        // A click on the dialog itself is a click on the dark area around the
        // panel; a click inside the panel never reaches here.
        if (event.target === dialog.current) onClose();
      }}
      className={[
        "hs-z-sheet m-0 max-h-none max-w-none border-0 bg-transparent p-0",
        "h-full max-h-full w-full max-w-full",
        "backdrop:bg-hs-charcoal/60",
        "flex flex-col justify-end sm:justify-center sm:items-center",
      ].join(" ")}
    >
      <div
        ref={panel}
        data-settled="false"
        className={[
          // The height is measured against the viewport as it actually is at
          // this moment, not as it would be with the phone's address bar
          // hidden — otherwise the bottom of the sheet sits under the bar on a
          // phone, which is exactly where the Save button is.
          "flex max-h-[88dvh] w-full flex-col overflow-y-auto bg-hs-surface shadow-hs-float",
          "rounded-ss-hs-sheet rounded-se-hs-sheet pb-hs-safe-bottom",
          "sm:max-w-hs-prose sm:rounded-hs-sheet sm:pb-0",
          "transition-[transform,opacity] hs-dur-base ease-hs-out motion-reduce:transition-none",
          "translate-y-4 opacity-0 sm:translate-y-2",
          "data-[settled=true]:translate-y-0 data-[settled=true]:opacity-100",
        ].join(" ")}
      >
        <div className="flex flex-col gap-8 p-hs-gutter sm:p-8">
          <header className="flex items-start justify-between gap-6">
            <div className="flex flex-col gap-2">
              <h2
                id="region-sheet-title"
                className="hs-display text-[22px] leading-tight font-semibold text-hs-ink"
              >
                {REGION_TITLE}
              </h2>
              <p className="max-w-hs-prose text-[14px] leading-[1.55] text-pretty text-hs-ink-2">
                {REGION_LEAD_SHORT}
              </p>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="icon-touch"
              aria-label={REGION_CLOSE}
              onClick={onClose}
              className="-me-2 shrink-0"
            >
              <XIcon aria-hidden="true" className="size-5" />
            </Button>
          </header>

          {/* The sheet deliberately stays open after a save: it shows the "saved"
              line, and the page behind it has already been redrawn with the new
              currency, so closing is the person's decision rather than ours. */}
          <RegionForm initial={initial} guessed={guessed} />
        </div>
      </div>
    </dialog>
  );
}
