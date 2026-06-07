import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const inputVariants = cva(
  [
    "flex w-full min-w-0 items-center",
    "rounded-input border border-border bg-surface",
    "text-fg font-sans",
    "placeholder:text-fg-muted",
    "transition-[color,box-shadow,border-color] duration-[var(--motion-fast)]",
    "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-ring",
    "disabled:cursor-not-allowed disabled:opacity-50",
    "aria-invalid:border-danger aria-invalid:focus-visible:ring-danger",
  ],
  {
    variants: {
      inputSize: {
        sm: "h-9 text-xs",
        md: "h-11 text-sm",
        lg: "h-12 text-base",
      },
    },
    defaultVariants: {
      inputSize: "md",
    },
  }
)

// Horizontal padding applied to the inner <input>. Pulled out of cva so the
// wrapper (which owns the border/ring) and the field stay perfectly aligned
// while adornments collapse the padding on the side they occupy.
const fieldPadding = {
  sm: { base: "px-3", leading: "pl-2", trailing: "pr-2" },
  md: { base: "px-3.5", leading: "pl-2.5", trailing: "pr-2.5" },
  lg: { base: "px-4", leading: "pl-3", trailing: "pr-3" },
} as const

const adornmentPadding = {
  sm: "px-2.5",
  md: "px-3",
  lg: "px-3.5",
} as const

export interface InputProps
  extends Omit<React.ComponentPropsWithoutRef<"input">, "size">,
    VariantProps<typeof inputVariants> {
  /** Element rendered before the field (e.g. an icon). Non-interactive by default. */
  leadingAdornment?: React.ReactNode
  /** Element rendered after the field (e.g. an icon or unit). */
  trailingAdornment?: React.ReactNode
  /**
   * Marks the field as invalid. Sets `aria-invalid` and the danger border/ring.
   * Prefer wiring `aria-describedby` to your error message for screen readers.
   */
  invalid?: boolean
  /** Class applied to the outer wrapper when adornments are present. */
  wrapperClassName?: string
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      wrapperClassName,
      type = "text",
      inputSize = "md",
      invalid = false,
      disabled,
      leadingAdornment,
      trailingAdornment,
      "aria-invalid": ariaInvalidProp,
      ...props
    },
    ref
  ) => {
    const size = inputSize ?? "md"
    const isInvalid = invalid || ariaInvalidProp === true || ariaInvalidProp === "true"
    const pad = fieldPadding[size]
    const hasAdornment = Boolean(leadingAdornment || trailingAdornment)

    // Bare field: no adornments — the <input> itself carries the chrome.
    if (!hasAdornment) {
      return (
        <input
          ref={ref}
          type={type}
          disabled={disabled}
          aria-invalid={isInvalid || undefined}
          data-slot="input"
          className={cn(inputVariants({ inputSize: size }), pad.base, className)}
          {...props}
        />
      )
    }

    // Adorned field: the wrapper owns the border/ring (via focus-within) so the
    // adornments sit visually inside the control, and the inner input is chromeless.
    return (
      <div
        data-slot="input-wrapper"
        data-disabled={disabled || undefined}
        aria-invalid={isInvalid || undefined}
        className={cn(
          inputVariants({ inputSize: size }),
          "px-0 focus-visible:ring-0",
          "focus-within:ring-2 focus-within:ring-ring focus-within:border-ring",
          isInvalid && "focus-within:ring-danger",
          disabled && "cursor-not-allowed opacity-50",
          wrapperClassName
        )}
      >
        {leadingAdornment ? (
          <span
            data-slot="input-leading"
            aria-hidden="true"
            className={cn(
              "pointer-events-none flex shrink-0 items-center text-fg-muted",
              adornmentPadding[size]
            )}
          >
            {leadingAdornment}
          </span>
        ) : null}

        <input
          ref={ref}
          type={type}
          disabled={disabled}
          aria-invalid={isInvalid || undefined}
          data-slot="input"
          className={cn(
            "h-full w-full min-w-0 flex-1 bg-transparent text-inherit",
            "placeholder:text-fg-muted",
            "outline-none disabled:cursor-not-allowed",
            leadingAdornment ? pad.leading : pad.base,
            trailingAdornment ? pad.trailing : pad.base,
            className
          )}
          {...props}
        />

        {trailingAdornment ? (
          <span
            data-slot="input-trailing"
            className={cn(
              "flex shrink-0 items-center text-fg-muted",
              adornmentPadding[size]
            )}
          >
            {trailingAdornment}
          </span>
        ) : null}
      </div>
    )
  }
)
Input.displayName = "Input"

export { Input, inputVariants }
