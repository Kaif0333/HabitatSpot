"use client"

import * as React from "react"
import { HeartIcon, PlusIcon, SearchIcon, Share2Icon, Trash2Icon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"

type Mode = "stay" | "buy" | "jobs"

const MODES: readonly { id: Mode; label: string; story: string }[] = [
  { id: "stay", label: "Stay", story: "warm morning light" },
  { id: "buy", label: "Buy", story: "grounded earth" },
  { id: "jobs", label: "Jobs", story: "electric, never dark" },
]

const VARIANTS = [
  "default",
  "tonal",
  "outline",
  "secondary",
  "ghost",
  "destructive",
  "link",
] as const

const SIZES = ["xs", "sm", "default", "touch", "lg"] as const

/** Handed to the select as well as drawn in it, so the closed control shows
 *  the words rather than the stored value. */
const CLASSIFICATIONS = [
  { value: "residential", label: "Residential plot" },
  { value: "agricultural", label: "Agricultural land" },
  { value: "commercial", label: "Commercial plot" },
  { value: "industrial", label: "Industrial land" },
]

/** A titled block inside a panel. */
function Row({
  title,
  hint,
  children,
}: {
  title: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <h3 className="text-[13px] font-semibold tracking-[0.06em] text-hs-ink-2 uppercase">
          {title}
        </h3>
        {hint ? (
          <p className="text-[12px] leading-[1.45] text-pretty text-hs-muted">{hint}</p>
        ) : null}
      </div>
      {children}
    </section>
  )
}

/**
 * One mode in one theme. Everything inside asks for a design setting by name,
 * so a control that came out looking like the library it was copied from would
 * be obvious here.
 */
function Panel({ mode, dark }: { mode: (typeof MODES)[number]; dark: boolean }) {
  // The open select panel is normally drawn at the very end of the page, which
  // would put it outside this mode. Handing it this box keeps it inside, so
  // the open list can be reviewed in all six colour combinations.
  const portal = React.useRef<HTMLDivElement | null>(null)

  return (
    <div
      data-mode={mode.id}
      className={
        (dark ? "dark " : "") +
        // Deliberately not clipped: an open select panel is drawn inside this
        // box, and clipping would cut it off.
        "relative rounded-hs-card border border-hs-line bg-hs-ground"
      }
    >
      <header className="flex items-baseline justify-between gap-3 rounded-t-hs-card border-b border-hs-line bg-hs-surface px-5 py-4">
        <h2 className="hs-display text-[22px] leading-tight font-semibold text-hs-ink">
          {mode.label}
          <span className="ms-2 text-[13px] font-normal text-hs-muted">{mode.story}</span>
        </h2>
        <span className="rounded-hs-pill bg-hs-ground-2 px-3 py-1 font-mono text-[11px] text-hs-ink-2">
          {dark ? "dark" : "light"}
        </span>
      </header>

      <div className="flex flex-col gap-7 p-5">
        <Row
          title="Button · variants"
          hint="Every one is on the touch size here. Hold the pointer over a filled one: it rises 1 px and brightens. Nothing on this site darkens on hover."
        >
          <div className="flex flex-wrap items-center gap-3">
            {VARIANTS.map((variant) => (
              <Button key={variant} variant={variant} size="touch">
                {variant === "default" ? "Message the owner" : null}
                {variant === "tonal" ? "Save" : null}
                {variant === "outline" ? "Filters" : null}
                {variant === "secondary" ? "Cancel" : null}
                {variant === "ghost" ? "Skip" : null}
                {variant === "destructive" ? "Delete listing" : null}
                {variant === "link" ? "How pricing works" : null}
              </Button>
            ))}
          </div>
        </Row>

        <Row
          title="Button · sizes"
          hint="28, 36, 40, 44 and 52 px tall. Everything a thumb has to hit uses 44. The small two are for dense admin tables only."
        >
          <div className="flex flex-wrap items-center gap-3">
            {SIZES.map((size) => (
              <Button key={size} size={size} variant="outline">
                <SearchIcon data-icon="inline-start" />
                {size}
              </Button>
            ))}
          </div>
        </Row>

        <Row
          title="Button · icon only, and the 44 px rule"
          hint="The dashed square is 44 x 44 px. The small buttons are drawn smaller than it, but the area a finger can hit still fills it — that pad is invisible and does not change the layout. Every icon button also carries a spoken name."
        >
          <div className="flex flex-wrap items-center gap-4">
            <div className="grid place-items-center rounded-hs-control border border-dashed border-hs-accent-2 hs-tap">
              <Button size="icon-xs" variant="ghost" aria-label="Save this listing">
                <HeartIcon />
              </Button>
            </div>
            <div className="grid place-items-center rounded-hs-control border border-dashed border-hs-accent-2 hs-tap">
              <Button size="icon-sm" variant="outline" aria-label="Share this listing">
                <Share2Icon />
              </Button>
            </div>
            <Button size="icon" variant="tonal" aria-label="Add a photo">
              <PlusIcon />
            </Button>
            <Button size="icon-touch" variant="destructive" aria-label="Remove this photo">
              <Trash2Icon />
            </Button>
            <Button size="touch" disabled>
              Disabled
            </Button>
          </div>
        </Row>

        <Separator />

        <Row
          title="Form controls"
          hint="Every control below sits inside a Field, which is what joins it to its label, its help line and its error. A control dropped on a page without one refuses to render while the site is being built."
        >
          <FieldGroup>
            <Field>
              <FieldLabel>Rent for the first month</FieldLabel>
              <Input inputMode="numeric" placeholder="0" defaultValue="18,000" />
              <FieldDescription>
                All in: rent, deposit and any one-off charges. Seekers compare on this number.
              </FieldDescription>
            </Field>

            <Field>
              <FieldLabel nativeLabel={false}>How the land is classified</FieldLabel>
              <Select defaultValue="residential" items={CLASSIFICATIONS}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a classification" />
                </SelectTrigger>
                <SelectContent container={portal}>
                  <SelectGroup>
                    <SelectLabel>Owner-declared</SelectLabel>
                    {CLASSIFICATIONS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <FieldDescription>
                Owner-declared. We show what the owner says, and we say who said it.
              </FieldDescription>
            </Field>

            <Field>
              <FieldLabel>What is it like to live here?</FieldLabel>
              <Textarea
                rows={3}
                placeholder="The morning light, the walk to the market, what the neighbours are like."
                defaultValue=""
              />
              <FieldDescription>
                Write it as you would tell a friend. No phone numbers or addresses — the chat
                handles those.
              </FieldDescription>
            </Field>

            <Field invalid>
              <FieldLabel>Move-in date</FieldLabel>
              <Input placeholder="31 / 02 / 2026" defaultValue="31 / 02 / 2026" />
              <FieldError match>
                February has no 31st. Pick a date from the calendar.
              </FieldError>
            </Field>

            <Field disabled>
              <FieldLabel>Deposit</FieldLabel>
              <Input placeholder="Not asked for on monthly stays" />
              <FieldDescription>
                Switched off because this listing is priced by the night.
              </FieldDescription>
            </Field>
          </FieldGroup>
        </Row>

        <Row
          title="Switch and tick box"
          hint="A switch acts the moment it moves. A tick box waits for a Save. Both are drawn small and both are 44 px to a finger."
        >
          <FieldGroup>
            <Field orientation="horizontal">
              <Switch defaultChecked />
              <FieldContent>
                <FieldLabel>Direct Owner Only</FieldLabel>
                <FieldDescription>
                  On by default. Turn it off and agent-posted listings appear as well.
                </FieldDescription>
              </FieldContent>
            </Field>

            <Field orientation="horizontal">
              <Checkbox defaultChecked />
              <FieldContent>
                <FieldLabel>Bills included in the rent</FieldLabel>
                <FieldDescription>Owner-declared. Water and electricity.</FieldDescription>
              </FieldContent>
            </Field>

            <FieldSeparator>or</FieldSeparator>

            <FieldSet>
              <FieldLegend>Tell me about</FieldLegend>
              <FieldGroup>
                <Field orientation="horizontal">
                  <Checkbox defaultChecked />
                  <FieldLabel>A reply to one of my enquiries</FieldLabel>
                </Field>
                <Field orientation="horizontal">
                  <Checkbox />
                  <FieldLabel>New places in the areas I follow</FieldLabel>
                </Field>
              </FieldGroup>
            </FieldSet>
          </FieldGroup>
        </Row>

        <Row
          title="A field used as a choosable card"
          hint="A whole choice drawn as a card. Chosen, it takes the soft accent wash and an accent edge — the same treatment a chosen filter chip gets, so “chosen” looks the same everywhere."
        >
          <div className="flex flex-col gap-3 sm:flex-row">
            <Field orientation="horizontal" variant="card">
              <Checkbox defaultChecked />
              <FieldContent>
                <FieldLabel>Monthly</FieldLabel>
                <FieldDescription>One month or longer.</FieldDescription>
              </FieldContent>
            </Field>
            <Field orientation="horizontal" variant="card">
              <Checkbox />
              <FieldContent>
                <FieldLabel>Nightly</FieldLabel>
                <FieldDescription>A night to a few weeks.</FieldDescription>
              </FieldContent>
            </Field>
          </div>
        </Row>
      </div>

      {/* Where this panel's open select list is drawn. */}
      <div ref={portal} />
    </div>
  )
}

export function PrimitivesSheet() {
  return (
    <main className="mx-auto max-w-hs-wide px-hs-gutter py-hs-section">
      <header className="max-w-hs-prose">
        <p className="font-mono text-[12px] tracking-[0.08em] text-hs-muted uppercase">
          Development only
        </p>
        <h1 className="hs-display mt-2 text-[40px] leading-[1.02] font-bold text-hs-ink md:text-[56px]">
          The primitive sheet
        </h1>
        <p className="mt-4 text-[18px] leading-relaxed text-pretty text-hs-ink-2">
          A primitive is the smallest reusable piece of interface: a button, a text box, a tick
          box. They are copied in from a public library for the keyboard and screen-reader
          behaviour we would otherwise get wrong, and then restyled with our own settings until
          nothing of where they came from is left. This page is where that is checked, in all
          three modes and in both the light and the dark theme.
        </p>
        <ul className="mt-4 flex flex-col gap-1.5 text-[15px] text-hs-muted">
          <li>
            <strong className="font-semibold text-hs-ink-2">One corner.</strong> Every button,
            box and open panel is 12 px. Cards are 24, photos 16, small bars 6.
          </li>
          <li>
            <strong className="font-semibold text-hs-ink-2">One focus ring.</strong> Press Tab
            through a panel: the ring must look identical on every control, in all six panels.
          </li>
          <li>
            <strong className="font-semibold text-hs-ink-2">44 px to a finger.</strong> Some
            controls are drawn smaller. None is smaller to touch.
          </li>
          <li>
            <strong className="font-semibold text-hs-ink-2">Filled things brighten.</strong> A
            coloured fill lifts and brightens under the pointer. Nothing darkens.
          </li>
          <li>
            <strong className="font-semibold text-hs-ink-2">Errors are never colour alone.</strong>{" "}
            An error carries an icon and a sentence that says what to do next.
          </li>
        </ul>
      </header>

      <div className="mt-hs-section flex flex-col gap-hs-section">
        {MODES.map((mode) => (
          <div key={mode.id} className="grid gap-6 lg:grid-cols-2">
            <Panel mode={mode} dark={false} />
            <Panel mode={mode} dark />
          </div>
        ))}
      </div>
    </main>
  )
}
