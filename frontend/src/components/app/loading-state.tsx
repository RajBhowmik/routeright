"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------------------------------
 * LoadingState — the canonical "this region is loading" affordance for generated apps.
 *
 * Two variants:
 *   • skeleton — shape-matched placeholder blocks (lines / circles / rectangles) built from the
 *     exported <Skeleton> subcomponent. Use when you know the shape of what's coming so the layout
 *     doesn't jump on load (lists, cards, tables, media).
 *   • spinner  — an indeterminate spinner with an optional caption. Use for short, shapeless waits
 *     (a submit round-trip, a route transition) where a skeleton would be noisier than the content.
 *
 * Accessibility:
 *   • The root is role=\"status\" + aria-busy + aria-live=\"polite\", so assistive tech announces the
 *     wait without stealing focus. Exactly one accessible text node lives in the status region: the
 *     visible spinner caption when present, otherwise a visually-hidden label (default \"Loading\").
 *     This avoids double announcements (e.g. \"Loading Loading\") from a redundant sr-only label.
 *   • Decorative placeholder blocks and the spinner glyph are aria-hidden — the status region's
 *     accessible name carries the meaning, never the shimmer.
 *
 * Reduced motion (WCAG 2.3.3): the skeleton shimmer and the spinner rotation are gated behind
 * `motion-safe:` so users with prefers-reduced-motion get a calm, static placeholder (and a static
 * glyph) instead of animation. No layout-shifting motion is ever used.
 *
 * Tokens are law: every color/radius/type value resolves to a semantic utility backed by the
 * generated tailwind/theme.css + src/styles/tokens.css, so dark mode (via [data-theme]) and
 * per-product theming \"just work\". No raw hex, no arbitrary values, no one-off px. All user-facing
 * copy arrives via props for i18n.
 *
 * Responsive / container-query friendly: blocks size with width/height utilities and stretch to
 * their slot, so the same skeleton reads correctly in a narrow column or a full-width hero.
 * -----------------------------------------------------------------------------------------------*/

/* -------------------------------------------------------------------------------------------------
 * Skeleton — the shared placeholder primitive.
 *
 * One token-driven block (`bg-fg/10`, radius from the input token) whose shimmer only runs under
 * motion-safe. `shape` is sugar for the common geometries; pass width/height via className.
 * -----------------------------------------------------------------------------------------------*/

const skeletonVariants = cva(
  // Base: neutral fill on top of any surface; shimmer is motion-gated so reduced-motion is static.
  "block shrink-0 bg-fg/10 motion-safe:animate-pulse",
  {
    variants: {
      shape: {
        /** A text line. Pair with a width utility (w-3/4, w-full…) via className. */
        line: "h-4 w-full rounded-input",
        /** A circle — avatars, icon slots, status dots. Set the size via className (e.g. size-10). */
        circle: "size-10 rounded-full",
        /** A rectangle — media, thumbnails, chart areas. Size via className. */
        rect: "h-24 w-full rounded-input",
        /** A button-shaped block. */
        button: "h-10 w-28 rounded-button",
      },
    },
    defaultVariants: {
      shape: "line",
    },
  },
);

export interface SkeletonProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children">,
    VariantProps<typeof skeletonVariants> {}

/**
 * A single shape-matched placeholder block. Always decorative (aria-hidden): the surrounding
 * LoadingState's status region carries the accessible \"Loading\" announcement, so individual blocks
 * must not add noise to the a11y tree.
 */
const Skeleton = React.forwardRef<HTMLDivElement, SkeletonProps>(
  ({ className, shape, ...props }, ref) => {
    return (
      <div
        ref={ref}
        aria-hidden="true"
        className={cn(skeletonVariants({ shape }), className)}
        {...props}
      />
    );
  },
);
Skeleton.displayName = "Skeleton";

/* -------------------------------------------------------------------------------------------------
 * Spinner — the indeterminate glyph used by the spinner variant (and reusable standalone).
 * -----------------------------------------------------------------------------------------------*/

const spinnerSizes = {
  sm: "size-4",
  md: "size-6",
  lg: "size-8",
} as const;

export type SpinnerSize = keyof typeof spinnerSizes;

export interface SpinnerProps
  extends Omit<React.SVGAttributes<SVGSVGElement>, "children"> {
  /** Glyph size. @default \"md\" */
  size?: SpinnerSize;
}

/**
 * The bare spinner glyph. Decorative by default (aria-hidden) — wrap it in a status region (as
 * LoadingState does) to announce the wait. Rotation runs only under motion-safe; reduced-motion
 * users see a static ring.
 */
const Spinner = React.forwardRef<SVGSVGElement, SpinnerProps>(
  ({ className, size = "md", ...props }, ref) => {
    return (
      <Loader2
        ref={ref}
        aria-hidden="true"
        focusable="false"
        className={cn(
          "shrink-0 text-current motion-safe:animate-spin",
          spinnerSizes[size],
          className,
        )}
        {...props}
      />
    );
  },
);
Spinner.displayName = "Spinner";

/* -------------------------------------------------------------------------------------------------
 * LoadingState
 * -----------------------------------------------------------------------------------------------*/

const loadingStateVariants = cva("text-fg", {
  variants: {
    variant: {
      skeleton: "block w-full",
      spinner: "flex flex-col items-center justify-center gap-3 text-fg-muted",
    },
  },
  defaultVariants: {
    variant: "skeleton",
  },
});

type LoadingStateOwnProps = {
  /**
   * Which affordance to render. `skeleton` is shape-matched placeholder blocks; `spinner` is an
   * indeterminate glyph with an optional caption. @default \"skeleton\"
   */
  variant?: NonNullable<VariantProps<typeof loadingStateVariants>["variant"]>;
  /**
   * Accessible label for the status region. Rendered visually-hidden when no other visible status
   * text is present; for the spinner variant it also doubles as the visible caption when `caption`
   * is omitted. i18n. @default \"Loading\"
   */
  label?: string;
  /**
   * Optional visible caption under the spinner (spinner variant only). Falls back to `label` when
   * omitted; pass `null` to render the spinner with no visible text. i18n.
   */
  caption?: React.ReactNode;
  /** Spinner glyph size (spinner variant only). @default \"md\" */
  spinnerSize?: SpinnerSize;
  /**
   * Skeleton convenience: render this many repeated rows (skeleton variant only) when no custom
   * `children` are provided. Each row is a label line + a full-width body line. @default 3
   */
  rows?: number;
  /**
   * Custom skeleton layout (skeleton variant only). Compose exported <Skeleton> blocks to match the
   * exact shape of the incoming content. When provided, `rows` is ignored.
   */
  children?: React.ReactNode;
};

export interface LoadingStateProps
  extends Omit<
      React.HTMLAttributes<HTMLDivElement>,
      keyof LoadingStateOwnProps | "role"
    >,
    LoadingStateOwnProps {}

/** Default shape-matched skeleton: `rows` stacked groups of a short label line + a body line. */
function DefaultSkeletonRows({ rows }: { rows: number }) {
  const count = Math.max(1, Math.floor(rows));
  return (
    <div className="flex w-full flex-col gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex w-full flex-col gap-2">
          <Skeleton shape="line" className="h-3 w-1/3" />
          <Skeleton shape="line" className="w-full" />
        </div>
      ))}
    </div>
  );
}

/**
 * LoadingState announces and visualizes a pending region. Render it in place of the eventual
 * content while data loads, then swap it for the real UI when ready.
 */
const LoadingState = React.forwardRef<HTMLDivElement, LoadingStateProps>(
  (
    {
      className,
      variant = "skeleton",
      label = "Loading",
      caption,
      spinnerSize = "md",
      rows = 3,
      children,
      ...props
    },
    ref,
  ) => {
    // Spinner caption: explicit `caption` wins; `null` opts out; otherwise mirror the label so the
    // wait is visible as well as announced.
    const visibleCaption = caption === undefined ? label : caption;

    // The status region must expose exactly one accessible text node, or screen readers announce it
    // twice (e.g. \"Loading Loading\"). When the spinner shows a visible caption, that caption already
    // carries the announcement, so the visually-hidden label is suppressed; otherwise (skeleton, or a
    // captionless spinner) the sr-only label is the region's only accessible name.
    const hasVisibleStatusText = variant === "spinner" && visibleCaption != null;

    return (
      <div
        ref={ref}
        role="status"
        aria-busy="true"
        aria-live="polite"
        className={cn(loadingStateVariants({ variant }), className)}
        {...props}
      >
        {variant === "spinner" ? (
          <>
            <Spinner size={spinnerSize} />
            {visibleCaption != null ? (
              <p className="text-sm font-medium text-fg-muted text-pretty">
                {visibleCaption}
              </p>
            ) : null}
          </>
        ) : children != null ? (
          children
        ) : (
          <DefaultSkeletonRows rows={rows} />
        )}

        {/* Accessible name for the status region — only when no visible status text already carries it. */}
        {hasVisibleStatusText ? null : <span className="sr-only">{label}</span>}
      </div>
    );
  },
);

LoadingState.displayName = "LoadingState";

export { LoadingState, loadingStateVariants, Skeleton, skeletonVariants, Spinner };
