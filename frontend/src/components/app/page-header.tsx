"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";

import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------------------------------
 * PageHeader — the standard top-of-page header for screens in the apps GODMode generates.
 *
 * Anatomy (top → bottom, left → right):
 *   [ breadcrumb slot ............................................. ]
 *   [ (eyebrow) <h1> title + description ]  [ actions slot (right) ]
 *   [ status banner (error / success / info / warning) ........... ]
 *   [ footer slot — tabs / filters / stats ....................... ]
 *
 * Tokens are law: every color/radius/type value resolves to a semantic utility backed by the
 * generated tailwind/theme.css + src/styles/tokens.css, so dark mode (via [data-theme]) and
 * per-product theming "just work". No raw hex, no arbitrary values, no one-off px. Motion is
 * driven by the --motion-* duration tokens and respects prefers-reduced-motion (globally in
 * tokens.css, plus motion-safe/ motion-reduce guards here). All user-facing copy arrives via
 * props/children for i18n.
 *
 * Responsive: the title block and actions sit side-by-side on wider containers and wrap to a
 * stacked layout on narrow ones. Container-query driven (@container) so it adapts to its own
 * width, not just the viewport — drop it in a sidebar-narrowed main and it still behaves.
 *
 * States (per the shared contract):
 *  - loading  → shape-matched skeleton for eyebrow / title / description / actions.
 *  - error    → `status` with tone="danger" renders an inline alert banner (role="alert").
 *  - success  → `status` with tone="success" renders a polite status banner (role="status").
 *  - empty    → not modeled here; a header always has a title. (Empty-state lives in the page body,
 *               e.g. DataTable's first-run / no-results slots.)
 * -----------------------------------------------------------------------------------------------*/

const pageHeaderVariants = cva(
  // Base: vertical rhythm between breadcrumb, the title/actions row, the status banner, and footer.
  "flex w-full flex-col @container",
  {
    variants: {
      /** Outer spacing rhythm of the whole header block. */
      spacing: {
        none: "gap-0",
        compact: "gap-2",
        default: "gap-3",
        relaxed: "gap-4",
      },
      /** Optional bottom divider that separates the header from the page content below. */
      bordered: {
        true: "border-b border-border pb-4",
        false: "",
      },
    },
    defaultVariants: {
      spacing: "default",
      bordered: false,
    },
  },
);

/** Title/description column vs. actions row arrangement on wide containers. */
const rowVariants = cva("flex flex-col gap-3 @lg:flex-row @lg:gap-6", {
  variants: {
    /** Vertical alignment of the actions slot against the (possibly multi-line) title block. */
    align: {
      start: "@lg:items-start",
      center: "@lg:items-center",
      end: "@lg:items-end",
    },
  },
  defaultVariants: {
    align: "start",
  },
});

const titleVariants = cva(
  "font-heading font-semibold tracking-tight text-fg text-balance",
  {
    variants: {
      size: {
        sm: "text-xl",
        md: "text-2xl",
        lg: "text-3xl",
        xl: "text-4xl",
      },
    },
    defaultVariants: {
      size: "lg",
    },
  },
);

const statusVariants = cva(
  cn(
    "flex items-start gap-2 rounded-card border px-3 py-2 text-sm",
    // Banner appears with a subtle motion-safe fade; reduced-motion users get it instantly.
    "motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-[--motion-fast]",
  ),
  {
    variants: {
      tone: {
        info: "border-border bg-surface text-fg",
        success: "border-success/30 bg-success/10 text-success",
        warning: "border-warning/30 bg-warning/10 text-warning",
        danger: "border-danger/30 bg-danger/10 text-danger",
      },
    },
    defaultVariants: {
      tone: "info",
    },
  },
);

type StatusTone = NonNullable<VariantProps<typeof statusVariants>["tone"]>;

const STATUS_ICON: Record<StatusTone, React.ComponentType<{ className?: string }>> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: AlertCircle,
};

/* -------------------------------------------------------------------------------------------------
 * Props
 * -----------------------------------------------------------------------------------------------*/

export interface PageHeaderStatus {
  /** Banner copy (string or node). Supplied by the consumer for i18n. */
  message: React.ReactNode;
  /** Visual + semantic tone. `danger` → role="alert"; others → role="status". @default "info" */
  tone?: StatusTone;
  /** Optional trailing control (e.g. a Retry button for the error case). */
  action?: React.ReactNode;
  /** Override the leading icon. Pass `null` to omit it. */
  icon?: React.ReactNode;
}

export interface PageHeaderProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "title">,
    VariantProps<typeof pageHeaderVariants> {
  /**
   * The page title. Rendered as the page's `<h1>` (one per screen). Pass a string or node.
   * Required — every screen needs a heading for both visual hierarchy and the a11y tree.
   */
  title: React.ReactNode;
  /** Visual size of the title. Does not change the heading level. @default "lg" */
  titleSize?: VariantProps<typeof titleVariants>["size"];
  /**
   * Optional short overline rendered above the title (e.g. a section name or category).
   * Decorative supporting text — keep it brief.
   */
  eyebrow?: React.ReactNode;
  /** Optional supporting copy rendered under the title. */
  description?: React.ReactNode;
  /**
   * Optional breadcrumb region rendered above the title. Pass your `<Breadcrumb>` component.
   * Wrapped in a `<nav>` landmark; label it via `breadcrumbLabel` for assistive tech.
   */
  breadcrumb?: React.ReactNode;
  /** Accessible name for the breadcrumb `<nav>` landmark (i18n). @default "Breadcrumb" */
  breadcrumbLabel?: string;
  /**
   * Right-aligned actions (buttons, menus). Rendered in a flex row that wraps; on narrow
   * containers it drops below the title. While `loading`, an action-shaped skeleton replaces it.
   */
  actions?: React.ReactNode;
  /**
   * Vertical alignment of the actions slot relative to the title block on wide containers.
   * @default "start"
   */
  actionsAlign?: VariantProps<typeof rowVariants>["align"];
  /**
   * Inline status banner shown below the title/actions row — the component's error and success
   * states. `tone="danger"` renders an assertive `role="alert"`; every other tone renders a
   * polite `role="status"`. Hidden while `loading`.
   */
  status?: PageHeaderStatus;
  /**
   * Optional content rendered below the status banner (e.g. a tab bar, filter chips, or a stats
   * strip). Spans the full width. Hidden while `loading`.
   */
  children?: React.ReactNode;
  /**
   * Render the title via Radix `Slot` instead of an `<h1>`. Use when the consumer must supply
   * its own heading element (e.g. a link-wrapped title) while keeping header styling. The child
   * is responsible for being a heading. @default false
   */
  asChild?: boolean;
  /**
   * Loading state — swaps the eyebrow, title, description, and actions for shape-matched
   * skeletons. The breadcrumb, status, and footer slots are hidden while loading. @default false
   */
  loading?: boolean;
  /** Accessible label for the loading skeleton's status region (i18n). @default "Loading" */
  loadingLabel?: string;
}

/* -------------------------------------------------------------------------------------------------
 * Status banner
 * -----------------------------------------------------------------------------------------------*/

function PageHeaderStatusBanner({ message, tone = "info", action, icon }: PageHeaderStatus) {
  const Icon = STATUS_ICON[tone];
  const isAlert = tone === "danger";

  return (
    <div
      className={cn(statusVariants({ tone }))}
      role={isAlert ? "alert" : "status"}
      aria-live={isAlert ? "assertive" : "polite"}
    >
      {icon === null ? null : (
        <span className="mt-0.5 shrink-0" aria-hidden="true">
          {icon ?? <Icon className="size-4" />}
        </span>
      )}
      <span className="min-w-0 flex-1 text-pretty">{message}</span>
      {action != null && action !== false ? (
        <span className="-my-1 ml-2 shrink-0">{action}</span>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Skeleton (shape-matched to the resolved layout)
 * -----------------------------------------------------------------------------------------------*/

function PageHeaderSkeleton({
  hasEyebrow,
  hasDescription,
  hasActions,
  align,
  titleSize,
  label,
}: {
  hasEyebrow: boolean;
  hasDescription: boolean;
  hasActions: boolean;
  align: NonNullable<VariantProps<typeof rowVariants>["align"]>;
  titleSize: NonNullable<VariantProps<typeof titleVariants>["size"]>;
  label: string;
}) {
  // Match the title skeleton height to the chosen title size so the layout doesn't jump on load.
  const titleHeight =
    titleSize === "sm"
      ? "h-7"
      : titleSize === "md"
        ? "h-8"
        : titleSize === "lg"
          ? "h-9"
          : "h-10";

  return (
    <div
      className={cn(rowVariants({ align }))}
      role="status"
      aria-label={label}
      aria-busy="true"
    >
      <div className="flex min-w-0 flex-col gap-2">
        {hasEyebrow ? (
          <div className="h-3 w-24 max-w-full rounded-input bg-surface motion-safe:animate-pulse" />
        ) : null}
        <div
          className={cn(
            "w-56 max-w-full rounded-input bg-surface motion-safe:animate-pulse",
            titleHeight,
          )}
        />
        {hasDescription ? (
          <div className="h-4 w-80 max-w-full rounded-input bg-surface motion-safe:animate-pulse" />
        ) : null}
      </div>
      {hasActions ? (
        <div className="flex shrink-0 items-center gap-2 @lg:ml-auto">
          <div className="h-10 w-24 rounded-button bg-surface motion-safe:animate-pulse" />
          <div className="h-10 w-28 rounded-button bg-surface motion-safe:animate-pulse" />
        </div>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * PageHeader
 * -----------------------------------------------------------------------------------------------*/

const PageHeader = React.forwardRef<HTMLElement, PageHeaderProps>(
  (
    {
      className,
      title,
      titleSize = "lg",
      eyebrow,
      description,
      breadcrumb,
      breadcrumbLabel = "Breadcrumb",
      actions,
      actionsAlign = "start",
      status,
      children,
      asChild = false,
      loading = false,
      loadingLabel = "Loading",
      spacing,
      bordered,
      ...props
    },
    ref,
  ) => {
    const descriptionId = React.useId();
    const hasEyebrow = eyebrow != null && eyebrow !== false;
    const hasDescription = description != null && description !== false;
    const hasActions = actions != null && actions !== false;
    const align = actionsAlign ?? "start";

    const TitleTag = asChild ? Slot : "h1";

    return (
      <header
        ref={ref}
        className={cn(pageHeaderVariants({ spacing, bordered }), className)}
        {...props}
      >
        {/* Breadcrumb landmark — hidden while loading to avoid stale context flashing. */}
        {breadcrumb != null && breadcrumb !== false && !loading ? (
          <nav aria-label={breadcrumbLabel} className="min-w-0">
            {breadcrumb}
          </nav>
        ) : null}

        {loading ? (
          <PageHeaderSkeleton
            hasEyebrow={hasEyebrow}
            hasDescription={hasDescription}
            hasActions={hasActions}
            align={align}
            titleSize={titleSize ?? "lg"}
            label={loadingLabel}
          />
        ) : (
          <div className={cn(rowVariants({ align }))}>
            {/* Title + description column. min-w-0 lets long titles wrap/truncate instead of
                overflowing the actions slot. */}
            <div className="flex min-w-0 flex-col gap-1">
              {hasEyebrow ? (
                <p className="text-xs font-medium uppercase tracking-wide text-fg-muted">
                  {eyebrow}
                </p>
              ) : null}
              <TitleTag
                className={cn(titleVariants({ size: titleSize }))}
                aria-describedby={hasDescription ? descriptionId : undefined}
              >
                {title}
              </TitleTag>
              {hasDescription ? (
                <p
                  id={descriptionId}
                  className="max-w-prose text-sm text-fg-muted text-pretty @md:text-base"
                >
                  {description}
                </p>
              ) : null}
            </div>

            {/* Actions slot. Pushed right on wide containers; wraps on its own when crowded. */}
            {hasActions ? (
              <div className="flex shrink-0 flex-wrap items-center gap-2 @lg:ml-auto @lg:justify-end">
                {actions}
              </div>
            ) : null}
          </div>
        )}

        {/* Status banner (error / success / info / warning). Hidden while loading. */}
        {status != null && status.message != null && status.message !== false && !loading ? (
          <PageHeaderStatusBanner {...status} />
        ) : null}

        {/* Footer slot (tabs / filters / stats). Hidden while loading. */}
        {children != null && children !== false && !loading ? (
          <div className="min-w-0">{children}</div>
        ) : null}
      </header>
    );
  },
);

PageHeader.displayName = "PageHeader";

export { PageHeader, pageHeaderVariants, titleVariants, statusVariants };