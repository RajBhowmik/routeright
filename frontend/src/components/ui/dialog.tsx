"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { cva, type VariantProps } from "class-variance-authority";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------------------------------
 * Root / Trigger / Portal / Close
 * Thin re-exports of the Radix primitives so consumers import everything from one module.
 * Radix gives us the focus trap, ESC-to-close, scroll lock, and aria wiring for free.
 * -----------------------------------------------------------------------------------------------*/

const Dialog = DialogPrimitive.Root;

const DialogTrigger = DialogPrimitive.Trigger;

const DialogPortal = DialogPrimitive.Portal;

const DialogClose = DialogPrimitive.Close;

/* -------------------------------------------------------------------------------------------------
 * Motion
 * Bind animation duration to the design-system motion tokens via CSS custom properties instead of
 * Tailwind arbitrary values. The tokens are `--motion-fast` / `--motion-base` / `--motion-slow`
 * (see the generated tokens.css). Setting `animationDuration` from a token keeps timing on-system
 * while staying off the arbitrary-value list. All animation is gated behind `motion-safe:` so
 * reduced-motion users get an instant, un-animated open/close.
 * -----------------------------------------------------------------------------------------------*/

const motionFast: React.CSSProperties = { animationDuration: "var(--motion-fast)" };
const motionBase: React.CSSProperties = { animationDuration: "var(--motion-base)" };

/* -------------------------------------------------------------------------------------------------
 * Overlay
 * Dimmed backdrop. Clicking it closes the dialog (Radix default). Fades respect reduced motion
 * because the keyframes are gated behind `motion-safe:`.
 * -----------------------------------------------------------------------------------------------*/

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, style, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    style={{ ...motionFast, ...style }}
    className={cn(
      "fixed inset-0 z-50 bg-fg/50 backdrop-blur-sm",
      // Animation only when the user allows motion; otherwise show/hide instantly.
      "motion-safe:data-[state=open]:animate-in motion-safe:data-[state=closed]:animate-out",
      "motion-safe:data-[state=closed]:fade-out-0 motion-safe:data-[state=open]:fade-in-0",
      className,
    )}
    {...props}
  />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

/* -------------------------------------------------------------------------------------------------
 * Content
 * Centered panel with cva size variants. `showCloseButton` toggles the built-in icon close.
 * The close button carries an `aria-label` (i18n-ready via `closeLabel`) for icon-only a11y.
 * -----------------------------------------------------------------------------------------------*/

const dialogContentVariants = cva(
  cn(
    "fixed z-50 grid gap-4 overflow-y-auto",
    "border border-border bg-surface p-6 text-fg shadow-lg rounded-card",
    "focus:outline-none focus-visible:outline-none",
    // Enter / exit animation — only when the user allows motion.
    "motion-safe:data-[state=open]:animate-in motion-safe:data-[state=closed]:animate-out",
    "motion-safe:data-[state=closed]:fade-out-0 motion-safe:data-[state=open]:fade-in-0",
    "motion-safe:data-[state=closed]:zoom-out-95 motion-safe:data-[state=open]:zoom-in-95",
    "motion-safe:data-[state=closed]:slide-out-to-top-2 motion-safe:data-[state=open]:slide-in-from-top-2",
  ),
  {
    variants: {
      size: {
        // Centered panels. `max-h-screen` (a named utility, not an arbitrary value) caps height so
        // tall content scrolls via the base `overflow-y-auto` instead of overflowing the viewport.
        sm: "left-1/2 top-1/2 w-full max-w-sm max-h-screen -translate-x-1/2 -translate-y-1/2",
        md: "left-1/2 top-1/2 w-full max-w-lg max-h-screen -translate-x-1/2 -translate-y-1/2",
        lg: "left-1/2 top-1/2 w-full max-w-2xl max-h-screen -translate-x-1/2 -translate-y-1/2",
        xl: "left-1/2 top-1/2 w-full max-w-4xl max-h-screen -translate-x-1/2 -translate-y-1/2",
        // Full-bleed: pinned to all four insets with a uniform gutter; no centering transform.
        full: "inset-4 max-w-none",
      },
    },
    defaultVariants: {
      size: "md",
    },
  },
);

export interface DialogContentProps
  extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>,
    VariantProps<typeof dialogContentVariants> {
  /** Render the built-in icon close button in the top-right corner. Defaults to `true`. */
  showCloseButton?: boolean;
  /** Accessible label for the icon-only close button. Pass a translated string for i18n. */
  closeLabel?: string;
}

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  DialogContentProps
>(
  (
    { className, style, children, size, showCloseButton = true, closeLabel = "Close", ...props },
    ref,
  ) => (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={ref}
        style={{ ...motionBase, ...style }}
        className={cn(dialogContentVariants({ size }), className)}
        {...props}
      >
        {children}
        {showCloseButton ? (
          <DialogPrimitive.Close
            aria-label={closeLabel}
            className={cn(
              "absolute right-4 top-4 inline-flex size-11 items-center justify-center",
              "rounded-button text-fg-muted opacity-70 transition-opacity",
              "cursor-pointer hover:opacity-100",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              "disabled:pointer-events-none",
            )}
          >
            <X className="size-4" aria-hidden="true" />
          </DialogPrimitive.Close>
        ) : null}
      </DialogPrimitive.Content>
    </DialogPortal>
  ),
);
DialogContent.displayName = DialogPrimitive.Content.displayName;

/* -------------------------------------------------------------------------------------------------
 * Header / Footer
 * Layout helpers. Header stacks title + description; footer aligns actions (stacked on mobile,
 * inline + right-aligned on wider containers).
 * -----------------------------------------------------------------------------------------------*/

const DialogHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("flex flex-col gap-1.5 text-center sm:text-left", className)}
      {...props}
    />
  ),
);
DialogHeader.displayName = "DialogHeader";

const DialogFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-2",
        className,
      )}
      {...props}
    />
  ),
);
DialogFooter.displayName = "DialogFooter";

/* -------------------------------------------------------------------------------------------------
 * Title / Description
 * Wrap the Radix primitives so they get our type/color tokens while keeping the aria wiring
 * (aria-labelledby / aria-describedby) that Radix manages automatically.
 * -----------------------------------------------------------------------------------------------*/

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn("font-heading text-lg font-semibold leading-none tracking-tight text-fg", className)}
    {...props}
  />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-sm text-fg-muted", className)}
    {...props}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
  dialogContentVariants,
};
