"use client"

import * as React from "react"
import { Select as SelectPrimitive } from "@base-ui/react/select"
import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { useFieldGuard } from "@/components/ui/field"

/**
 * Choose one thing from a short, fixed list: country, currency, units, land
 * classification, work pattern.
 *
 * Plain English:
 *  - The closed control is the same 44 px tall, 12 px cornered, hairlined box
 *    as a text input, so a form of mixed controls lines up.
 *  - The open panel is a raised card: the same 12 px corner, the mode's own
 *    line colour and the "floating" shadow step. It sits at the dialog level
 *    of the stacking order, which is set once in the tokens, so it can never
 *    end up underneath a sheet or the map.
 *  - The row under the pointer, and the row a keyboard has landed on, both
 *    take the soft accent wash with accent ink on it — the same treatment a
 *    chosen filter chip gets, so "chosen" looks the same all over the site.
 *  - If someone has "reduce motion" on, the panel simply appears.
 *
 * For a long list — cities, job roles, skills — use the search-as-you-type
 * control instead. A select is for lists someone can read at a glance.
 */

const Select = SelectPrimitive.Root

function SelectGroup({ className, ...props }: SelectPrimitive.Group.Props) {
  return (
    <SelectPrimitive.Group
      data-slot="select-group"
      className={cn("scroll-my-1 p-1.5", className)}
      {...props}
    />
  )
}

function SelectValue({ className, ...props }: SelectPrimitive.Value.Props) {
  return (
    <SelectPrimitive.Value
      data-slot="select-value"
      className={cn("flex flex-1 text-start", className)}
      {...props}
    />
  )
}

function SelectTrigger({
  className,
  size = "default",
  children,
  ...props
}: SelectPrimitive.Trigger.Props & { size?: "sm" | "default" }) {
  useFieldGuard("SelectTrigger")

  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(
        "group/select-trigger flex w-full items-center justify-between gap-2 rounded-hs-control border border-hs-line bg-hs-surface ps-3.5 pe-3",
        "text-start text-[16px] text-hs-ink shadow-hs-rest select-none",
        "data-[size=default]:h-hs-tap data-[size=sm]:h-9 data-[size=sm]:text-[14px]",
        "transition-[border-color,box-shadow,background-color] hs-dur-fast ease-hs-out motion-reduce:transition-none",
        "hover:not-data-disabled:border-hs-accent-2",
        "focus-visible:hs-focus-ring",
        "data-popup-open:border-hs-accent",
        "data-disabled:pointer-events-none data-disabled:bg-hs-ground-2 data-disabled:text-hs-muted data-disabled:shadow-none",
        "aria-invalid:border-hs-danger data-invalid:border-hs-danger",
        "data-placeholder:text-hs-muted",
        "*:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-2",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0",
        className
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon
        render={
          <ChevronDownIcon className="pointer-events-none size-4 text-hs-muted transition-transform hs-dur-fast ease-hs-out group-data-popup-open/select-trigger:rotate-180 motion-reduce:transition-none" />
        }
      />
    </SelectPrimitive.Trigger>
  )
}

function SelectContent({
  className,
  children,
  side = "bottom",
  sideOffset = 6,
  align = "center",
  alignOffset = 0,
  alignItemWithTrigger = true,
  container,
  ...props
}: SelectPrimitive.Popup.Props &
  Pick<
    SelectPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset" | "alignItemWithTrigger"
  > &
  // Where the open panel is drawn. It goes to the end of the page by default,
  // which is right almost everywhere. Hand it a container when the panel has
  // to stay inside something that sets its own mode or theme.
  Pick<SelectPrimitive.Portal.Props, "container">) {
  return (
    <SelectPrimitive.Portal container={container}>
      <SelectPrimitive.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        alignItemWithTrigger={alignItemWithTrigger}
        className="hs-z-dialog isolate"
      >
        <SelectPrimitive.Popup
          data-slot="select-content"
          data-align-trigger={alignItemWithTrigger}
          className={cn(
            "relative isolate max-h-(--available-height) w-(--anchor-width) min-w-40 origin-(--transform-origin)",
            "overflow-x-hidden overflow-y-auto overscroll-contain",
            "rounded-hs-control border border-hs-line bg-hs-surface text-hs-ink shadow-hs-float",
            "transition-[transform,opacity] hs-dur-fast ease-hs-out",
            "data-starting-style:scale-[0.98] data-starting-style:opacity-0",
            "data-ending-style:scale-[0.98] data-ending-style:opacity-0",
            "data-[align-trigger=true]:transition-none",
            "motion-reduce:transition-none motion-reduce:data-starting-style:scale-100 motion-reduce:data-starting-style:opacity-100",
            className
          )}
          {...props}
        >
          <SelectScrollUpButton />
          <SelectPrimitive.List>{children}</SelectPrimitive.List>
          <SelectScrollDownButton />
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  )
}

function SelectLabel({
  className,
  ...props
}: SelectPrimitive.GroupLabel.Props) {
  return (
    <SelectPrimitive.GroupLabel
      data-slot="select-label"
      className={cn(
        "px-2.5 pt-2 pb-1.5 text-[12px] leading-none font-medium tracking-[0.08em] text-hs-muted uppercase",
        className
      )}
      {...props}
    />
  )
}

function SelectItem({
  className,
  children,
  ...props
}: SelectPrimitive.Item.Props) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        "relative flex w-full cursor-default items-center gap-2 rounded-hs-bar py-2 ps-2.5 pe-9",
        "text-[15px] leading-snug text-hs-ink outline-hidden select-none",
        "min-h-hs-tap sm:min-h-0",
        "transition-colors hs-dur-fast ease-hs-out motion-reduce:transition-none",
        "data-highlighted:bg-hs-accent-soft data-highlighted:text-hs-accent-ink",
        "data-selected:font-medium",
        "data-disabled:pointer-events-none data-disabled:opacity-50",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <SelectPrimitive.ItemText className="flex flex-1 shrink-0 items-center gap-2">
        {children}
      </SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator
        render={
          <span className="pointer-events-none absolute end-2.5 flex size-4 items-center justify-center text-hs-accent-ink" />
        }
      >
        <CheckIcon className="pointer-events-none size-4" strokeWidth={2.5} />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  )
}

function SelectSeparator({
  className,
  ...props
}: SelectPrimitive.Separator.Props) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn("pointer-events-none my-1 h-px bg-hs-line", className)}
      {...props}
    />
  )
}

function SelectScrollUpButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpArrow>) {
  return (
    <SelectPrimitive.ScrollUpArrow
      data-slot="select-scroll-up-button"
      className={cn(
        "top-0 hs-z-sticky flex w-full cursor-default items-center justify-center bg-hs-surface py-1 text-hs-muted",
        className
      )}
      {...props}
    >
      <ChevronUpIcon className="size-4" />
    </SelectPrimitive.ScrollUpArrow>
  )
}

function SelectScrollDownButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownArrow>) {
  return (
    <SelectPrimitive.ScrollDownArrow
      data-slot="select-scroll-down-button"
      className={cn(
        "bottom-0 hs-z-sticky flex w-full cursor-default items-center justify-center bg-hs-surface py-1 text-hs-muted",
        className
      )}
      {...props}
    >
      <ChevronDownIcon className="size-4" />
    </SelectPrimitive.ScrollDownArrow>
  )
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
}
