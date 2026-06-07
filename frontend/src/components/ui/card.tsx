import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------------------------------
 * Card
 * A surface container with optional interactive (hover) elevation.
 * Composition: Card > CardHeader > (CardTitle + CardDescription) + CardContent + CardFooter.
 * -----------------------------------------------------------------------------------------------*/

const cardVariants = cva(
  // Base: surface fill, hairline border, card radius, token-driven motion.
  // `transition` covers box-shadow, border-color, and transform via Tailwind's
  // default transition-property list (no arbitrary values). Duration is driven
  // by the --motion-normal token using the v4 custom-property shorthand, which
  // expands to var(--motion-normal).
  "bg-surface text-fg border border-border rounded-card transition duration-(--motion-normal) motion-reduce:transition-none",
  {
    variants: {
      elevation: {
        flat: "shadow-none",
        sm: "shadow-sm",
        md: "shadow-md",
        lg: "shadow-lg",
      },
      interactive: {
        true: "cursor-pointer hover:shadow-lg hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
        false: "",
      },
    },
    defaultVariants: {
      elevation: "sm",
      interactive: false,
    },
  },
);

export interface CardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {
  /**
   * When true, renders the card as a focusable, keyboard-operable surface
   * (role="button") with hover/focus elevation. Provide `aria-label` or a
   * `CardTitle` that the consumer references for an accessible name.
   *
   * IMPORTANT (a11y): an interactive Card MUST NOT contain its own interactive
   * controls (buttons, links, inputs). A role="button" cannot contain focusable
   * descendants without creating a nested-interactive-control violation and a
   * keyboard trap. If the card needs internal actions, leave it non-interactive
   * and use a real action element instead.
   */
  interactive?: boolean;
  /** Fires on click and on Enter/Space when `interactive`. */
  onActivate?: () => void;
}

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  (
    {
      className,
      elevation,
      interactive = false,
      onActivate,
      onClick,
      onKeyDown,
      tabIndex,
      role,
      ...props
    },
    ref,
  ) => {
    const handleClick = React.useCallback(
      (event: React.MouseEvent<HTMLDivElement>) => {
        onClick?.(event);
        if (interactive && !event.defaultPrevented) onActivate?.();
      },
      [interactive, onActivate, onClick],
    );

    const handleKeyDown = React.useCallback(
      (event: React.KeyboardEvent<HTMLDivElement>) => {
        onKeyDown?.(event);
        if (!interactive || event.defaultPrevented) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onActivate?.();
        }
      },
      [interactive, onActivate, onKeyDown],
    );

    return (
      <div
        ref={ref}
        className={cn(cardVariants({ elevation, interactive }), className)}
        role={interactive ? (role ?? "button") : role}
        tabIndex={interactive ? (tabIndex ?? 0) : tabIndex}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        {...props}
      />
    );
  },
);
Card.displayName = "Card";

/* -------------------------------------------------------------------------------------------------
 * CardHeader
 * -----------------------------------------------------------------------------------------------*/

const CardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex flex-col gap-1.5 p-6", className)}
    {...props}
  />
));
CardHeader.displayName = "CardHeader";

/* -------------------------------------------------------------------------------------------------
 * CardTitle
 * Renders a heading by default; consumers pick the correct level via the `as`
 * prop to preserve the document outline.
 * -----------------------------------------------------------------------------------------------*/

export interface CardTitleProps
  extends React.HTMLAttributes<HTMLHeadingElement> {
  /** Heading level for correct document outline. Defaults to h3. */
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
}

const CardTitle = React.forwardRef<HTMLHeadingElement, CardTitleProps>(
  ({ className, as: Comp = "h3", ...props }, ref) => (
    <Comp
      ref={ref}
      className={cn(
        "font-heading text-lg font-semibold leading-none tracking-tight text-fg",
        className,
      )}
      {...props}
    />
  ),
);
CardTitle.displayName = "CardTitle";

/* -------------------------------------------------------------------------------------------------
 * CardDescription
 * -----------------------------------------------------------------------------------------------*/

const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p ref={ref} className={cn("text-sm text-fg-muted", className)} {...props} />
));
CardDescription.displayName = "CardDescription";

/* -------------------------------------------------------------------------------------------------
 * CardContent
 * -----------------------------------------------------------------------------------------------*/

const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("p-6 pt-0", className)} {...props} />
));
CardContent.displayName = "CardContent";

/* -------------------------------------------------------------------------------------------------
 * CardFooter
 * -----------------------------------------------------------------------------------------------*/

const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex items-center gap-3 p-6 pt-0", className)}
    {...props}
  />
));
CardFooter.displayName = "CardFooter";

/* -------------------------------------------------------------------------------------------------
 * CardSkeleton
 * Shape-matched loading placeholder for the default Card composition.
 * -----------------------------------------------------------------------------------------------*/

const CardSkeleton = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & {
    /** Accessible label announced to assistive tech while loading. Localize per app. */
    label?: string;
  }
>(({ className, label = "Loading", ...props }, ref) => (
  <Card
    ref={ref}
    aria-busy="true"
    aria-live="polite"
    className={cn("overflow-hidden", className)}
    {...props}
  >
    <span className="sr-only">{label}</span>
    <CardHeader>
      <div className="h-4 w-2/5 animate-pulse rounded-input bg-fg-muted/20" />
      <div className="h-3 w-4/5 animate-pulse rounded-input bg-fg-muted/15" />
    </CardHeader>
    <CardContent>
      <div className="space-y-2.5">
        <div className="h-3 w-full animate-pulse rounded-input bg-fg-muted/15" />
        <div className="h-3 w-11/12 animate-pulse rounded-input bg-fg-muted/15" />
        <div className="h-3 w-3/4 animate-pulse rounded-input bg-fg-muted/15" />
      </div>
    </CardContent>
    <CardFooter>
      <div className="h-9 w-24 animate-pulse rounded-button bg-fg-muted/20" />
    </CardFooter>
  </Card>
));
CardSkeleton.displayName = "CardSkeleton";

export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  CardSkeleton,
  cardVariants,
};
