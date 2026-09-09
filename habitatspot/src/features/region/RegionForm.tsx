"use client";

import { ChevronDownIcon } from "lucide-react";
import { useActionState, useEffect, useId, useRef, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";

import { PausedNotice } from "./PausedNotice";
import { submitRegionSettings } from "./actions";
import {
  REGION_FIELDS,
  REGION_SAVE,
  REGION_SAVING,
  REGION_STORAGE_NOTE,
} from "./copy";
import type { RegionFormState } from "./formState";
import {
  COUNTRY_OPTIONS,
  CURRENCY_OPTIONS,
  LANGUAGE_OPTIONS,
  UNIT_OPTIONS,
  defaultsForCountry,
  type RegionSettings,
} from "./settings";

/**
 * The four questions — country, currency, units, language — as one form.
 *
 * Plain English, because this screen is the site's one global setting:
 *
 *  · **It opens already filled in.** Whoever renders this hands it the values
 *    that were worked out from the visitor's cookies and the country the
 *    hosting platform guessed, so there is never an empty box to stare at.
 *  · **It is a plain form.** With scripting switched off the browser posts it
 *    and the answer comes back on the same screen. With scripting on, the same
 *    action runs without a page load. One code path, both worlds.
 *  · **Changing the country moves the currency and the units with it — until
 *    you move one yourself.** Somebody switching from India to Germany gets
 *    euros and square metres without asking. Somebody who has deliberately set
 *    "show me rupees" keeps rupees, whatever country they pick afterwards.
 *    Nothing you set by hand is ever quietly changed back.
 *  · **The controls are the browser's own pickers.** On a phone that means the
 *    system wheel, which is faster to use with one thumb than anything we
 *    could draw, and it is the only version that works with no scripting. They
 *    are dressed in the site's own control: 44 px tall, the control corner,
 *    the same hairline and the same focus ring as every other field.
 */
export function RegionForm({
  initial,
  /** True when these values are still a guess rather than somebody's choice. */
  guessed = false,
  /** Called after a save goes through — the sheet uses it to close itself. */
  onSaved,
}: {
  initial: RegionFormState;
  guessed?: boolean;
  onSaved?: (settings: RegionSettings) => void;
}) {
  const [state, formAction, pending] = useActionState(submitRegionSettings, initial);

  // What is in the boxes right now. It starts from the state the server sent,
  // which is what makes the no-scripting round trip come back filled in.
  const [values, setValues] = useState<RegionSettings>(state.settings);
  const [touched, setTouched] = useState({ currency: false, units: false });

  // When a save comes back, the boxes follow it. Adjusting during the render
  // rather than after it means the screen never flashes the old values first.
  const [seen, setSeen] = useState(state);
  if (seen !== state) {
    setSeen(state);
    setValues(state.settings);
  }

  // Telling the sheet it may close is a message to somebody else, so it waits
  // until the screen has actually been drawn rather than happening mid-render.
  const announced = useRef(state);
  useEffect(() => {
    if (announced.current === state) return;
    announced.current = state;
    if (state.status === "saved") onSaved?.(state.settings);
  }, [state, onSaved]);

  const ids = useId();
  const nameOf = (part: string) => `${ids}-${part}`;

  function chooseCountry(country: string) {
    const follows = defaultsForCountry(country);
    setValues((current) => ({
      ...current,
      country,
      currency: touched.currency ? current.currency : follows.currency,
      units: touched.units ? current.units : follows.units,
    }));
  }

  return (
    <form action={formAction} className="flex flex-col gap-7">
      {/* A country the founder has switched off says so here, above the very
          control that lets somebody choose a different one. */}
      {state.paused ? <PausedNotice notice={state.paused} /> : null}

      <div className="flex flex-col gap-6">
        <Field>
          <FieldLabel htmlFor={nameOf("country")}>{REGION_FIELDS.country.label}</FieldLabel>
          <NativeSelect
            id={nameOf("country")}
            name="country"
            describedBy={nameOf("country-help")}
            value={values.country}
            onChange={chooseCountry}
          >
            {COUNTRY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </NativeSelect>
          <FieldDescription id={nameOf("country-help")}>
            {guessed
              ? `${REGION_FIELDS.country.help} We have guessed this from where you are connecting from.`
              : REGION_FIELDS.country.help}
          </FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor={nameOf("currency")}>{REGION_FIELDS.currency.label}</FieldLabel>
          <NativeSelect
            id={nameOf("currency")}
            name="currency"
            describedBy={nameOf("currency-help")}
            value={values.currency}
            onChange={(currency) => {
              setTouched((was) => ({ ...was, currency: true }));
              setValues((current) => ({ ...current, currency }));
            }}
          >
            {CURRENCY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </NativeSelect>
          <FieldDescription id={nameOf("currency-help")}>
            {REGION_FIELDS.currency.help}
          </FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor={nameOf("units")}>{REGION_FIELDS.units.label}</FieldLabel>
          <NativeSelect
            id={nameOf("units")}
            name="units"
            describedBy={nameOf("units-help")}
            value={values.units}
            onChange={(units) => {
              setTouched((was) => ({ ...was, units: true }));
              setValues((current) => ({
                ...current,
                units: units === "metric" ? "metric" : "imperial",
              }));
            }}
          >
            {UNIT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </NativeSelect>
          <FieldDescription id={nameOf("units-help")}>{REGION_FIELDS.units.help}</FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor={nameOf("language")}>{REGION_FIELDS.language.label}</FieldLabel>
          <NativeSelect
            id={nameOf("language")}
            name="language"
            describedBy={nameOf("language-help")}
            value={values.language}
            onChange={(language) => setValues((current) => ({ ...current, language }))}
          >
            {LANGUAGE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </NativeSelect>
          <FieldDescription id={nameOf("language-help")}>
            {REGION_FIELDS.language.help}
          </FieldDescription>
        </Field>
      </div>

      <div className="flex flex-col gap-3">
        {/* 44 px, because it is the one action on this screen and it is used
            far more often on a phone than anywhere else. */}
        <Button type="submit" size="touch" disabled={pending} className="w-full sm:w-fit">
          {REGION_SAVE}
        </Button>

        {state.status === "problem" ? (
          <p
            role="alert"
            className="rounded-hs-control border border-hs-danger bg-hs-danger-soft px-4 py-3 text-[14px] leading-relaxed text-hs-danger-ink"
          >
            {state.message}
          </p>
        ) : null}

        {state.status === "saved" ? (
          <p className="text-[14px] leading-relaxed text-hs-success-ink">{state.message}</p>
        ) : null}

        {state.accountNote ? (
          <p className="text-[13px] leading-[1.45] text-hs-muted">{state.accountNote}</p>
        ) : null}

        <p className="text-[13px] leading-[1.45] text-pretty text-hs-muted">
          {REGION_STORAGE_NOTE}
        </p>

        {/* Said out loud for a screen reader while the save is in flight. */}
        <p role="status" aria-live="polite" className="sr-only">
          {pending ? REGION_SAVING : ""}
        </p>
      </div>
    </form>
  );
}

/**
 * The browser's own picker, wearing the site's control.
 *
 * `appearance-none` takes the operating system's arrow off so the box matches
 * every other field on the site; the chevron is drawn back on at the end of
 * the line, where a right-to-left language will move it without a rewrite.
 */
function NativeSelect({
  id,
  name,
  value,
  onChange,
  describedBy,
  children,
}: {
  id: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  describedBy: string;
  children: ReactNode;
}) {
  return (
    <div className="relative w-full">
      <select
        id={id}
        name={name}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={describedBy}
        className={[
          "h-hs-tap w-full appearance-none rounded-hs-control border border-hs-line bg-hs-surface",
          "ps-3.5 pe-11 text-[16px] text-hs-ink shadow-hs-rest",
          "transition-[border-color,box-shadow,background-color] hs-dur-fast ease-hs-out",
          "hover:border-hs-accent-2 focus-visible:border-hs-accent focus-visible:hs-focus-ring",
          "motion-reduce:transition-none",
        ].join(" ")}
      >
        {children}
      </select>
      <ChevronDownIcon
        aria-hidden="true"
        className="pointer-events-none absolute end-3.5 top-1/2 size-4 -translate-y-1/2 text-hs-muted"
      />
    </div>
  );
}
