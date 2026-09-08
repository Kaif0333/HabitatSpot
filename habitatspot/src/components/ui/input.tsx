"use client"

import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { cn } from "@/lib/utils"
import { useFieldGuard } from "@/components/ui/field"

/**
 * A single-line text box.
 *
 * Plain English:
 *  - It is 44 px tall, the same as a button, so a thumb can hit it.
 *  - The text inside is 16 px and stays 16 px on a computer as well as a
 *    phone. Below 16 px, a phone zooms the page in the moment someone taps the
 *    box, and the page never zooms back out.
 *  - The corner is the one control corner, 12 px.
 *  - Keyboard focus is the same ring as every other control on the site.
 *  - It must sit inside a <Field>, which joins it to its label and its error.
 */
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  useFieldGuard("Input")

  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "flex h-hs-tap w-full min-w-0 rounded-hs-control border border-hs-line bg-hs-surface px-3.5",
        "text-[16px] leading-none text-hs-ink shadow-hs-rest",
        "placeholder:text-hs-muted",
        "transition-[border-color,box-shadow,background-color] hs-dur-fast ease-hs-out motion-reduce:transition-none",
        "hover:border-hs-accent-2",
        "focus-visible:border-hs-accent focus-visible:hs-focus-ring",
        "disabled:pointer-events-none disabled:border-hs-line disabled:bg-hs-ground-2 disabled:text-hs-muted disabled:shadow-none",
        "aria-invalid:border-hs-danger data-invalid:border-hs-danger",
        // the "choose a file" button a file input draws for itself
        "file:me-3 file:inline-flex file:h-8 file:cursor-pointer file:items-center file:rounded-hs-bar file:border-0 file:bg-hs-ground-2 file:px-3 file:text-[14px] file:font-medium file:text-hs-ink",
        className
      )}
      {...props}
    />
  )
}

export { Input }
