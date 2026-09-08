"use client"

import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox"
import { CheckIcon, MinusIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { useFieldGuard } from "@/components/ui/field"

/**
 * A tick box.
 *
 * Plain English:
 *  - The drawing is 20 px, but the area a finger can hit is 44 px. The extra
 *    area is invisible — it is the `after:` line below — so the box stays
 *    small and neat while still passing the touch-size rule.
 *  - Its corner is 6 px: smaller than a button's 12 px, because it is a
 *    smaller object. That is the concentric corner rule.
 *  - Ticked, it fills with the mode colour and the tick is drawn in the one
 *    ink that is guaranteed readable on that colour.
 *  - The half-ticked state (some of a group chosen, not all) shows a dash, so
 *    it is never mistaken for ticked.
 */
function Checkbox({ className, ...props }: CheckboxPrimitive.Root.Props) {
  useFieldGuard("Checkbox")

  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "peer relative flex size-5 shrink-0 items-center justify-center rounded-hs-bar border-2 border-hs-line bg-hs-surface",
        // the invisible 44 px finger target, centred on the drawing
        "after:absolute after:top-1/2 after:left-1/2 after:size-hs-tap after:-translate-x-1/2 after:-translate-y-1/2 after:content-['']",
        "transition-[background-color,border-color,box-shadow] hs-dur-fast ease-hs-out motion-reduce:transition-none",
        "hover:border-hs-accent-2",
        "focus-visible:hs-focus-ring",
        "data-checked:border-hs-accent data-checked:bg-hs-accent data-checked:text-hs-on-accent",
        "data-indeterminate:border-hs-accent data-indeterminate:bg-hs-accent data-indeterminate:text-hs-on-accent",
        "data-disabled:pointer-events-none data-disabled:opacity-50",
        "aria-invalid:border-hs-danger",
        "group-data-disabled/field:opacity-50",
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="grid place-content-center text-current data-unchecked:hidden"
      >
        {props.indeterminate ? (
          <MinusIcon className="size-3.5" strokeWidth={3} />
        ) : (
          <CheckIcon className="size-3.5" strokeWidth={3} />
        )}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
