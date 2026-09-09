"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { SearchIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { href } from "@/lib/href";
import { DEFAULT_LOCALE } from "@/lib/locale";
import { DEFAULT_REGION } from "@/lib/region";
import { defaultAreaUnit, type AreaUnit } from "@/lib/units";
import type { Mode } from "@/lib/mode";
import { Button } from "@/components/ui/button";

import {
  SearchAmountField,
  SearchCell,
  SearchChoiceField,
  SearchMeasureField,
  SearchTextField,
  SearchToggleField,
} from "./Fields";
import { PlaceField } from "./PlaceField";
import {
  buildSearchQuery,
  currencyMark,
  readSearchValues,
  searchSentence,
  type SearchValues,
} from "./query";
import { searchShape, type SearchField } from "./shapes";

/**
 * The search bar — one component, three shapes.
 *
 * Plain English: this is the first thing somebody does on HabitatSpot, and it
 * asks a different opening question in each of the three modes. Rather than
 * writing three search bars that would slowly drift apart, there is one, and
 * it reads `shapes.ts` to decide which boxes to draw:
 *
 *   Stay — where · budget, all in · by the month or by the night · who it is for
 *   Buy  — where · plot area · price · land classification
 *   Jobs — role or keyword · where · job type
 *
 * **It is a real form.** It has an action and it uses the ordinary "GET"
 * method, so pressing the button submits it to `/stay/search` (or `/buy` or
 * `/jobs`) with the answers in the address — with the page's own code running,
 * with it still loading, or with scripting switched off entirely. When the
 * code *is* running it tidies the address first, leaving out every box nobody
 * filled in, so a shared search reads `?where=Kothrud&budget=12000` rather
 * than trailing a row of empty names.
 *
 * **Nothing here is decorative.** Four boxes at most, never a wizard, and the
 * one line underneath is a promise the product actually keeps.
 */

export type SearchBarTone =
  /** The full-size bar on a mode's home page: help lines and the promise line. */
  | "panel"
  /** The slim bar that sits above a page of results. */
  | "bar";

export type SearchBarProps = {
  /** Which of the three questions this bar asks. */
  mode: Mode;
  /**
   * What is already in the address, so the bar opens filled in. The page reads
   * it on the server with `readSearchValues()` and hands it down, which keeps
   * this component out of the address bar and off the "everything must be
   * re-rendered in the browser" path.
   */
  values?: SearchValues;
  /** Three-letter currency code for the money box. */
  currency?: string;
  /** The reader's formatting tag, e.g. `en-IN`. */
  locale?: string;
  /** Which unit the size box starts on. */
  areaUnit?: AreaUnit;
  tone?: SearchBarTone;
  className?: string;
};

/**
 * The hairlines around one answer, and how much of a row it takes.
 *
 * Plain English: the bar has three shapes, and the thin lines between the
 * answers have to follow it. Stacked, each answer has a line above it. Two to
 * a row, the ones in the second column gain a line before them instead. All on
 * one row, only the lines between the columns are left. An odd last answer —
 * Jobs asks three questions — takes the whole width of its row rather than
 * leaving half of it empty.
 *
 * Every measurement here is the BAR's own width, not the window's.
 */
function cellRules(index: number, count: number): string {
  const takesTheWholeRow = index === count - 1 && count % 2 === 1;
  return cn(
    "border-hs-line",
    // Stacked: a line above everything but the first.
    index > 0 && "border-t",
    // Two to a row: the second answer moves up beside the first...
    index === 1 && "@min-[600px]:border-t-0",
    // ...and every answer in the second column gains a line before it.
    index % 2 === 1 && "@min-[600px]:border-s",
    takesTheWholeRow && "@min-[600px]:col-span-2",
    // One row: nothing above anything, a line before all but the first.
    index > 1 && "@min-[960px]:border-t-0",
    index > 0 && "@min-[960px]:border-s",
    takesTheWholeRow && "@min-[960px]:col-span-1",
  );
}

/** Everything the person has typed, read straight off the form. */
function valuesFromForm(form: HTMLFormElement): SearchValues {
  const data = new FormData(form);
  const values: Record<string, string> = {};
  for (const [key, value] of data.entries()) {
    if (typeof value === "string") values[key] = value;
  }
  return values;
}

export function SearchBar({
  mode,
  values,
  currency = DEFAULT_REGION.currency,
  locale = DEFAULT_LOCALE,
  areaUnit = defaultAreaUnit(DEFAULT_REGION.units, "land"),
  tone = "panel",
  className,
}: SearchBarProps) {
  const router = useRouter();
  const shape = searchShape(mode);
  const full = tone === "panel";

  // What the boxes start with, cleaned: a choice that does not exist is
  // dropped rather than shown, so a hand-edited address cannot put a made-up
  // option on the screen.
  const start = React.useMemo(() => readSearchValues(mode, values ?? {}), [mode, values]);

  const summaryId = React.useId();
  const [summary, setSummary] = React.useState(() =>
    searchSentence(mode, start, { currency, locale }),
  );

  const mark = React.useMemo(() => currencyMark(currency, locale), [currency, locale]);

  /** Keep the button's spoken description in step with the boxes. */
  const onFormChange = React.useCallback(
    (event: React.FormEvent<HTMLFormElement>) => {
      setSummary(
        searchSentence(mode, valuesFromForm(event.currentTarget), { currency, locale }),
      );
    },
    [currency, locale, mode],
  );

  /**
   * With the page's own code running we build the address ourselves, so the
   * empty boxes are left out of it. Without it, the browser submits the form
   * in the ordinary way and the results page reads exactly the same names.
   */
  const onSubmit = React.useCallback(
    (event: React.FormEvent<HTMLFormElement>) => {
      const form = event.currentTarget;
      event.preventDefault();
      const query = buildSearchQuery(mode, valuesFromForm(form));
      router.push(href(`/${mode}/search`, { query }));
    },
    [mode, router],
  );

  return (
    <form
      role="search"
      aria-label={shape.label}
      action={href(`/${mode}/search`)}
      method="get"
      onChange={onFormChange}
      onSubmit={onSubmit}
      className={cn(
        // The bar measures ITSELF, not the window. It is the same bar on a
        // mode's home page, where it has the whole page to spread across, and
        // above a page of results in a column half that width — so the
        // question it asks is always "how much room have I got?" and never
        // "how big is the screen?". Every `@min-[…]` below is the width of
        // this form.
        //
        // Measuring itself makes the bar its own painting layer, so the list
        // of place suggestions can no longer float over the whole page from
        // inside it. `hs-z-map` is the lowest raised step on the site's
        // stacking scale: it puts the whole bar, suggestions and all, above
        // ordinary page content and still below the sticky header.
        "@container relative hs-z-map",
        "flex w-full flex-col gap-3",
        className,
      )}
    >
      <div
        className={cn(
          "grid grid-cols-1 rounded-hs-card border border-hs-line bg-hs-surface shadow-hs-rest",
          // Two answers to a row as soon as two will fit side by side.
          "@min-[600px]:grid-cols-2",
          // Every answer on one row once they all fit, with the button taking
          // only the width of its own words. Each mode asks three questions or
          // four; the button is the column on the end either way.
          shape.fields.length === 3
            ? "@min-[960px]:grid-cols-[repeat(3,minmax(0,1fr))_auto]"
            : "@min-[960px]:grid-cols-[repeat(4,minmax(0,1fr))_auto]",
        )}
      >
        {shape.fields.map((field, index) => (
          <SearchCell
            key={field.key}
            className={cn(
              full ? "p-4 @min-[960px]:p-5" : "p-3 @min-[960px]:p-3.5",
              cellRules(index, shape.fields.length),
            )}
          >
            <SearchFieldControl
              field={field}
              start={start}
              showDescription={full}
              mark={mark}
              currency={currency}
              areaUnit={areaUnit}
            />
          </SearchCell>
        ))}

        <div
          className={cn(
            // The button keeps a row to itself until every answer fits on one.
            "flex items-end border-t border-hs-line @min-[600px]:col-span-2",
            "@min-[960px]:col-span-1 @min-[960px]:items-center",
            "@min-[960px]:border-t-0 @min-[960px]:border-s",
            full ? "p-4 @min-[960px]:p-5" : "p-3 @min-[960px]:p-3.5",
          )}
        >
          {/* The browser's own submit button, wearing the shared button look.
              It has to be a submit button: that is what makes the form work
              with no scripting at all. */}
          <Button
            type="submit"
            size={full ? "lg" : "touch"}
            aria-describedby={summaryId}
            className="w-full @min-[960px]:w-auto"
          >
            <SearchIcon data-icon="inline-start" aria-hidden="true" />
            {shape.submitLabel}
          </Button>
          {/* Read out when the button is reached, so somebody listening hears
              what they are about to ask for rather than only the word. */}
          <span id={summaryId} className="sr-only">
            {summary}
          </span>
        </div>
      </div>

      {full ? (
        <p className="max-w-hs-prose text-[13px] leading-[1.45] text-pretty text-hs-muted">
          {shape.note}
        </p>
      ) : null}
    </form>
  );
}

/** One box, chosen by what kind of answer the field asks for. */
function SearchFieldControl({
  field,
  start,
  showDescription,
  mark,
  currency,
  areaUnit,
}: {
  field: SearchField;
  start: SearchValues;
  showDescription: boolean;
  mark: string;
  currency: string;
  areaUnit: AreaUnit;
}) {
  const common = {
    name: field.key,
    label: field.label,
    description: field.description,
    showDescription,
    defaultValue: start[field.key] ?? "",
  };

  switch (field.kind) {
    case "place":
      return <PlaceField {...common} placeholder={field.placeholder} />;

    case "text":
      return <SearchTextField {...common} placeholder={field.placeholder} />;

    case "amount":
      return (
        <SearchAmountField
          {...common}
          placeholder={field.placeholder}
          mark={mark}
          currency={currency}
        />
      );

    case "measure":
      return (
        <SearchMeasureField
          {...common}
          placeholder={field.placeholder}
          unitName={field.unitKey}
          unitValue={start[field.unitKey] || areaUnit}
          units={field.units}
        />
      );

    case "choice":
      return <SearchChoiceField {...common} options={field.options} />;

    case "toggle":
      return <SearchToggleField {...common} options={field.options} />;
  }
}
