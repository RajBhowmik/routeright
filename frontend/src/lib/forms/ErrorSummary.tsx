"use client";

/**
 * ErrorSummary — an accessible, focus-managed summary of a form's validation
 * errors for the apps GODMode generates.
 *
 * Why it exists
 * -------------
 * On submit, sighted users can scan a form for red fields, but screen-reader and
 * keyboard users benefit from a single, announced list of everything that's
 * wrong, with a link straight to each offending control. This is the GOV.UK /
 * WCAG-recommended error-summary pattern (WCAG 2.2: 3.3.1 Error Identification,
 * 3.3.3 Error Suggestion, 2.4.3 Focus Order).
 *
 * Behavior
 * --------
 *   - The container is `role="alert"` (an assertive live region) so the moment
 *     errors are rendered after a failed submit, assistive tech announces them.
 *   - On appearing (or when the error set changes after a submit), the summary
 *     receives focus, so the very next thing a keyboard/SR user encounters is
 *     the list of problems — not wherever focus happened to be.
 *   - Each error is a link to its field. Activating it moves focus to that
 *     control (by id), and—because controls also carry the matching error
 *     text—the user lands exactly where the fix is needed.
 *
 * Decoupled from any form library
 * -------------------------------
 * Errors come in as data, not as a react-hook-form import. Pass an ordered list
 * of `{ id, message, label }` (you map RHF's `formState.errors` to this — a tiny
 * helper, `errorsToSummaryItems`, is exported for the common RHF shape). The
 * "focus the field" behavior is injectable via `onNavigateToField`; the default
 * finds the element by `id` and focuses it (scrolling it into view, honoring
 * reduced motion).
 *
 * Tokens are law: every color/radius/type/spacing value resolves to a semantic
 * token utility, so dark mode (via [data-theme]) and per-product theming work
 * automatically. No raw hex, no arbitrary values, no one-off px. All user-facing
 * copy (heading, field labels, messages) arrives via props for i18n — only an
 * English fallback heading is provided, and it's overridable.
 */

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { AlertCircle } from "lucide-react";

import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------------------------------
 * Types
 * -----------------------------------------------------------------------------------------------*/

/** One row in the summary: which field, what's wrong, and its human label. */
export interface ErrorSummaryItem {
  /**
   * The `id` of the control (or its labelled wrapper) the error belongs to.
   * Must match the control's `id` so the link can move focus to it.
   */
  id: string;
  /** The error message to display. User-facing — pass translated copy. */
  message: string;
  /**
   * Human label for the field (e.g. "Email address"). Shown as the link text so
   * the summary reads as "Email address: must be a valid email". Falls back to
   * the message alone when omitted.
   */
  label?: string;
}

/* -------------------------------------------------------------------------------------------------
 * react-hook-form interop (structural, no import)
 * -----------------------------------------------------------------------------------------------*/

/** Loose shape matching RHF's `FieldErrors` entries without importing the lib. */
export interface RhfLikeFieldError {
  message?: string;
  // RHF nests errors; we only read `message` at the leaves here.
  [key: string]: unknown;
}

/**
 * Map a react-hook-form-style `errors` object to ordered summary items.
 *
 * @param errors  `form.formState.errors` (or any `Record<string, { message }>`).
 * @param labels  Optional map of field name → human label for nicer link text.
 * @param order   Optional field-name order (e.g. your field render order) so the
 *                summary matches visual/DOM order — important for 2.4.3. When
 *                omitted, falls back to the object's own key order.
 *
 * Only top-level fields with a string `message` become items; extend at the call
 * site if you need nested/array field flattening for a specific form.
 */
export function errorsToSummaryItems(
  errors: Record<string, RhfLikeFieldError | undefined>,
  labels: Record<string, string> = {},
  order?: string[],
): ErrorSummaryItem[] {
  const names = order ?? Object.keys(errors);
  const items: ErrorSummaryItem[] = [];
  for (const name of names) {
    const message = errors[name]?.message;
    if (typeof message === "string" && message.trim()) {
      items.push({ id: name, message, label: labels[name] });
    }
  }
  return items;
}

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/

const summaryVariants = cva(
  cn(
    "w-full font-sans text-fg",
    "rounded-card border border-danger/40 bg-danger/10",
    // Visible focus ring when the summary itself is focused (it's tabbable).
    "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
    // Offset color tracks the page background so the ring reads in both themes.
    "ring-offset-bg",
  ),
  {
    variants: {
      size: {
        sm: "p-3 text-xs",
        md: "p-4 text-sm",
        lg: "p-5 text-base",
      },
    },
    defaultVariants: { size: "md" },
  },
);

const headingVariants = cva("flex items-center gap-2 font-heading font-semibold text-danger", {
  variants: {
    size: {
      sm: "text-sm",
      md: "text-base",
      lg: "text-lg",
    },
  },
  defaultVariants: { size: "md" },
});

/* -------------------------------------------------------------------------------------------------
 * Default field-navigation behavior (injectable)
 * -----------------------------------------------------------------------------------------------*/

function defaultNavigateToField(id: string): void {
  if (typeof document === "undefined") return;
  const el = document.getElementById(id);
  if (!el) return;

  // If the target isn't natively focusable (e.g. a wrapper div), make it
  // programmatically focusable just for this move without leaving it in the tab
  // order afterward.
  const focusTarget = el as HTMLElement;
  const hadTabIndex = focusTarget.hasAttribute("tabindex");
  if (!hadTabIndex) focusTarget.setAttribute("tabindex", "-1");

  focusTarget.focus({ preventScroll: true });

  // Honor reduced-motion: smooth scroll only when the user allows motion.
  const prefersReduced =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  focusTarget.scrollIntoView({
    behavior: prefersReduced ? "auto" : "smooth",
    block: "center",
  });

  if (!hadTabIndex) {
    // Remove the temporary tabindex once focus settles so we don't pollute the
    // tab order. A blur listener is the cleanest signal it's safe to remove.
    const cleanup = () => {
      focusTarget.removeAttribute("tabindex");
      focusTarget.removeEventListener("blur", cleanup);
    };
    focusTarget.addEventListener("blur", cleanup);
  }
}

/* -------------------------------------------------------------------------------------------------
 * Component
 * -----------------------------------------------------------------------------------------------*/

type ErrorSummaryOwnProps = VariantProps<typeof summaryVariants> & {
  /** The errors to list, in the order they should be read. */
  errors: ErrorSummaryItem[];
  /**
   * Heading announced above the list. Pass translated copy; the English default
   * is a fallback only. @default "There is a problem"
   */
  heading?: React.ReactNode;
  /**
   * Auto-focus the summary when it appears / its errors change. Disable if you
   * manage focus elsewhere. @default true
   */
  autoFocus?: boolean;
  /**
   * Override how a field gains focus when its link is activated. Defaults to
   * focusing the element whose `id` matches the item and scrolling it into view.
   * Inject this to integrate a router, a virtualized list, or `form.setFocus`.
   */
  onNavigateToField?: (id: string, item: ErrorSummaryItem) => void;
  /**
   * Render the message after the label as "Label: message". When false, only
   * the label (or message, if no label) is used as the link text. @default true
   */
  showMessages?: boolean;
  /** Extra classes for the summary root. */
  className?: string;
};

export interface ErrorSummaryProps
  extends ErrorSummaryOwnProps,
    Omit<
      React.HTMLAttributes<HTMLDivElement>,
      keyof ErrorSummaryOwnProps | "role"
    > {}

const ErrorSummary = React.forwardRef<HTMLDivElement, ErrorSummaryProps>(
  (
    {
      errors,
      heading = "There is a problem",
      autoFocus = true,
      onNavigateToField,
      showMessages = true,
      size,
      className,
      ...rest
    },
    forwardedRef,
  ) => {
    const innerRef = React.useRef<HTMLDivElement | null>(null);
    // Merge the forwarded ref with our internal one so focus management works
    // even when a consumer also needs the node.
    const setRefs = React.useCallback(
      (node: HTMLDivElement | null) => {
        innerRef.current = node;
        if (typeof forwardedRef === "function") forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      },
      [forwardedRef],
    );

    // Unique per instance so multiple summaries on one page don't collide on
    // the heading id that `aria-labelledby` points at.
    const headingId = React.useId();

    const hasErrors = errors.length > 0;

    // A signature of the current errors; focus only when the *set* changes, so
    // re-renders that don't touch errors don't keep stealing focus.
    const signature = errors.map((e) => `${e.id}:${e.message}`).join("|");

    React.useEffect(() => {
      if (!autoFocus || !hasErrors) return;
      // Defer to the next frame so the node is laid out before we focus/scroll.
      const id = window.requestAnimationFrame(() => {
        innerRef.current?.focus();
      });
      return () => window.cancelAnimationFrame(id);
      // Re-run when the error signature changes (new failed submit / new errors).
    }, [autoFocus, hasErrors, signature]);

    const navigate = onNavigateToField ?? ((id: string) => defaultNavigateToField(id));

    const handleClick = React.useCallback(
      (event: React.MouseEvent<HTMLAnchorElement>, item: ErrorSummaryItem) => {
        // Intercept so we move focus (not just scroll via the hash) and don't
        // push a history entry. Honors the in-page-link affordance for users
        // who rely on the visible `#id` href.
        event.preventDefault();
        navigate(item.id, item);
      },
      [navigate],
    );

    // Nothing to announce when there are no errors — render nothing so the live
    // region stays empty until it has real content to assert.
    if (!hasErrors) return null;

    return (
      <div
        ref={setRefs}
        // Assertive live region: announces as soon as it mounts post-submit.
        role="alert"
        aria-labelledby={headingId}
        // Tabbable target for focus management; -1 keeps it out of normal tab
        // order while still allowing programmatic focus.
        tabIndex={-1}
        className={cn(summaryVariants({ size }), className)}
        {...rest}
      >
        <p id={headingId} className={headingVariants({ size })}>
          <AlertCircle aria-hidden="true" className="size-5 shrink-0" />
          <span>{heading}</span>
        </p>

        <ul className="mt-3 flex flex-col gap-1.5 ps-1">
          {errors.map((item) => {
            // Show "Label: message" when we have both and messages are enabled;
            // otherwise fall back to whichever single string is present.
            const showPair = Boolean(item.label) && showMessages && Boolean(item.message);

            return (
              <li key={item.id} className="leading-snug">
                <a
                  href={`#${item.id}`}
                  onClick={(event) => handleClick(event, item)}
                  className={cn(
                    "inline-flex cursor-pointer items-start gap-1.5 rounded-button text-danger underline underline-offset-2",
                    "transition-colors duration-150 hover:text-danger/80",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
                  )}
                >
                  {showPair ? (
                    // Label and message read as one sentence to SR users; the
                    // colon is decorative punctuation only.
                    <span>
                      <span className="font-medium">{item.label}</span>
                      <span aria-hidden="true">: </span>
                      <span>{item.message}</span>
                    </span>
                  ) : (
                    <span>{item.label || item.message}</span>
                  )}
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    );
  },
);

ErrorSummary.displayName = "ErrorSummary";

export { ErrorSummary, summaryVariants, defaultNavigateToField };
export default ErrorSummary;
