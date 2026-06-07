"use client";

import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { cva, type VariantProps } from "class-variance-authority";
import {
  Check,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Loader2,
} from "lucide-react";

import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * Tokens are law: colors/radii/type resolve to semantic utilities backed by the generated
 * tailwind/theme.css + src/styles/tokens.css. Spacing/sizing use Tailwind's numeric scale
 * (the design system does NOT emit a --spacing-* named scale, so gap-sm/px-md/etc. would be
 * dead utilities). Motion is driven by the --motion-* duration tokens via an explicit var()
 * so the value is real CSS, and prefers-reduced-motion is handled globally in tokens.css.
 * -----------------------------------------------------------------------------------------------*/

const selectTriggerVariants = cva(
  [
    "group flex w-full items-center justify-between gap-2",
    "rounded-input border bg-surface text-fg",
    "outline-none transition-colors [transition-duration:var(--motion-fast)] [transition-timing-function:var(--ease-standard)]",
    "data-[placeholder]:text-fg-muted",
    "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-bg",
    "disabled:cursor-not-allowed disabled:opacity-50",
    "cursor-pointer",
    // truncate the selected value, keep it left-aligned
    "[&>span]:line-clamp-1 [&>span]:text-left",
  ],
  {
    variants: {
      size: {
        // min-h keeps WCAG 2.2 target size >= 24px (md/lg reach the 44px touch target).
        sm: "min-h-9 px-2 py-1 text-sm",
        md: "min-h-11 px-3 py-2 text-base",
        lg: "min-h-12 px-3 py-2 text-lg",
      },
      invalid: {
        true: "border-danger text-fg focus-visible:ring-danger",
        false: "border-border hover:border-fg-muted",
      },
    },
    defaultVariants: {
      size: "md",
      invalid: false,
    },
  }
);

/* -------------------------------------------------------------------------------------------------
 * Root / Group / Value — direct re-exports of Radix primitives
 * -----------------------------------------------------------------------------------------------*/

const Select = SelectPrimitive.Root;

const SelectGroup = SelectPrimitive.Group;

const SelectValue = SelectPrimitive.Value;

/* -------------------------------------------------------------------------------------------------
 * Trigger
 * -----------------------------------------------------------------------------------------------*/

export interface SelectTriggerProps
  extends React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>,
    VariantProps<typeof selectTriggerVariants> {
  /** Applies invalid styling + an inline error icon. Also sets aria-invalid for screen readers. */
  invalid?: boolean;
  /** Shows a spinner in place of the chevron while options are loading (async relational fields). */
  loading?: boolean;
}

const SelectTrigger = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Trigger>,
  SelectTriggerProps
>(
  (
    {
      className,
      children,
      size,
      invalid = false,
      loading = false,
      "aria-invalid": ariaInvalid,
      ...props
    },
    ref
  ) => (
    <SelectPrimitive.Trigger
      ref={ref}
      aria-invalid={ariaInvalid ?? (invalid || undefined)}
      className={cn(selectTriggerVariants({ size, invalid }), className)}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        {loading ? (
          <Loader2
            className="size-4 shrink-0 animate-spin text-fg-muted motion-reduce:animate-none"
            aria-hidden="true"
          />
        ) : invalid ? (
          <AlertCircle className="size-4 shrink-0 text-danger" aria-hidden="true" />
        ) : (
          <ChevronDown
            className="size-4 shrink-0 text-fg-muted transition-transform [transition-duration:var(--motion-fast)] group-data-[state=open]:rotate-180"
            aria-hidden="true"
          />
        )}
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  )
);
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName;

/* -------------------------------------------------------------------------------------------------
 * Scroll buttons
 * -----------------------------------------------------------------------------------------------*/

const SelectScrollUpButton = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.ScrollUpButton>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollUpButton>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.ScrollUpButton
    ref={ref}
    className={cn(
      "flex cursor-default items-center justify-center py-1 text-fg-muted",
      className
    )}
    {...props}
  >
    <ChevronUp className="size-4" aria-hidden="true" />
  </SelectPrimitive.ScrollUpButton>
));
SelectScrollUpButton.displayName = SelectPrimitive.ScrollUpButton.displayName;

const SelectScrollDownButton = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.ScrollDownButton>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollDownButton>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.ScrollDownButton
    ref={ref}
    className={cn(
      "flex cursor-default items-center justify-center py-1 text-fg-muted",
      className
    )}
    {...props}
  >
    <ChevronDown className="size-4" aria-hidden="true" />
  </SelectPrimitive.ScrollDownButton>
));
SelectScrollDownButton.displayName = SelectPrimitive.ScrollDownButton.displayName;

/* -------------------------------------------------------------------------------------------------
 * Content
 * `--radix-*` arbitrary values are Radix-provided positioning vars (popper sizing) and are the
 * idiomatic shadcn pattern — they are not off-token color/space values.
 * -----------------------------------------------------------------------------------------------*/

const SelectContent = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(({ className, children, position = "popper", ...props }, ref) => (
  <SelectPrimitive.Portal>
    <SelectPrimitive.Content
      ref={ref}
      position={position}
      className={cn(
        "relative z-50 max-h-[--radix-select-content-available-height] min-w-32 overflow-hidden",
        "rounded-card border border-border bg-surface text-fg shadow-md",
        "data-[state=open]:animate-in data-[state=closed]:animate-out",
        "motion-safe:data-[state=closed]:fade-out-0 motion-safe:data-[state=open]:fade-in-0",
        "motion-safe:data-[state=closed]:zoom-out-95 motion-safe:data-[state=open]:zoom-in-95",
        "motion-safe:data-[side=bottom]:slide-in-from-top-2 motion-safe:data-[side=top]:slide-in-from-bottom-2",
        "motion-safe:data-[side=left]:slide-in-from-right-2 motion-safe:data-[side=right]:slide-in-from-left-2",
        position === "popper" &&
          "w-full min-w-[--radix-select-trigger-width] data-[side=bottom]:translate-y-1 data-[side=top]:-translate-y-1",
        className
      )}
      {...props}
    >
      <SelectScrollUpButton />
      <SelectPrimitive.Viewport
        className={cn(
          "p-1",
          position === "popper" && "h-[--radix-select-trigger-height]"
        )}
      >
        {children}
      </SelectPrimitive.Viewport>
      <SelectScrollDownButton />
    </SelectPrimitive.Content>
  </SelectPrimitive.Portal>
));
SelectContent.displayName = SelectPrimitive.Content.displayName;

/* -------------------------------------------------------------------------------------------------
 * Group label
 * -----------------------------------------------------------------------------------------------*/

const SelectLabel = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Label>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.Label
    ref={ref}
    className={cn("px-2 py-1 text-xs font-medium text-fg-muted", className)}
    {...props}
  />
));
SelectLabel.displayName = SelectPrimitive.Label.displayName;

/* -------------------------------------------------------------------------------------------------
 * Item
 * -----------------------------------------------------------------------------------------------*/

const SelectItem = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Item
    ref={ref}
    className={cn(
      "relative flex w-full cursor-pointer select-none items-center gap-2",
      "rounded-input py-2 pl-2 pr-8 text-base text-fg",
      "outline-none transition-colors [transition-duration:var(--motion-fast)]",
      "data-[highlighted]:bg-primary data-[highlighted]:text-primary-fg",
      "data-[state=checked]:font-medium",
      "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className
    )}
    {...props}
  >
    <span className="absolute right-2 flex size-4 items-center justify-center">
      <SelectPrimitive.ItemIndicator>
        <Check className="size-4" aria-hidden="true" />
      </SelectPrimitive.ItemIndicator>
    </span>
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
  </SelectPrimitive.Item>
));
SelectItem.displayName = SelectPrimitive.Item.displayName;

/* -------------------------------------------------------------------------------------------------
 * Separator
 * -----------------------------------------------------------------------------------------------*/

const SelectSeparator = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.Separator
    ref={ref}
    className={cn("-mx-1 my-1 h-px bg-border", className)}
    {...props}
  />
));
SelectSeparator.displayName = SelectPrimitive.Separator.displayName;

export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectLabel,
  SelectItem,
  SelectSeparator,
  SelectScrollUpButton,
  SelectScrollDownButton,
  selectTriggerVariants,
};
