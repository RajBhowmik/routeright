"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import {
  CircleAlert,
  Lock,
  RefreshCw,
  WifiOff,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

/* -------------------------------------------------------------------------------------------------
 * ErrorState — the standard full-region "something went wrong" panel for screens, cards, and
 * panels in the apps GODMode generates. Use it when a region (a page, a card body, a table, a
 * dialog) can't render its real content because a request failed, access was denied, or the
 * device is offline.
 *
 * Anatomy (top → bottom, centered):
 *   [ icon medallion ]
 *   <title>            (the headline — what went wrong, in human terms)
 *   description        (one or two supporting sentences + what to do next)
 *   [ action slot ]    (retry / go back / sign in — or the built-in `onRetry` button)
 *   [ details slot ]   (optional: a request id, a "Technical details" disclosure, etc.)
 *
 * Variants (per the shared contract) carry distinct, sensible *default* copy and a distinct icon,
 * all overridable via props so consumers can localize or specialize:
 *   - error      generic failure (a fetch/render error) — neutral danger tone.
 *   - forbidden  403 / not authorized — the user is known but lacks permission.
 *   - offline    no network connection — typically transient; retry once back online.
 *
 * Tokens are law: every color/radius/type value resolves to a semantic utility backed by the
 * generated tailwind/theme.css + src/styles/tokens.css, so dark mode (via [data-theme]) and
 * per-product theming "just work". No raw hex, no arbitrary values, no one-off px. Motion is
 * driven by the --motion-* duration tokens and respects prefers-reduced-motion (globally in
 * tokens.css, plus motion-safe/ motion-reduce guards here). All user-facing copy arrives via
 * props/children for i18n — nothing is hardcoded at render time beyond English fallbacks that the
 * consumer is expected to override/translate.
 *
 * Accessibility:
 *   - The panel is an assertive live region: role="alert" per the shared contract, so the failure
 *     is announced as soon as the panel mounts. The title labels the region and the description
 *     describes it (aria-labelledby / aria-describedby).
 *   - The icon is decorative (aria-hidden) — meaning is carried by the title/description text, so
 *     color is never the only signal (WCAG 1.4.1).
 *   - Retry/actions are real buttons with visible focus and >= 44px touch targets (via Button).
 *
 * Responsive / container-query friendly: padding and the icon medallion scale up once the panel's
 * own container is wide enough (@container), so it reads well both inside a narrow card and as a
 * full-page empty region — independent of the viewport.
 * -----------------------------------------------------------------------------------------------*/

export type ErrorStateVariant = "error" | "forbidden" | "offline";

const errorStateVariants = cva(
  // Base: centered, balanced stack on a surface region. Padding scales with the panel's own width.
  [
    "@container/error-state flex w-full flex-col items-center justify-center text-center",
    "gap-4 rounded-card p-6 @md/error-state:gap-5 @md/error-state:p-10",
    "text-fg",
  ].join(" "),
  {
    variants: {
      /**
       * Visual weight of the panel itself. `plain` sits transparently inside an existing card;
       * `card` draws its own bordered surface for use directly on the page background.
       */
      surface: {
        plain: "bg-transparent",
        card: "border border-border bg-surface",
        muted: "bg-fg/5",
      },
    },
    defaultVariants: {
      surface: "plain",
    },
  },
);

/* The icon medallion tone per variant. Tone is supplementary to the text, never the sole signal. */
const medallionVariants = cva(
  [
    "flex shrink-0 items-center justify-center rounded-full",
    "size-12 @md/error-state:size-14",
    "[&_svg]:size-6 @md/error-state:[&_svg]:size-7 [&_svg]:shrink-0",
  ].join(" "),
  {
    variants: {
      variant: {
        error: "bg-danger/10 text-danger",
        forbidden: "bg-warning/10 text-warning",
        offline: "bg-fg/10 text-fg-muted",
      },
    },
    defaultVariants: {
      variant: "error",
    },
  },
);

/* -------------------------------------------------------------------------------------------------
 * Per-variant defaults (icon + English fallback copy). All copy is overridable via props.
 * -----------------------------------------------------------------------------------------------*/

const VARIANT_ICON: Record<ErrorStateVariant, LucideIcon> = {
  error: CircleAlert,
  forbidden: Lock,
  offline: WifiOff,
};

interface VariantCopy {
  title: string;
  description: string;
}

/** English fallbacks. Consumers pass `title` / `description` (or translated strings) to override. */
const VARIANT_COPY: Record<ErrorStateVariant, VariantCopy> = {
  error: {
    title: "Something went wrong",
    description:
      "We couldn't load this content. This is usually temporary — please try again.",
  },
  forbidden: {
    title: "You don't have access",
    description:
      "You don't have permission to view this. If you think this is a mistake, contact your administrator.",
  },
  offline: {
    title: "You're offline",
    description:
      "We can't reach the network right now. Check your connection, then try again.",
  },
};

/* -------------------------------------------------------------------------------------------------
 * Props
 * -----------------------------------------------------------------------------------------------*/

type ErrorStateOwnProps = {
  /**
   * Which failure this represents. Drives the default icon, tone, and the default
   * title/description copy. @default "error"
   */
  variant?: ErrorStateVariant;
  /**
   * Headline (what went wrong, in human terms). i18n. Falls back to a per-variant English default
   * when omitted — override in production for real copy / translations.
   */
  title?: React.ReactNode;
  /**
   * Supporting copy: one or two sentences explaining the situation and what to do next. i18n.
   * Falls back to a per-variant English default. Pass `null` to render no description.
   */
  description?: React.ReactNode;
  /**
   * Custom icon (lucide node). Decorative — hidden from the a11y tree. Defaults to a per-variant
   * icon. Pass `null` to hide the medallion entirely.
   */
  icon?: React.ReactNode;
  /**
   * Action slot, rendered under the description (e.g. a retry button, a "Go back" link, a
   * "Sign in" button). For the common single-retry case, prefer the `onRetry` convenience prop.
   * When both are provided, `children` is rendered after the built-in retry button.
   */
  children?: React.ReactNode;
  /**
   * Convenience: when provided, renders a primary retry Button that calls this handler. Omit it
   * and use `children` for fully custom actions.
   */
  onRetry?: () => void;
  /** Label for the built-in retry button. i18n. @default "Try again" */
  retryLabel?: string;
  /**
   * Retry in progress — disables the built-in retry button, shows its spinner, and sets the
   * panel's aria-busy. @default false
   */
  retrying?: boolean;
  /**
   * Optional slot under the actions for ancillary detail — a request id, a timestamp, or a
   * "Technical details" disclosure. Rendered muted and small. i18n.
   */
  details?: React.ReactNode;
  /**
   * Loading state — replaces the panel body with a shape-matched skeleton and sets aria-busy.
   * Useful while a retry is resolving and you want to reserve the layout. @default false
   */
  loading?: boolean;
  /** Accessible label for the loading skeleton region. i18n. @default "Loading" */
  loadingLabel?: string;
  /**
   * Heading element used for the title, so the panel slots correctly into the host document
   * outline (e.g. `h1` for a full-page 403, `h3` inside a card). @default "h2"
   */
  titleAs?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
};

export interface ErrorStateProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, keyof ErrorStateOwnProps | "role">,
    VariantProps<typeof errorStateVariants>,
    ErrorStateOwnProps {}

/* -------------------------------------------------------------------------------------------------
 * Skeleton (shape-matched to the resolved layout: medallion → title → description → action)
 * -----------------------------------------------------------------------------------------------*/

function ErrorStateSkeleton({ label }: { label: string }) {
  const block = "rounded-input bg-fg/10 motion-safe:animate-pulse";
  return (
    // No nested live region here: the parent panel owns aria-busy + the alert semantics. The
    // label is exposed via sr-only text only.
    <div
      className="flex w-full flex-col items-center gap-4 @md/error-state:gap-5"
      aria-hidden="true"
    >
      <div className="size-12 shrink-0 rounded-full bg-fg/10 motion-safe:animate-pulse @md/error-state:size-14" />
      <div className={cn("h-6 w-48 max-w-full", block)} />
      <div className="flex w-full max-w-sm flex-col items-center gap-2">
        <div className={cn("h-4 w-full", block)} />
        <div className={cn("h-4 w-2/3", block)} />
      </div>
      <div className={cn("mt-1 h-10 w-32", block)} />
      <span className="sr-only">{label}</span>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * ErrorState
 * -----------------------------------------------------------------------------------------------*/

const ErrorState = React.forwardRef<HTMLDivElement, ErrorStateProps>(
  (
    {
      className,
      surface,
      variant = "error",
      title,
      description,
      icon,
      children,
      onRetry,
      retryLabel = "Try again",
      retrying = false,
      details,
      loading = false,
      loadingLabel = "Loading",
      titleAs: TitleTag = "h2",
      "aria-labelledby": ariaLabelledbyProp,
      "aria-describedby": ariaDescribedbyProp,
      ...props
    },
    ref,
  ) => {
    const titleId = React.useId();
    const descId = React.useId();
    const detailsId = React.useId();

    // Resolve copy: explicit prop wins; otherwise per-variant English fallback.
    const resolvedTitle = title ?? VARIANT_COPY[variant].title;
    // `description === null` explicitly opts out; `undefined` falls back to the default.
    const hasDescription = description !== null;
    const resolvedDescription =
      description === undefined ? VARIANT_COPY[variant].description : description;
    const showDescription = hasDescription && resolvedDescription != null;

    // Resolve icon: explicit node wins; `null` hides the medallion; otherwise per-variant default.
    const DefaultIcon = VARIANT_ICON[variant];
    const showMedallion = icon !== null;
    const iconNode =
      icon === undefined ? <DefaultIcon aria-hidden="true" /> : icon;

    const showRetry = typeof onRetry === "function";
    const hasActions = showRetry || children != null;

    // Describe with the description and any ancillary details, so a request id (etc.) is announced
    // alongside the panel. Consumer-supplied aria-describedby always wins.
    const describedByIds =
      [showDescription ? descId : null, details != null ? detailsId : null]
        .filter(Boolean)
        .join(" ") || undefined;

    return (
      <div
        ref={ref}
        // Live region: per the shared contract every ErrorState variant announces assertively
        // (role="alert"). The role is owned by the component (not consumer-overridable) so the
        // announcement semantics stay correct.
        role="alert"
        aria-busy={loading || retrying || undefined}
        aria-labelledby={ariaLabelledbyProp ?? titleId}
        aria-describedby={ariaDescribedbyProp ?? describedByIds}
        data-variant={variant}
        className={cn(errorStateVariants({ surface }), className)}
        {...props}
      >
        {loading ? (
          <ErrorStateSkeleton label={loadingLabel} />
        ) : (
          <>
            {showMedallion ? (
              <span
                className={cn(medallionVariants({ variant }))}
                aria-hidden="true"
              >
                {iconNode}
              </span>
            ) : null}

            <div className="flex max-w-prose flex-col items-center gap-2">
              <TitleTag
                id={ariaLabelledbyProp ? undefined : titleId}
                className="text-balance font-heading text-lg font-semibold tracking-tight text-fg @md/error-state:text-xl"
              >
                {resolvedTitle}
              </TitleTag>

              {showDescription ? (
                <p
                  id={ariaDescribedbyProp ? undefined : descId}
                  className="text-pretty text-sm leading-relaxed text-fg-muted"
                >
                  {resolvedDescription}
                </p>
              ) : null}
            </div>

            {hasActions ? (
              <div className="mt-1 flex flex-col items-center justify-center gap-3 @xs/error-state:flex-row @xs/error-state:flex-wrap">
                {showRetry ? (
                  <Button
                    variant="primary"
                    onClick={onRetry}
                    loading={retrying}
                    leftIcon={<RefreshCw />}
                  >
                    {retryLabel}
                  </Button>
                ) : null}
                {children}
              </div>
            ) : null}

            {details != null ? (
              <div
                id={ariaDescribedbyProp ? undefined : detailsId}
                className="mt-1 text-pretty text-xs text-fg-muted"
              >
                {details}
              </div>
            ) : null}
          </>
        )}
      </div>
    );
  },
);

ErrorState.displayName = "ErrorState";

export { ErrorState, errorStateVariants };
