"use client"

import { Switch as SwitchPrimitive } from "@base-ui/react/switch"

import { cn } from "@/lib/utils"
import { useFieldGuard } from "@/components/ui/field"

/**
 * A switch: something that takes effect the moment it is moved, such as
 * "Direct Owner Only" or an email notification.
 *
 * Plain English:
 *  - The track is 48 x 28 px with a 24 px knob, and the whole control carries
 *    an invisible 44 px finger target, so it works on a phone.
 *  - On, the track fills with the mode colour. Off, it is the page's neutral
 *    tone with a hairline — never a grey borrowed from somewhere else.
 *  - Only the knob moves, and only sideways. With "reduce motion" turned on it
 *    simply appears at the other end instead of sliding.
 *  - Use a switch only for something that acts at once. Anything that waits
 *    for a Save button is a tick box.
 */
function Switch({
  className,
  size = "default",
  ...props
}: SwitchPrimitive.Root.Props & { size?: "sm" | "default" }) {
  useFieldGuard("Switch")

  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        "group/switch relative inline-flex shrink-0 items-center rounded-hs-pill border border-hs-line p-0.5",
        "data-[size=default]:h-7 data-[size=default]:w-12",
        "data-[size=sm]:h-6 data-[size=sm]:w-10",
        // the invisible 44 px finger target
        "after:absolute after:top-1/2 after:left-1/2 after:h-hs-tap after:w-full after:min-w-hs-tap after:-translate-x-1/2 after:-translate-y-1/2 after:content-['']",
        "transition-[background-color,border-color] hs-dur-fast ease-hs-out motion-reduce:transition-none",
        "focus-visible:hs-focus-ring",
        "data-unchecked:bg-hs-ground-2",
        "data-checked:border-hs-accent data-checked:bg-hs-accent",
        "data-disabled:pointer-events-none data-disabled:opacity-50",
        "aria-invalid:border-hs-danger",
        "group-data-disabled/field:opacity-50",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          "pointer-events-none block rounded-hs-pill bg-hs-surface shadow-hs-rest",
          "group-data-[size=default]/switch:size-6 group-data-[size=sm]/switch:size-5",
          "transition-transform hs-dur-fast ease-hs-out motion-reduce:transition-none",
          "data-unchecked:translate-x-0",
          "group-data-[size=default]/switch:data-checked:translate-x-5",
          "group-data-[size=sm]/switch:data-checked:translate-x-4"
        )}
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
