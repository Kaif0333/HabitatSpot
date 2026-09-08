"use client"

import * as React from "react"
import { Field as FieldPrimitive } from "@base-ui/react/field"

import { cn } from "@/lib/utils"
import { useFieldGuard } from "@/components/ui/field"

/**
 * A multi-line text box: the listing description, the message to an owner, the
 * report form.
 *
 * Plain English: same corner, same line colour, same focus ring and the same
 * 16 px text as the single-line box, so a form reads as one thing. It grows
 * with what is typed rather than scrolling inside itself, and it can only be
 * dragged taller — never wider, which would push the page sideways.
 *
 * It is rendered through the field's own control part, which is what joins it
 * to its label and its error message without anyone matching up an `id`.
 */
function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  useFieldGuard("Textarea")

  return (
    <FieldPrimitive.Control
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-28 w-full resize-y rounded-hs-control border border-hs-line bg-hs-surface px-3.5 py-3",
        "text-[16px] leading-[1.6] text-hs-ink shadow-hs-rest",
        "placeholder:text-hs-muted",
        "transition-[border-color,box-shadow,background-color] hs-dur-fast ease-hs-out motion-reduce:transition-none",
        "hover:border-hs-accent-2",
        "focus-visible:border-hs-accent focus-visible:hs-focus-ring",
        "disabled:pointer-events-none disabled:border-hs-line disabled:bg-hs-ground-2 disabled:text-hs-muted disabled:shadow-none",
        "aria-invalid:border-hs-danger data-invalid:border-hs-danger",
        className
      )}
      render={<textarea {...props} />}
    />
  )
}

export { Textarea }
