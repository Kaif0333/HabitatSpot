"use client";

import { TriangleAlertIcon } from "lucide-react";
import { useEffect, useId, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";

import { ConsentPanel } from "./ConsentPanel";
import { saveConsentChoices } from "./actions";
import {
  CONSENT_ACTIONS,
  CONSENT_ACTION_STYLE,
  CONSENT_FOOTNOTE,
  CONSENT_SAVE_FAILED,
  CONSENT_SAVING,
  consentWording,
} from "./copy";
import { EVERYTHING_CHOSEN, NOTHING_CHOSEN, type ConsentChoices, type ConsentDecision } from "./policy";

/**
 * The consent bar.
 *
 * Plain English, because a founder may read this:
 *
 *  · It is a bar, not a wall. It sits at the bottom, the page behind it is
 *    fully readable and fully usable, and nothing is blocked while it is
 *    there. A cookie wall that holds a page hostage is a dark pattern and we
 *    do not ship one.
 *  · Accept, Reject and Choose are the same size, the same shape and the same
 *    colour, side by side, in that order. Rejecting is exactly as easy as
 *    accepting — that is the whole rule, and it is why none of them is a
 *    filled "primary" button.
 *  · Choose opens the itemised list underneath, in place. No second dialog,
 *    no journey to another page.
 *  · This component is only ever rendered for somebody who is signed in. A
 *    signed-out visitor never sees it, because nothing is stored for them.
 */
export function ConsentBarClient({ decision }: { decision: ConsentDecision }) {
  const titleId = useId();
  const panelId = useId();

  const wording = consentWording(decision);

  const [choices, setChoices] = useState<ConsentChoices>(decision.choices);
  const [panelOpen, setPanelOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [gone, setGone] = useState(false);
  const [saving, startSaving] = useTransition();

  // The bar rises into place once, after the page has painted. Under "reduce
  // motion" it is simply there.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setSettled(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  if (gone) return null;

  function save(next: ConsentChoices) {
    setFailed(false);
    startSaving(async () => {
      const result = await saveConsentChoices(next);
      if (result.ok) {
        setGone(true);
        return;
      }
      // A session that has quietly ended leaves nothing to store, so the bar
      // simply goes. Anything else is worth telling the person about.
      if (result.reason === "signed-out") setGone(true);
      else setFailed(true);
    });
  }

  function onAction(id: (typeof CONSENT_ACTIONS)[number]["id"]) {
    if (id === "accept") return save(EVERYTHING_CHOSEN);
    if (id === "reject") return save(NOTHING_CHOSEN);
    setChoices(decision.choices);
    setPanelOpen((open) => !open);
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 hs-z-sheet pb-hs-safe-bottom">
      <div className="mx-auto max-w-hs-content p-hs-gutter">
        <section
          aria-labelledby={titleId}
          className={[
            "pointer-events-auto flex flex-col gap-5 rounded-hs-card bg-hs-surface p-5 shadow-hs-float",
            "transition-[transform,opacity] hs-dur-base ease-hs-out motion-reduce:transition-none",
            settled ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
          ].join(" ")}
        >
          <div className="flex flex-col gap-5 md:flex-row md:items-start md:gap-10">
            <div className="flex flex-col gap-2 md:flex-1">
              <h2 id={titleId} className="hs-display text-[18px] leading-tight font-semibold text-hs-ink">
                {wording.title}
              </h2>
              <p className="max-w-hs-prose text-[14px] leading-[1.55] text-pretty text-hs-ink-2">
                {wording.body}
              </p>
            </div>

            <div className="flex flex-col gap-2 md:w-80 md:shrink-0">
              <div className="flex gap-2">
                {CONSENT_ACTIONS.map((action) => (
                  <Button
                    key={action.id}
                    {...CONSENT_ACTION_STYLE}
                    aria-label={`${action.label} — ${action.hint}`}
                    aria-expanded={action.id === "choose" ? panelOpen : undefined}
                    aria-controls={action.id === "choose" ? panelId : undefined}
                    disabled={saving}
                    onClick={() => onAction(action.id)}
                  >
                    {action.label}
                  </Button>
                ))}
              </div>
              <p className="text-[13px] leading-[1.45] text-hs-muted">{CONSENT_FOOTNOTE}</p>
            </div>
          </div>

          <div id={panelId} hidden={!panelOpen} className="border-t border-hs-line pt-5">
            <ConsentPanel choices={choices} onChange={setChoices} disabled={saving} />
            <div className="mt-5 flex justify-start">
              <Button
                {...CONSENT_ACTION_STYLE}
                className="w-full md:w-auto"
                disabled={saving}
                onClick={() => save(choices)}
              >
                Save these choices
              </Button>
            </div>
          </div>

          <p role="status" aria-live="polite" className="sr-only">
            {saving ? CONSENT_SAVING : ""}
          </p>

          {/* Never colour on its own: the icon carries the same signal for
              somebody who cannot see the red. */}
          {failed ? (
            <p className="flex items-start gap-1.5 text-[13px] leading-[1.45] font-medium text-hs-danger-ink">
              <TriangleAlertIcon aria-hidden="true" className="mt-px size-3.5 shrink-0 text-hs-danger" />
              <span>{CONSENT_SAVE_FAILED}</span>
            </p>
          ) : null}
        </section>
      </div>
    </div>
  );
}
