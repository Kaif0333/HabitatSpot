"use client"

import * as React from "react"
import { Field as FieldPrimitive } from "@base-ui/react/field"
import { Fieldset as FieldsetPrimitive } from "@base-ui/react/fieldset"
import { cva, type VariantProps } from "class-variance-authority"
import { TriangleAlertIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Separator } from "@/components/ui/separator"

/**
 * Field — the wrapper every form control on HabitatSpot sits inside.
 *
 * Plain English: a form control on its own is just a box. It becomes usable —
 * to someone reading the screen with their eyes, and to someone hearing it
 * read aloud — only when it is joined up to its label, its help line and its
 * error message. `Field` is what joins them.
 *
 * Two things make this different from the library version it started as:
 *
 *  1. It is built on the accessible field primitive, so the label, the help
 *     text and the error are wired to the control automatically. Nobody has to
 *     remember to match up an `id` by hand, which is the step everyone forgets.
 *  2. It is MANDATORY. Every control in this folder — input, textarea, select,
 *     checkbox, switch — refuses to render outside a `<Field>` while the site
 *     is being built, with a message saying what to do. In the live site the
 *     check is switched off, so a visitor can never see an error page for it.
 *
 * The error line always carries an icon as well as its colour, because colour
 * on its own is not a signal someone who cannot see it can use.
 */

/**
 * A quiet flag that says "you are inside a Field". Controls read it; nothing
 * else does.
 */
const FieldScope = React.createContext(false)

/**
 * Called by every control in this folder. While the site is being built it
 * stops a control that has been dropped on a page without its wrapper.
 */
function useFieldGuard(control: string) {
  const insideField = React.useContext(FieldScope)
  if (process.env.NODE_ENV !== "production" && !insideField) {
    throw new Error(
      `<${control}> must sit inside a <Field>. Every form control on HabitatSpot is wrapped, ` +
        `so its label, its help line and its error message are joined up for screen readers:\n\n` +
        `  <Field>\n` +
        `    <FieldLabel>Monthly rent</FieldLabel>\n` +
        `    <${control} />\n` +
        `    <FieldDescription>Before bills.</FieldDescription>\n` +
        `  </Field>\n\n` +
        `Import Field from "@/components/ui/field". If the label has to be hidden, keep it and ` +
        `add className="sr-only" — do not drop it.`
    )
  }
}

function FieldSet({
  className,
  ...props
}: React.ComponentProps<typeof FieldsetPrimitive.Root>) {
  return (
    <FieldsetPrimitive.Root
      data-slot="field-set"
      className={cn("flex w-full min-w-0 flex-col gap-4", className)}
      {...props}
    />
  )
}

function FieldLegend({
  className,
  variant = "legend",
  ...props
}: React.ComponentProps<typeof FieldsetPrimitive.Legend> & {
  variant?: "legend" | "label"
}) {
  return (
    <FieldsetPrimitive.Legend
      data-slot="field-legend"
      data-variant={variant}
      className={cn(
        "text-hs-ink",
        variant === "legend"
          ? "hs-display text-[18px] leading-tight font-semibold"
          : "text-[14px] leading-snug font-medium",
        className
      )}
      {...props}
    />
  )
}

/**
 * A run of fields. 16 px between fields; 32 px between one group and the next,
 * which is the rhythm in the design system.
 */
function FieldGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field-group"
      className={cn(
        "group/field-group @container/field-group flex w-full min-w-0 flex-col gap-4",
        "*:data-[slot=field-group]:gap-8",
        className
      )}
      {...props}
    />
  )
}

const fieldVariants = cva(
  "group/field flex w-full min-w-0 data-invalid:text-hs-danger-ink",
  {
    variants: {
      orientation: {
        /** Label above the control. The everyday shape. */
        vertical: "flex-col gap-2 *:w-full [&>.sr-only]:w-auto",
        /** Control first, then its words: a checkbox or a switch row. */
        horizontal:
          "flex-row items-center gap-3 has-[>[data-slot=field-content]]:items-start *:data-[slot=field-label]:flex-auto",
        /** Stacks on a phone, sits on one line once there is room. */
        responsive:
          "flex-col gap-2 *:w-full @md/field-group:flex-row @md/field-group:items-center @md/field-group:gap-3 @md/field-group:*:w-auto @md/field-group:has-[>[data-slot=field-content]]:items-start @md/field-group:*:data-[slot=field-label]:flex-auto [&>.sr-only]:w-auto",
      },
      variant: {
        /** The everyday field: label, control, help line, nothing around it. */
        plain: "",
        /**
         * A whole choice drawn as a card — daily against monthly, on-site
         * against remote. Chosen, it takes the soft accent wash and an accent
         * edge, which is exactly what a chosen filter chip does, so "chosen"
         * looks the same everywhere on the site.
         */
        card: [
          "rounded-hs-control border border-hs-line bg-hs-surface p-4",
          "transition-[border-color,background-color,box-shadow] hs-dur-fast ease-hs-out motion-reduce:transition-none",
          "not-has-[:disabled,[data-disabled]]:hover:border-hs-accent",
          "has-data-checked:border-hs-accent has-data-checked:bg-hs-accent-soft",
        ],
      },
    },
    defaultVariants: {
      orientation: "vertical",
      variant: "plain",
    },
  }
)

function Field({
  className,
  orientation = "vertical",
  variant = "plain",
  ...props
}: React.ComponentProps<typeof FieldPrimitive.Root> &
  VariantProps<typeof fieldVariants>) {
  return (
    <FieldScope.Provider value={true}>
      <FieldPrimitive.Root
        data-slot="field"
        data-orientation={orientation}
        data-variant={variant}
        className={cn(fieldVariants({ orientation, variant }), className)}
        {...props}
      />
    </FieldScope.Provider>
  )
}

/** The words beside a checkbox or a switch: a title line and a help line. */
function FieldContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field-content"
      className={cn(
        "group/field-content flex flex-1 flex-col gap-1 leading-snug",
        className
      )}
      {...props}
    />
  )
}

function FieldLabel({
  className,
  ...props
}: React.ComponentProps<typeof FieldPrimitive.Label>) {
  return (
    <FieldPrimitive.Label
      data-slot="field-label"
      className={cn(
        "group/field-label peer/field-label flex w-fit items-center gap-2 text-[14px] leading-snug font-medium text-hs-ink select-none",
        "group-data-disabled/field:opacity-50",
        className
      )}
      {...props}
    />
  )
}

/**
 * A bold line inside a field that is NOT the control's label.
 *
 * Careful: this names nothing. Use it only where the control already has its
 * own label somewhere else in the field. If this is the only wording beside a
 * switch or a tick box, use `FieldLabel` instead — otherwise the control is
 * silent to a screen reader.
 */
function FieldTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field-title"
      className={cn(
        "flex w-fit items-center gap-2 text-[15px] leading-snug font-medium text-hs-ink",
        "group-data-disabled/field:opacity-50",
        className
      )}
      {...props}
    />
  )
}

function FieldDescription({
  className,
  ...props
}: React.ComponentProps<typeof FieldPrimitive.Description>) {
  return (
    <FieldPrimitive.Description
      data-slot="field-description"
      className={cn(
        "text-[13px] leading-[1.45] font-normal text-pretty text-hs-muted",
        "[&>a]:text-hs-accent-ink [&>a]:underline [&>a]:underline-offset-4",
        className
      )}
      {...props}
    />
  )
}

function FieldSeparator({
  children,
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field-separator"
      data-content={!!children}
      className={cn("relative -my-1 h-5 text-[13px]", className)}
      {...props}
    >
      <Separator className="absolute inset-0 top-1/2" />
      {children && (
        <span
          className="relative mx-auto block w-fit bg-hs-ground px-3 text-hs-muted"
          data-slot="field-separator-content"
        >
          {children}
        </span>
      )}
    </div>
  )
}

/**
 * The inline error. Never colour on its own: an icon and a sentence come with
 * it, and the sentence says what to do rather than what went wrong.
 */
function FieldError({
  className,
  children,
  errors,
  ...props
}: React.ComponentProps<typeof FieldPrimitive.Error> & {
  errors?: Array<{ message?: string } | undefined>
}) {
  const content = React.useMemo(() => {
    if (children) return children
    if (!errors?.length) return null

    const unique = [
      ...new Map(errors.map((error) => [error?.message, error])).values(),
    ]
    if (unique.length === 1) return unique[0]?.message

    return (
      <ul className="flex flex-col gap-1">
        {unique.map(
          (error, index) =>
            error?.message && <li key={index}>{error.message}</li>
        )}
      </ul>
    )
  }, [children, errors])

  if (!content) return null

  return (
    <FieldPrimitive.Error
      data-slot="field-error"
      className={cn(
        "flex items-start gap-1.5 text-[13px] leading-[1.45] font-medium text-hs-danger-ink",
        className
      )}
      {...props}
    >
      <TriangleAlertIcon
        aria-hidden="true"
        className="mt-px size-3.5 shrink-0 text-hs-danger"
      />
      <span>{content}</span>
    </FieldPrimitive.Error>
  )
}

export {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle,
  useFieldGuard,
}
