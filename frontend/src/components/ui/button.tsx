import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Button — the single source of truth for clickable actions across generated apps.
 *
 * Tokens are law: every color/radius/type value resolves to a semantic utility
 * backed by the generated tailwind/theme.css + src/styles/tokens.css, so dark mode
 * (via [data-theme]) and per-product theming "just work". No raw hex, no arbitrary
 * values, no one-off px. Motion uses the framework's named duration scale (kept in
 * the 150–300ms range) and respects prefers-reduced-motion (handled globally in
 * tokens.css).
 */
const buttonVariants = cva(
  // Base: layout, typography, focus, motion, and disabled affordances shared by all variants.
  [
    "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap",
    "rounded-button font-sans font-medium",
    "cursor-pointer transition-colors duration-200 ease-out",
    "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
    "disabled:pointer-events-none disabled:opacity-50",
    // Decorative icons never intercept pointer events or take focus.
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ].join(" "),
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-primary-fg shadow-sm hover:bg-primary/90 active:bg-primary/80",
        secondary:
          "border border-border bg-surface text-fg hover:bg-fg/5 active:bg-fg/10",
        ghost:
          "bg-transparent text-fg hover:bg-fg/5 active:bg-fg/10",
        destructive:
          "bg-danger text-bg shadow-sm hover:bg-danger/90 active:bg-danger/80",
        link:
          "h-auto rounded-none bg-transparent p-0 text-primary underline-offset-4 hover:underline active:opacity-80 focus-visible:underline focus-visible:ring-offset-0",
      },
      size: {
        // Heights/targets meet WCAG 2.2 (>= 24px target; lg/icon reach the 44px touch target).
        sm: "h-9 min-h-9 px-3 text-sm [&_svg]:size-4",
        md: "h-10 min-h-10 px-4 text-sm [&_svg]:size-4",
        lg: "h-11 min-h-11 px-6 text-base [&_svg]:size-5",
        icon: "size-11 min-h-11 p-0 [&_svg]:size-5",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

type ButtonBaseProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants>;

export interface ButtonProps extends ButtonBaseProps {
  /**
   * Render the child element as the button (Radix Slot) instead of a native
   * <button>. Useful for links and router elements: `<Button asChild><a … /></Button>`.
   * Note: `loading`, `leftIcon`, and `rightIcon` are ignored when `asChild` is set,
   * since Slot requires a single child element. `aria-busy` is still forwarded so
   * assistive tech is informed of a pending state on the slotted element.
   */
  asChild?: boolean;
  /** When true, disables the button, shows a spinner, and sets aria-busy. */
  loading?: boolean;
  /** Icon rendered before the label (decorative; hidden from a11y tree). */
  leftIcon?: React.ReactNode;
  /** Icon rendered after the label (decorative; hidden from a11y tree). */
  rightIcon?: React.ReactNode;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      loading = false,
      disabled,
      leftIcon,
      rightIcon,
      type,
      children,
      ...props
    },
    ref,
  ) => {
    const classes = cn(buttonVariants({ variant, size }), className);

    // asChild defers entirely to the consumer's single child element. We must not
    // inject extra nodes (spinner/icons) because Radix Slot forbids multiple children.
    // We still forward aria-busy so a pending state remains communicated to a11y tech.
    if (asChild) {
      return (
        <Slot
          ref={ref}
          className={classes}
          aria-busy={loading || undefined}
          {...props}
        >
          {children}
        </Slot>
      );
    }

    const isDisabled = disabled || loading;
    const isIconOnly = size === "icon";

    return (
      <button
        ref={ref}
        // Native <button> defaults to type="submit"; default to "button" to avoid
        // accidental form submission unless the consumer opts in.
        type={type ?? "button"}
        className={classes}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        aria-disabled={isDisabled || undefined}
        {...props}
      >
        {loading ? (
          <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
        ) : (
          leftIcon != null && (
            <span className="contents" aria-hidden="true">
              {leftIcon}
            </span>
          )
        )}

        {/* Icon-only buttons keep their visible label out of layout but available
            to assistive tech; consumers pass an aria-label for the action name. */}
        {isIconOnly ? <span className="sr-only">{children}</span> : children}

        {!loading && rightIcon != null && (
          <span className="contents" aria-hidden="true">
            {rightIcon}
          </span>
        )}
      </button>
    );
  },
);

Button.displayName = "Button";

export { Button, buttonVariants };
