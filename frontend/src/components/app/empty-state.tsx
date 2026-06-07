"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Inbox, SearchX, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------------------------------
 * EmptyState — the standard "nothing here (yet)" placeholder for screens, panels, lists, and
 * table/card bodies in the apps GODMode generates.
 *
 * Anatomy (top → bottom, centered):
 *   [ icon medallion ]
 *   <title>
 *   description
 *   [ primary CTA ] [ secondary CTA ]
 *
 * Two intents (the spec's variants), which only change the DEFAULT icon + DEFAULT copy:
 *   - "first-run"  → the user has no data yet. Encouraging, action-forward (e.g. "Create your
 *                    first project"). Default icon: Inbox.
 *   - "no-results" → a search/filter returned nothing. Recovery-forward (e.g. "Clear filters").
 *                    Default icon: SearchX.
 * The consumer always overrides copy via props for i18n; the defaults exist so a bare
 * `<EmptyState variant="no-results" />` still reads sensibly during prototyping.
 *
 * Tokens are law: every color/radius/type value resolves to a semantic utility backed by the
 * generated tailwind/theme.css + src/styles/tokens.css, so dark mode (via [data-theme]) and
 * per-product theming "just work". No raw hex, no arbitrary values, no one-off px. Motion is
 * driven by the --motion-* duration tokens and respects prefers-reduced-motion (globally in
 * tokens.css, plus motion-safe guards here). All user-facing copy arrives via props for i18n.
 *
 * Responsive / container-query friendly (@container): the icon medallion, type scale, and the
 * gap between CTAs scale up at wider container widths, so the same component reads well inside a
 * narrow table cell, a card body, or a full-page hero slot. CTAs stack on narrow containers and
 * sit side-by-side on wider ones.
 *
 * a11y: rendered as a <section> with role="status" + aria-live="polite" so assistive tech is
 * notified when a region transitions to empty (e.g. after a filter clears the list). The icon is
 * decorative (aria-hidden). The title is wired to the section via aria-labelledby and the
 * description via aria-describedby. The primary CTA gets a stable id-able focus ring; CTAs are
 * passed in by the consumer (Button), so their own a11y applies.
 * -----------------------------------------------------------------------------------------------*/

const emptyStateVariants = cva(
  // Base: centered column. @container lets the layout respond to its OWN width, not the viewport.
  [
    "@container/empty flex w-full flex-col items-center justify-center text-center",
    // Appears with a subtle motion-safe fade; reduced-motion users get it instantly.
    "motion-safe:animate-in motion-safe:fade-in-0",
    "[animation-duration:var(--motion-fast)] [animation-timing-function:var(--ease-standard)]",
  ].join(" "),
  {
    variants: {
      /** Vertical padding + inter-element rhythm. Tighten inside dense cells, relax in heroes. */
      size: {
        sm: "gap-2 px-4 py-6",
        md: "gap-3 px-6 py-10 @md/empty:py-12",
        lg: "gap-4 px-6 py-12 @md/empty:py-16",
      },
      /**
       * `card` wraps the block in a dashed surface tile — the canonical first-run affordance for an
       * empty panel. `plain` is bare, for table/list bodies that already sit inside a bordered shell.
       */
      surface: {
        plain: "",
        card: "rounded-card border border-dashed border-border bg-surface/40",
      },
    },
    defaultVariants: {
      size: "md",
      surface: "plain",
    },
  },
);

const medallionVariants = cva(
  [
    "flex shrink-0 items-center justify-center rounded-full",
    "border border-border bg-surface text-fg-muted",
  ].join(" "),
  {
    variants: {
      size: {
        sm: "size-10 [&_svg]:size-5",
        // The icon glyph scales up once the container itself is wide enough.
        md: "size-12 [&_svg]:size-6 @md/empty:size-14 @md/empty:[&_svg]:size-7",
        lg: "size-14 [&_svg]:size-7 @md/empty:size-16 @md/empty:[&_svg]:size-8",
      },
    },
    defaultVariants: { size: "md" },
  },
);

const titleVariants = cva(
  "font-heading font-semibold tracking-tight text-fg text-balance",
  {
    variants: {
      size: {
        sm: "text-sm",
        md: "text-base @md/empty:text-lg",
        lg: "text-lg @md/empty:text-xl",
      },
    },
    defaultVariants: { size: "md" },
  },
);

const descriptionVariants = cva(
  "max-w-prose text-fg-muted text-pretty",
  {
    variants: {
      size: {
        sm: "text-xs",
        md: "text-sm",
        lg: "text-sm @md/empty:text-base",
      },
    },
    defaultVariants: { size: "md" },
  },
);

/* -------------------------------------------------------------------------------------------------
 * Variant → default presentation. Copy defaults are intentionally minimal; real apps pass i18n
 * strings via props. The icon defaults mirror DataTable's first-run (Inbox) / no-results (SearchX).
 * -----------------------------------------------------------------------------------------------*/

export type EmptyStateVariant = "first-run" | "no-results";

const VARIANT_DEFAULT_ICON: Record<EmptyStateVariant, LucideIcon> = {
  "first-run": Inbox,
  "no-results": SearchX,
};

const VARIANT_DEFAULT_TITLE: Record<EmptyStateVariant, string> = {
  "first-run": "Nothing here yet",
  "no-results": "No results found",
};

const VARIANT_DEFAULT_DESCRIPTION: Record<EmptyStateVariant, string> = {
  "first-run": "Get started by creating your first item.",
  "no-results": "Try adjusting your search or filters.",
};

/* -------------------------------------------------------------------------------------------------
 * Props
 * -----------------------------------------------------------------------------------------------*/

type EmptyStateOwnProps = {
  /**
   * Intent of the empty state. Only changes the DEFAULT icon + DEFAULT copy:
   *  - "first-run"  → no data yet (encouraging, action-forward). Default icon: Inbox.
   *  - "no-results" → a search/filter matched nothing (recovery-forward). Default icon: SearchX.
   * @default "first-run"
   */
  variant?: EmptyStateVariant;
  /**
   * Leading icon, shown inside a circular medallion. Pass a lucide node (e.g. `<FolderPlus />`).
   * Decorative — hidden from the a11y tree; the title carries the meaning. Pass `null` to omit the
   * medallion entirely. When omitted (`undefined`), a variant-appropriate default icon is used.
   */
  icon?: React.ReactNode;
  /**
   * Headline. i18n — supply a translated string/node. Falls back to a variant-appropriate default
   * when omitted, so a bare `<EmptyState />` still renders sensibly.
   */
  title?: React.ReactNode;
  /**
   * Supporting copy under the title. i18n. Falls back to a variant default; pass `null` to omit.
   */
  description?: React.ReactNode;
  /**
   * Primary call-to-action slot — pass your `<Button>` (e.g. "Create project", "Clear filters").
   * Rendered first / most prominent in the CTA row.
   */
  primaryAction?: React.ReactNode;
  /**
   * Secondary call-to-action slot — pass a lower-emphasis `<Button variant="secondary">` or a link
   * (e.g. "Import", "Learn more"). Rendered after the primary action.
   */
  secondaryAction?: React.ReactNode;
};

export interface EmptyStateProps
  extends Omit<React.HTMLAttributes<HTMLElement>, keyof EmptyStateOwnProps | "title">,
    VariantProps<typeof emptyStateVariants>,
    EmptyStateOwnProps {}

/* -------------------------------------------------------------------------------------------------
 * EmptyState
 * -----------------------------------------------------------------------------------------------*/

const EmptyState = React.forwardRef<HTMLElement, EmptyStateProps>(
  (
    {
      className,
      size,
      surface,
      variant = "first-run",
      icon,
      title,
      description,
      primaryAction,
      secondaryAction,
      "aria-labelledby": ariaLabelledbyProp,
      "aria-describedby": ariaDescribedbyProp,
      ...props
    },
    ref,
  ) => {
    const titleId = React.useId();
    const descriptionId = React.useId();
    const resolvedSize = size ?? "md";

    // Resolve copy + icon: explicit prop wins; otherwise fall back to the variant default.
    // `null` is an explicit "omit" signal for icon/description (distinct from `undefined`).
    const DefaultIcon = VARIANT_DEFAULT_ICON[variant];
    const resolvedIcon =
      icon === undefined ? <DefaultIcon strokeWidth={1.5} aria-hidden="true" /> : icon;
    const resolvedTitle = title ?? VARIANT_DEFAULT_TITLE[variant];
    const resolvedDescription =
      description === undefined ? VARIANT_DEFAULT_DESCRIPTION[variant] : description;

    const hasIcon = resolvedIcon !== null && resolvedIcon !== false;
    const hasDescription =
      resolvedDescription != null && resolvedDescription !== false;
    const hasPrimary = primaryAction != null && primaryAction !== false;
    const hasSecondary = secondaryAction != null && secondaryAction !== false;
    const hasActions = hasPrimary || hasSecondary;

    return (
      <section
        ref={ref}
        // role=status + polite live region: announce when a region becomes empty (e.g. filters
        // clear a list). Named by the title, described by the description.
        role="status"
        aria-live="polite"
        aria-labelledby={ariaLabelledbyProp ?? titleId}
        aria-describedby={
          ariaDescribedbyProp ?? (hasDescription ? descriptionId : undefined)
        }
        className={cn(emptyStateVariants({ size: resolvedSize, surface }), className)}
        {...props}
      >
        {hasIcon ? (
          <span className={cn(medallionVariants({ size: resolvedSize }))} aria-hidden="true">
            {resolvedIcon}
          </span>
        ) : null}

        <div className="flex max-w-prose flex-col gap-1">
          <p id={ariaLabelledbyProp ? undefined : titleId} className={cn(titleVariants({ size: resolvedSize }))}>
            {resolvedTitle}
          </p>
          {hasDescription ? (
            <p
              id={ariaDescribedbyProp ? undefined : descriptionId}
              className={cn(descriptionVariants({ size: resolvedSize }))}
            >
              {resolvedDescription}
            </p>
          ) : null}
        </div>

        {hasActions ? (
          // Stack on narrow containers; row on wider ones. Primary first; both stretch to full
          // width when stacked so touch targets stay comfortable (>= 44px tall via the Button).
          <div
            className={cn(
              "mt-2 flex w-full flex-col items-stretch justify-center gap-2",
              "@xs/empty:w-auto @xs/empty:flex-row @xs/empty:items-center @md/empty:gap-3",
            )}
          >
            {hasPrimary ? primaryAction : null}
            {hasSecondary ? secondaryAction : null}
          </div>
        ) : null}
      </section>
    );
  },
);

EmptyState.displayName = "EmptyState";

export {
  EmptyState,
  emptyStateVariants,
  medallionVariants as emptyStateMedallionVariants,
  titleVariants as emptyStateTitleVariants,
};
