"use client";

import Link from "next/link";

import { Field, FieldContent, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { href } from "@/lib/href";

import { CONSENT_CATEGORIES } from "./storage";
import type { ConsentChoices } from "./policy";

/**
 * The itemised list behind the "Choose" button, and the same list again in a
 * person's privacy settings.
 *
 * Plain English:
 *  · Every group we keep anything for is listed, with one honest sentence
 *    about what it is and whether it can be switched off.
 *  · Only one group has a switch, because only one group genuinely has a
 *    choice in it. Sign-in and your own settings are how the site works; page
 *    counts have no name attached. Pretending they were choices would be
 *    theatre.
 *  · Nothing is pre-ticked. The switch starts wherever the person's real
 *    answer is, and "no answer yet" means off.
 *  · There is no session-replay row. We buy no screen-recording service, so
 *    there is nothing to offer a choice about.
 *
 * It shows the groups, not the twelve individual keys: the full list, with
 * every name, purpose and lifetime, is on the cookie page and is drawn from
 * the same file this reads.
 */
export function ConsentPanel({
  choices,
  onChange,
  disabled = false,
}: {
  choices: ConsentChoices;
  onChange: (next: ConsentChoices) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-3">
        {CONSENT_CATEGORIES.map((category) => (
          <li key={category.id}>
            {category.switchable ? (
              <Field orientation="horizontal" className="gap-4">
                <FieldContent>
                  <FieldLabel className="text-[15px]">{category.title}</FieldLabel>
                  <FieldDescription>{category.description}</FieldDescription>
                </FieldContent>
                <Switch
                  checked={choices.analytics}
                  disabled={disabled}
                  onCheckedChange={(next) => onChange({ ...choices, analytics: next })}
                />
              </Field>
            ) : (
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-1 leading-snug">
                  <p className="text-[15px] font-medium text-hs-ink">{category.title}</p>
                  <p className="text-[13px] leading-[1.45] text-pretty text-hs-muted">
                    {category.description}
                  </p>
                </div>
                <span className="mt-0.5 shrink-0 text-[13px] font-medium text-hs-muted">
                  {category.present ? "Always on" : "None"}
                </span>
              </div>
            )}
          </li>
        ))}
      </ul>

      <p className="text-[13px] leading-[1.45] text-hs-muted">
        <Link
          className="rounded-hs-bar text-hs-accent-ink underline underline-offset-4 focus-visible:hs-focus-ring"
          href={href("/legal/cookies")}
        >
          Every item we store, by name
        </Link>{" "}
        — what each one is for and how long it lasts.
      </p>
    </div>
  );
}
