"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * A plain label, for the few places outside a form that need one — a chart
 * key, a table column heading, a group of chips.
 *
 * Inside a form, use `FieldLabel` instead: that one joins itself to its
 * control automatically, and this one does not.
 */
function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn(
        "flex items-center gap-2 text-[14px] leading-snug font-medium text-hs-ink select-none",
        "group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50",
        "peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}

export { Label }
