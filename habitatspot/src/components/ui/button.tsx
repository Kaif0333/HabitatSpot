import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

/**
 * The HabitatSpot button.
 *
 * Plain English, because a founder may read this:
 *
 *  - Every button is at least 44 pixels tall to the finger, even when the
 *    drawing inside it is smaller. The invisible pad is the `after:` line in
 *    the shared class list; it grows the tappable area without changing how
 *    the button looks. That is the 44 px rule from the accessibility spec.
 *  - The corner is the one control corner, 12 px (`rounded-hs-control`), so a
 *    button, an input and a select all agree. The card corner (24) and the
 *    photo corner (16) stay larger, which is the concentric rule.
 *  - Keyboard focus is one ring on every control on the site
 *    (`focus-visible:hs-focus-ring`) — 3 px in the mode's readable accent,
 *    2 px clear of the control.
 *  - A coloured fill LIFTS and BRIGHTENS when the pointer is over it. It never
 *    darkens. That rule is in AGENTS.md and it holds for every filled variant
 *    below, in the light theme and the dark one.
 *  - Colour only ever arrives through an `hs-*` class. There is not one typed
 *    colour value or typed millisecond in this file.
 */

const buttonVariants = cva(
  [
    // shape and layout
    "group/button relative isolate inline-flex shrink-0 items-center justify-center",
    "rounded-hs-control border border-transparent bg-clip-padding",
    "font-medium whitespace-nowrap select-none",
    // The invisible 44 px touch pad. It only ever ADDS area: a wide button
    // keeps its own width and simply gains height to the finger.
    "after:absolute after:top-1/2 after:left-1/2 after:h-hs-tap after:w-full after:min-w-hs-tap",
    "after:-translate-x-1/2 after:-translate-y-1/2 after:content-['']",
    // one speed, one easing, and nothing sequenced
    "transition-[transform,box-shadow,background-color,border-color,color,filter] hs-dur-fast ease-hs-out",
    "motion-reduce:transition-none",
    // pressed: the button settles back onto the page
    "active:translate-y-px active:shadow-none",
    // keyboard focus: the single site-wide ring
    "focus-visible:hs-focus-ring",
    // states
    "disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none",
    "aria-invalid:border-hs-danger",
    // icons never stretch and never catch the pointer
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[1.15em]",
  ],
  {
    variants: {
      variant: {
        /** The one primary action on a screen: a solid fill in the mode colour. */
        default:
          "bg-hs-accent text-hs-on-accent shadow-hs-rest hover:-translate-y-px hover:brightness-[1.06] hover:shadow-hs-lift motion-reduce:hover:translate-y-0",
        /** Second-string action: the soft accent wash with accent ink on it. */
        tonal:
          "bg-hs-accent-soft text-hs-accent-ink hover:-translate-y-px hover:brightness-[1.04] hover:shadow-hs-lift motion-reduce:hover:translate-y-0",
        /** A bordered control that sits on the page surface. */
        outline:
          "border-hs-line bg-hs-surface text-hs-ink shadow-hs-rest hover:-translate-y-px hover:border-hs-accent hover:text-hs-accent-ink hover:shadow-hs-lift motion-reduce:hover:translate-y-0",
        /** Neutral fill: dialogs' "Cancel", filter resets. */
        secondary:
          "bg-hs-ground-2 text-hs-ink hover:-translate-y-px hover:brightness-[1.03] hover:shadow-hs-rest motion-reduce:hover:translate-y-0",
        /** The quiet one: no fill until the pointer is on it, and it never lifts. */
        ghost: "text-hs-ink-2 hover:bg-hs-ground-2 hover:text-hs-ink",
        /** Delete, remove, report. Warm danger, never the cold library red. */
        destructive:
          "bg-hs-danger-soft text-hs-danger-ink hover:-translate-y-px hover:brightness-[1.04] hover:shadow-hs-lift motion-reduce:hover:translate-y-0",
        /** A button that reads as a piece of text. */
        link: "text-hs-accent-ink underline-offset-4 hover:underline",
      },
      size: {
        /** 28 px — table rows and dense admin tools only. */
        xs: "h-7 gap-1 px-2.5 text-[13px]",
        /** 36 px — inside a filter bar or a card. */
        sm: "h-9 gap-1.5 px-3.5 text-[14px]",
        /** 40 px — the everyday desktop button. */
        default: "h-10 gap-2 px-4 text-[15px]",
        /** 44 px — every primary action, and everything on a phone. */
        touch: "h-hs-tap gap-2 px-5 text-[15px]",
        /** 52 px — one per screen at most: the hero call to action. */
        lg: "h-13 gap-2.5 px-6 text-[16px]",
        /** Icon-only. The drawing is small; the finger target is still 44 px. */
        "icon-xs": "size-7",
        "icon-sm": "size-9",
        icon: "size-10",
        "icon-touch": "size-hs-tap",
      },
    },
    compoundVariants: [
      // An icon sitting beside a word needs a little less padding on its side,
      // or the button looks lopsided. `data-icon` is set on the icon itself.
      {
        size: ["sm", "default", "touch", "lg"],
        class:
          "has-data-[icon=inline-start]:ps-3 has-data-[icon=inline-end]:pe-3",
      },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  render,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      // Plain English: a button standing inside a form has to be able to say
      // that pressing it SUBMITS the form — that is what makes a search work
      // with no scripting at all. The primitive underneath writes
      // `type="button"` on every button it draws, so when a caller asks for a
      // different type we hand the primitive the finished element with that
      // type already on it. The element a caller supplies is the last word
      // when the two are merged, so `type="submit"` always reaches the page.
      // A caller that supplies its own element — a link, say — keeps it.
      render={render ?? (props.type ? <button type={props.type} /> : undefined)}
      {...props}
    />
  )
}

export { Button, buttonVariants }
