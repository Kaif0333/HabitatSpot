"use client";

import * as React from "react";
import { ChevronDownIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  Field,
  FieldDescription,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { SearchOption } from "./shapes";

/**
 * The individual boxes the search bar is made of.
 *
 * Three ideas run through every one of them.
 *
 * 1. **It works before the browser has finished loading, and without any
 *    scripting at all.** The search bar is a real form that submits to
 *    `/stay/search`. So every box here is a real form control first — a text
 *    box, a select, a set of radio buttons — and only becomes the nicer
 *    version once the page's own code is running. On a slow phone, or with
 *    scripting switched off, a person can still type, choose and search.
 *
 * 2. **Every control is wrapped in a `Field`.** That is what joins a box to
 *    its label and its help line, so somebody hearing the page read aloud gets
 *    the same information as somebody looking at it. The help line is always
 *    in the page; on the slim bar it is there for the screen reader only.
 *
 * 3. **Inside the bar the controls drop their own outline.** The bar itself is
 *    the box, and hairlines separate one answer from the next. The keyboard
 *    focus ring is untouched, so it is still obvious where you are.
 */

/**
 * True once the page's own code is running in a browser.
 *
 * The first drawing in the browser has to match the one the server sent, or
 * the page would be rebuilt from scratch. So this answers "no" on the server
 * and "yes" in the browser, and React does the swap itself. Nothing to
 * subscribe to: the answer changes exactly once, at that moment.
 */
const neverChanges = () => () => {};
const onTheServer = () => false;
const inTheBrowser = () => true;

export function useHydrated(): boolean {
  return React.useSyncExternalStore(neverChanges, inTheBrowser, onTheServer);
}

/** The look every control inside the bar shares: no box of its own. */
const BARE =
  "border-transparent bg-transparent ps-0 pe-0 shadow-none hover:border-transparent focus-visible:border-transparent";

/** One answer's slot in the bar. */
export function SearchCell({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn("flex min-w-0 flex-1 flex-col", className)}>{children}</div>;
}

/**
 * The help line under a box. On the full-size bar it is on the screen; on the
 * slim bar it is read aloud but not drawn, so a screen reader never loses the
 * explanation just because the bar got shorter.
 */
function Hint({
  children,
  shown,
  id,
}: {
  children: React.ReactNode;
  shown: boolean;
  /**
   * Named out loud rather than left to the wrapper, because the wrapper joins
   * the help line to the control from the browser — and this bar has to make
   * sense in the page the server sent, before any of that has happened.
   */
  id: string;
}) {
  return (
    <FieldDescription id={id} className={shown ? undefined : "sr-only"}>
      {children}
    </FieldDescription>
  );
}

type CommonProps = {
  name: string;
  label: string;
  description: string;
  /** Whether the help line is drawn as well as read aloud. */
  showDescription: boolean;
  defaultValue: string;
};

/* ------------------------------------------------------------------------ */
/* Plain words: a job title, a keyword                                       */
/* ------------------------------------------------------------------------ */

export function SearchTextField({
  name,
  label,
  description,
  showDescription,
  defaultValue,
  placeholder,
}: CommonProps & { placeholder: string }) {
  const hintId = `${React.useId()}-hint`;
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <Input
        name={name}
        type="text"
        defaultValue={defaultValue}
        placeholder={placeholder}
        autoComplete="off"
        enterKeyHint="search"
        maxLength={120}
        aria-describedby={hintId}
        className={BARE}
      />
      <Hint id={hintId} shown={showDescription}>
        {description}
      </Hint>
    </Field>
  );
}

/* ------------------------------------------------------------------------ */
/* An amount of money                                                        */
/* ------------------------------------------------------------------------ */

export function SearchAmountField({
  name,
  label,
  description,
  showDescription,
  defaultValue,
  placeholder,
  mark,
  currency,
}: CommonProps & {
  placeholder: string;
  /** The currency mark drawn inside the box: ₹, £, €. */
  mark: string;
  /** The three-letter code, so the help line can say which currency it is. */
  currency: string;
}) {
  const hintId = `${React.useId()}-hint`;
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <div className="flex items-center gap-1.5">
        {mark ? (
          <span
            aria-hidden="true"
            className="shrink-0 font-mono text-[16px] leading-none text-hs-muted"
          >
            {mark}
          </span>
        ) : null}
        <Input
          name={name}
          type="text"
          inputMode="numeric"
          // Digits, a decimal point and the grouping marks people paste in.
          pattern="[0-9.,\s]*"
          defaultValue={defaultValue}
          placeholder={placeholder}
          autoComplete="off"
          enterKeyHint="search"
          maxLength={16}
          aria-describedby={hintId}
          className={cn(BARE, "font-mono tabular-nums")}
        />
      </div>
      <Hint id={hintId} shown={showDescription}>
        {`${description} Figures are in ${currency}.`}
      </Hint>
    </Field>
  );
}

/* ------------------------------------------------------------------------ */
/* A size, with the unit beside it                                           */
/* ------------------------------------------------------------------------ */

export function SearchMeasureField({
  name,
  label,
  description,
  showDescription,
  defaultValue,
  placeholder,
  unitName,
  unitValue,
  units,
}: CommonProps & {
  placeholder: string;
  unitName: string;
  unitValue: string;
  units: readonly SearchOption[];
}) {
  const hintId = `${React.useId()}-hint`;
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <div className="flex items-center gap-2">
        <Input
          name={name}
          type="text"
          inputMode="numeric"
          pattern="[0-9.,\s]*"
          defaultValue={defaultValue}
          placeholder={placeholder}
          autoComplete="off"
          enterKeyHint="search"
          maxLength={16}
          aria-describedby={hintId}
          className={cn(BARE, "font-mono tabular-nums")}
        />
        <UnitSelect name={unitName} value={unitValue} options={units} />
      </div>
      <Hint id={hintId} shown={showDescription}>
        {description}
      </Hint>
    </Field>
  );
}

/**
 * The unit beside a size.
 *
 * It is the browser's own select on purpose: it is three words wide, it must
 * work with no scripting, and a phone draws its own wheel for it, which is
 * quicker than anything we would build.
 */
function UnitSelect({
  name,
  value,
  options,
}: {
  name: string;
  value: string;
  options: readonly SearchOption[];
}) {
  const id = React.useId();
  return (
    <span className="relative shrink-0">
      <label htmlFor={id} className="sr-only">
        Unit this size is measured in
      </label>
      <select
        id={id}
        name={name}
        defaultValue={value}
        className={cn(
          "h-hs-tap appearance-none rounded-hs-control bg-hs-ground-2 ps-3 pe-8",
          "text-[15px] text-hs-ink outline-none",
          "transition-[background-color,color] hs-dur-fast ease-hs-out motion-reduce:transition-none",
          "hover:bg-hs-accent-soft hover:text-hs-accent-ink",
          "focus-visible:hs-focus-ring",
        )}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDownIcon
        aria-hidden="true"
        className="pointer-events-none absolute end-2.5 top-1/2 size-4 -translate-y-1/2 text-hs-muted"
      />
    </span>
  );
}

/* ------------------------------------------------------------------------ */
/* One from a short list                                                     */
/* ------------------------------------------------------------------------ */

/**
 * A choice from a list.
 *
 * Before the page's code is running — and for anyone who has scripting
 * switched off — this is the browser's own select, styled to match everything
 * around it. Once the code is running it becomes our own select, which reads
 * its list aloud properly and marks the chosen row with a tick.
 *
 * Either way the answer travels in the address under the same name, so the
 * search behaves identically.
 */
export function SearchChoiceField({
  name,
  label,
  description,
  showDescription,
  defaultValue,
  options,
}: CommonProps & { options: readonly SearchOption[] }) {
  const hydrated = useHydrated();
  const id = React.useId();
  const controlId = `${id}-control`;
  const hintId = `${id}-hint`;

  const items = React.useMemo(
    () => options.map((option) => ({ value: option.value, label: option.label })),
    [options],
  );

  if (hydrated) {
    // Our own select. `Field` joins up the label and the help line itself, so
    // nothing has to be spelled out by hand here.
    return (
      <Field>
        <FieldLabel>{label}</FieldLabel>
        <Select name={name} defaultValue={defaultValue} items={items}>
          <SelectTrigger aria-describedby={hintId} className={BARE}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <Hint id={hintId} shown={showDescription}>
          {description}
        </Hint>
      </Field>
    );
  }

  return (
    <Field>
      <FieldLabel htmlFor={controlId}>{label}</FieldLabel>
      <span className="relative block">
        <select
          id={controlId}
          name={name}
          defaultValue={defaultValue}
          aria-describedby={hintId}
          className={cn(
            "h-hs-tap w-full appearance-none rounded-hs-control bg-transparent ps-0 pe-7",
            "text-[16px] text-hs-ink outline-none",
            "focus-visible:hs-focus-ring",
          )}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDownIcon
          aria-hidden="true"
          className="pointer-events-none absolute end-1 top-1/2 size-4 -translate-y-1/2 text-hs-muted"
        />
      </span>
      <Hint shown={showDescription} id={hintId}>
        {description}
      </Hint>
    </Field>
  );
}

/* ------------------------------------------------------------------------ */
/* One from two                                                              */
/* ------------------------------------------------------------------------ */

/**
 * Two options side by side — by the month or by the night.
 *
 * These are real radio buttons with the circle hidden, so the browser gives us
 * everything for nothing: arrow keys move between them, a screen reader
 * announces the group and the position in it, and with no scripting at all the
 * chosen one still travels in the address. The panel that marks the chosen
 * side is a change of background, which is why it needs no animation code.
 */
export function SearchToggleField({
  name,
  label,
  description,
  showDescription,
  defaultValue,
  options,
}: CommonProps & { options: readonly SearchOption[] }) {
  const id = React.useId();
  const hintId = `${id}-hint`;
  const legendId = `${id}-legend`;

  return (
    <FieldSet className="gap-2">
      <FieldLegend id={legendId} variant="label">
        {label}
      </FieldLegend>
      {/* The group is named here rather than left to the wrapper, so the name
          is in the page the server sent — that is, with no scripting at all. */}
      <div
        role="radiogroup"
        aria-labelledby={legendId}
        aria-describedby={hintId}
        className="flex w-full items-stretch gap-1 rounded-hs-pill bg-hs-ground-2 p-1"
      >
        {options.map((option) => (
          <label key={option.value} className="relative flex min-w-0 flex-1 cursor-pointer">
            <input
              type="radio"
              name={name}
              value={option.value}
              defaultChecked={option.value === defaultValue}
              aria-describedby={hintId}
              className="peer sr-only"
            />
            <span
              className={cn(
                "flex h-hs-tap w-full items-center justify-center rounded-hs-pill px-2 whitespace-nowrap",
                "text-[14px] leading-none font-medium text-hs-ink-2 select-none",
                "transition-[background-color,color,box-shadow] hs-dur-fast ease-hs-out",
                "motion-reduce:transition-none",
                "peer-hover:text-hs-ink",
                "peer-checked:bg-hs-surface peer-checked:text-hs-ink peer-checked:shadow-hs-rest",
                "peer-focus-visible:hs-focus-ring",
              )}
            >
              {option.label}
            </span>
          </label>
        ))}
      </div>
      <p
        id={hintId}
        className={cn(
          "text-[13px] leading-[1.45] font-normal text-pretty text-hs-muted",
          showDescription ? undefined : "sr-only",
        )}
      >
        {description}
      </p>
    </FieldSet>
  );
}
