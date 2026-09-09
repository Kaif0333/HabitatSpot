"use client";

import * as React from "react";
import { MapPinIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { motionTokens } from "@/lib/motion";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useHydrated } from "./Fields";

/**
 * The "where" box — type a few letters, pick a real place.
 *
 * Plain English, because this box carries two promises:
 *
 *  1. **Nothing you type is sent to a stranger.** The suggestions come from
 *     our own address `/api/geocode`, and our server asks the lookup company.
 *     They see the words and one server; they never see who typed them, which
 *     account it was, or which listing was on the screen. That doorway is
 *     `src/server/services/addressLookup.ts` and this box is not allowed to go
 *     round it.
 *
 *  2. **What you typed stays typed.** This is a plain text box that the page
 *     never writes over. On a slow connection the letters go in immediately;
 *     the suggestions catch up whenever they catch up, and an answer that
 *     arrives late for words you have already changed is thrown away rather
 *     than pasted over your typing. If the lookup never answers at all, the
 *     box is still a box: type the area name and search.
 *
 * Before the page's own code is running, and for anyone with scripting
 * switched off, this is exactly that plain text box — it submits with the rest
 * of the form and the results page searches on the words.
 *
 * Keyboard: down and up move through the suggestions, Enter takes the
 * highlighted one, Escape closes the list, and Enter with the list closed
 * searches. The number of suggestions is announced, so somebody who cannot see
 * the list still knows it is there.
 */

/** Our own doorway. Never the lookup company's address. */
const LOOKUP_PATH = "/api/geocode";

/** How many suggestions are worth showing in a bar this size. */
const SUGGESTION_LIMIT = 6;

/** The lookup refuses anything shorter, so we do not even ask. */
const MIN_LETTERS = 2;

/** One place the lookup offered, cut down to what this box needs. */
type Suggestion = {
  label: string;
  latitude: number;
  longitude: number;
};

/**
 * What we know right now. There is deliberately no "asking" state: while a new
 * answer is on its way the last one stays on the screen, because a list that
 * empties itself on every keystroke is harder to use than a list that is a
 * moment out of date.
 */
type LookupState =
  | { status: "idle" }
  | { status: "answered"; places: Suggestion[] }
  | { status: "unavailable" };

/** Read the answer defensively: a missing field means one fewer suggestion. */
function readSuggestions(body: unknown): Suggestion[] {
  if (typeof body !== "object" || body === null) return [];
  const rows = (body as { data?: unknown }).data;
  if (!Array.isArray(rows)) return [];

  const places: Suggestion[] = [];
  for (const row of rows) {
    if (typeof row !== "object" || row === null) continue;
    const { label, latitude, longitude } = row as Record<string, unknown>;
    if (typeof label !== "string" || label === "") continue;
    if (typeof latitude !== "number" || typeof longitude !== "number") continue;
    places.push({ label, latitude, longitude });
  }
  return places.slice(0, SUGGESTION_LIMIT);
}

export type PlaceFieldProps = {
  /** The name this answer takes in the web address. */
  name: string;
  label: string;
  description: string;
  showDescription: boolean;
  defaultValue: string;
  placeholder: string;
  /** The class list the other boxes in the bar wear. */
  className?: string;
};

export function PlaceField({
  name,
  label,
  description,
  showDescription,
  defaultValue,
  placeholder,
  className,
}: PlaceFieldProps) {
  const id = React.useId();
  const listId = `${id}-places`;
  const hintId = `${id}-hint`;

  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const latitudeRef = React.useRef<HTMLInputElement | null>(null);
  const longitudeRef = React.useRef<HTMLInputElement | null>(null);

  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState(-1);
  const [lookup, setLookup] = React.useState<LookupState>({ status: "idle" });
  const [announcement, setAnnouncement] = React.useState("");
  /**
   * Whether the page's own code is running. Until it is, the box is drawn as
   * an ordinary text box with none of the combobox wiring, which is exactly
   * what it behaves like.
   */
  const live = useHydrated();

  /** The words we last asked about, so a late answer can be recognised. */
  const askedRef = React.useRef("");
  const timerRef = React.useRef<number | null>(null);
  const abortRef = React.useRef<AbortController | null>(null);

  const cancelPending = React.useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  React.useEffect(() => cancelPending, [cancelPending]);

  const places = React.useMemo(
    () => (lookup.status === "answered" ? lookup.places : []),
    [lookup],
  );

  /** Ask our own server, once the typing has paused. */
  const ask = React.useCallback((text: string) => {
    const controller = new AbortController();
    abortRef.current = controller;
    askedRef.current = text;

    const search = new URLSearchParams({ q: text, limit: String(SUGGESTION_LIMIT) });
    fetch(`${LOOKUP_PATH}?${search.toString()}`, {
      signal: controller.signal,
      headers: { accept: "application/json" },
    })
      .then((response) => (response.ok ? response.json() : Promise.reject(response.status)))
      .then((body: unknown) => {
        // An answer for words that have since been changed is stale. Dropping
        // it is what keeps a slow connection from rewriting the screen.
        if (askedRef.current !== text) return;
        const found = readSuggestions(body);
        setLookup({ status: "answered", places: found });
        setActive(-1);
        setAnnouncement(
          found.length === 0
            ? "No matching places. Search with the words you typed."
            : `${found.length} ${found.length === 1 ? "place" : "places"} to choose from.`,
        );
      })
      .catch(() => {
        if (controller.signal.aborted || askedRef.current !== text) return;
        setLookup({ status: "unavailable" });
        setAnnouncement("Place suggestions are unavailable. Search with the words you typed.");
      });
  }, []);

  /** A letter was typed. Nothing is written back into the box, ever. */
  const onInput = React.useCallback(
    (event: React.FormEvent<HTMLInputElement>) => {
      const text = event.currentTarget.value.trim();
      // The exact point on the map belonged to a place that was picked from
      // the list. The moment the words change by hand, it no longer does.
      if (latitudeRef.current) latitudeRef.current.value = "";
      if (longitudeRef.current) longitudeRef.current.value = "";

      cancelPending();
      setActive(-1);

      if (text.length < MIN_LETTERS) {
        setLookup({ status: "idle" });
        setOpen(false);
        setAnnouncement("");
        return;
      }

      setOpen(true);
      // The pause before we ask is the slow motion step, so a quick typist
      // makes one request rather than ten.
      const pause = motionTokens().slow * 1000;
      timerRef.current = window.setTimeout(() => ask(text), pause);
    },
    [ask, cancelPending],
  );

  /** Take one suggestion: the words go in the box, the point goes with them. */
  const choose = React.useCallback(
    (place: Suggestion) => {
      if (inputRef.current) inputRef.current.value = place.label;
      if (latitudeRef.current) latitudeRef.current.value = String(place.latitude);
      if (longitudeRef.current) longitudeRef.current.value = String(place.longitude);
      askedRef.current = place.label;
      cancelPending();
      setOpen(false);
      setActive(-1);
      setLookup({ status: "idle" });
      setAnnouncement(`${place.label} chosen.`);
      inputRef.current?.focus();
    },
    [cancelPending],
  );

  const onKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Escape") {
        if (!open) return;
        event.preventDefault();
        setOpen(false);
        setActive(-1);
        return;
      }

      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        if (places.length === 0) return;
        event.preventDefault();
        setOpen(true);
        const step = event.key === "ArrowDown" ? 1 : -1;
        setActive((current) => {
          const next = current + step;
          if (next < 0) return places.length - 1;
          if (next >= places.length) return 0;
          return next;
        });
        return;
      }

      if (event.key === "Enter") {
        // Enter on a highlighted suggestion takes it. Enter with nothing
        // highlighted submits the form, which is what a person expects.
        const picked = open ? places[active] : undefined;
        if (picked) {
          event.preventDefault();
          choose(picked);
        }
      }
    },
    [active, choose, open, places],
  );

  const showList = live && open && (places.length > 0 || lookup.status === "unavailable");

  return (
    <Field className={className}>
      {/* `Field` joins the label and the help line to the box itself, so no
          identifiers are matched up by hand here. */}
      <FieldLabel>{label}</FieldLabel>

      <div
        className="relative"
        onBlur={(event) => {
          // Leaving the box altogether closes the list; moving between the box
          // and its own suggestions does not.
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setOpen(false);
            setActive(-1);
          }
        }}
      >
        <div className="flex items-center gap-2">
          <MapPinIcon aria-hidden="true" className="size-4 shrink-0 text-hs-muted" />
          <Input
            ref={inputRef}
            name={name}
            type="text"
            defaultValue={defaultValue}
            placeholder={placeholder}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
            maxLength={120}
            aria-describedby={hintId}
            {...(live
              ? {
                  role: "combobox" as const,
                  "aria-expanded": showList,
                  "aria-controls": listId,
                  "aria-autocomplete": "list" as const,
                  "aria-activedescendant":
                    active >= 0 && places[active] ? `${listId}-${active}` : undefined,
                }
              : {})}
            onInput={live ? onInput : undefined}
            onKeyDown={live ? onKeyDown : undefined}
            className="border-transparent bg-transparent ps-0 pe-0 shadow-none hover:border-transparent focus-visible:border-transparent"
          />
        </div>

        {/* The exact point, filled in only when a place is taken from the list.
            It is drawn only once the page's own code is running, so a search
            made without scripting carries the words and nothing more. */}
        {live ? (
          <>
            <input ref={latitudeRef} type="hidden" name="lat" defaultValue="" />
            <input ref={longitudeRef} type="hidden" name="lon" defaultValue="" />
          </>
        ) : null}

        {showList ? (
          <ul
            id={listId}
            role="listbox"
            aria-label={`Suggested places for ${label.toLowerCase()}`}
            className={cn(
              "absolute inset-x-0 top-full mt-2 hs-z-dialog max-h-72 overflow-y-auto overscroll-contain",
              "rounded-hs-control border border-hs-line bg-hs-surface p-1.5 shadow-hs-float",
            )}
          >
            {lookup.status === "unavailable" ? (
              <li className="px-2.5 py-3 text-[14px] leading-snug text-hs-muted">
                Place suggestions are unavailable just now. Type the area name and search — it
                still works.
              </li>
            ) : (
              places.map((place, index) => (
                <li
                  key={`${place.label}-${place.latitude}-${place.longitude}`}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={index === active}
                  // The pointer must not take focus off the box before the
                  // choice registers, or the list would close underneath it.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(place)}
                  onMouseEnter={() => setActive(index)}
                  className={cn(
                    "flex min-h-hs-tap cursor-pointer items-center rounded-hs-bar px-2.5 py-2",
                    "text-[15px] leading-snug text-hs-ink",
                    "transition-colors hs-dur-fast ease-hs-out motion-reduce:transition-none",
                    index === active && "bg-hs-accent-soft text-hs-accent-ink",
                  )}
                >
                  {place.label}
                </li>
              ))
            )}
          </ul>
        ) : null}
      </div>

      <FieldDescription id={hintId} className={showDescription ? undefined : "sr-only"}>
        {description}
      </FieldDescription>

      {/* Said quietly, so somebody listening to the page hears how many
          suggestions arrived without the list stealing their place. */}
      <span aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </Field>
  );
}
