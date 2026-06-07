"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import {
  AlertTriangle,
  Minus,
  TrendingDown,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------------------------------
 * MetricCard — the standard KPI / stat tile for dashboards in generated apps.
 *
 * Anatomy (top → bottom):
 *   [ icon ]  label .......................... [ header slot ]
 *   value                                       [ delta: ↑ +12.4% ]
 *   sparkline slot (optional)
 *   footer / supporting copy (optional)
 *
 * Tokens are law: every color/radius/type value resolves to a semantic utility backed by the
 * generated tailwind/theme.css + src/styles/tokens.css, so dark mode (via [data-theme]) and
 * per-product theming "just work". No raw hex, no arbitrary values, no one-off px. Motion is
 * driven by the --motion-* duration tokens and respects prefers-reduced-motion (globally in
 * tokens.css). All user-facing copy arrives via props for i18n.
 *
 * Direction is never encoded by color alone (WCAG 1.4.1): a delta always pairs a trend icon and
 * an explicit +/- sign with the color, plus an sr-only direction word for assistive tech.
 *
 * Responsive / container-query friendly: the value scales up at wider container widths via
 * @container using the named container breakpoints (@sm / @md), so a card reads well in both a
 * 4-up grid and a full-width hero slot.
 * -----------------------------------------------------------------------------------------------*/

const cardVariants = cva(
  // Base: surface tile with the standard card radius, border, and a hover affordance reserved for
  // the interactive (asButton / linked) form. Motion is color-only to avoid layout shift.
  // The transition duration/timing reference the --motion-* / --ease-* tokens directly (the
  // contract's sanctioned "transition utilities driven by --motion-* durations"); they are
  // token references, not magic values.
  [
    "@container/metric relative flex flex-col rounded-card border border-border bg-surface text-fg",
    "transition-colors [transition-duration:var(--motion-fast)] [transition-timing-function:var(--ease-standard)]",
  ].join(" "),
  {
    variants: {
      size: {
        sm: "gap-1.5 p-4",
        md: "gap-2 p-5",
        lg: "gap-3 p-6",
      },
      /** Interactive affordances applied when the card is a link/button trigger. */
      interactive: {
        true: [
          "cursor-pointer text-left",
          "hover:bg-fg/5 active:bg-fg/10",
          "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
        ].join(" "),
        false: "",
      },
    },
    defaultVariants: {
      size: "md",
      interactive: false,
    },
  },
);

const valueVariants = cva(
  "font-heading font-semibold leading-none tracking-tight tabular-nums text-balance text-fg",
  {
    variants: {
      size: {
        // Scales up once the card's own container is wide enough (not the viewport), using the
        // named container breakpoints (@sm ≈ 24rem, @md ≈ 28rem) so no arbitrary length leaks in.
        sm: "text-2xl @sm/metric:text-3xl",
        md: "text-3xl @md/metric:text-4xl",
        lg: "text-4xl",
      },
    },
    defaultVariants: { size: "md" },
  },
);

/* -------------------------------------------------------------------------------------------------
 * Delta
 * -----------------------------------------------------------------------------------------------*/

export type MetricDeltaDirection = "up" | "down" | "neutral";

export interface MetricDelta {
  /**
   * Trend direction. Drives the icon, the leading sign, and the sr-only direction word.
   * `neutral` shows a flat line and no sign.
   */
  direction: MetricDeltaDirection;
  /**
   * Pre-formatted, i18n-ready magnitude WITHOUT a leading sign — e.g. "12.4%", "1,204",
   * "$3.2k". The component adds the + / − sign based on `direction` so the data stays locale
   * agnostic. Optional: a direction with no value renders just the icon (e.g. a bare trend glyph).
   */
  value?: React.ReactNode;
  /**
   * Accessible word for the direction, read before the value (e.g. "Increased", "Decreased",
   * "No change"). i18n. @default derived English ("Up" / "Down" / "No change")
   */
  srLabel?: string;
}

/**
 * Maps a delta to its tone. Color is supplementary to the icon + sign, never the only signal.
 * `invertDelta` swaps the good/bad mapping for metrics where a decrease is positive
 * (churn, latency, cost, bounce rate, …).
 */
function deltaTone(direction: MetricDeltaDirection, invert: boolean): string {
  if (direction === "neutral") return "text-fg-muted";
  const isGood = invert ? direction === "down" : direction === "up";
  return isGood ? "text-success" : "text-danger";
}

const DELTA_ICON: Record<MetricDeltaDirection, LucideIcon> = {
  up: TrendingUp,
  down: TrendingDown,
  neutral: Minus,
};

const DELTA_DEFAULT_LABEL: Record<MetricDeltaDirection, string> = {
  up: "Up",
  down: "Down",
  neutral: "No change",
};

const DELTA_SIGN: Record<MetricDeltaDirection, string> = {
  up: "+",
  down: "−", // U+2212 MINUS SIGN — typographically correct vs. the hyphen-minus.
  neutral: "",
};

/* -------------------------------------------------------------------------------------------------
 * Built-in Sparkline (optional convenience; consumers may pass any node to the `sparkline` slot)
 * -----------------------------------------------------------------------------------------------*/

export interface SparklineProps extends React.SVGAttributes<SVGSVGElement> {
  /** Series of numeric points. Fewer than 2 points renders nothing. */
  data: number[];
  /** Stroke token class. @default "stroke-chart-1" */
  colorClassName?: string;
  /** Fill the area under the line with a faded band of the same series color. @default true */
  area?: boolean;
}

/**
 * A token-driven, dependency-free sparkline. Decorative by default (aria-hidden) since the trend
 * is summarized by the delta; pass `role="img"` + `aria-label` via props to expose it.
 */
const Sparkline = React.forwardRef<SVGSVGElement, SparklineProps>(
  (
    { data, colorClassName = "stroke-chart-1", area = true, className, ...props },
    ref,
  ) => {
    // viewBox uses a unitless coordinate space so the SVG scales fluidly to its slot — no px.
    const W = 100;
    const H = 32;

    const path = React.useMemo(() => {
      if (data.length < 2) return null;
      const min = Math.min(...data);
      const max = Math.max(...data);
      const span = max - min || 1;
      const step = W / (data.length - 1);
      const points = data.map((d, i) => {
        const x = i * step;
        // Inset 2 units top/bottom so the stroke isn't clipped at the extremes.
        const y = H - 2 - ((d - min) / span) * (H - 4);
        return [x, y] as const;
      });
      const line = points
        .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`)
        .join(" ");
      const fill = `${line} L${W},${H} L0,${H} Z`;
      return { line, fill };
    }, [data]);

    if (!path) return null;

    return (
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className={cn("h-8 w-full overflow-visible", colorClassName, className)}
        aria-hidden={props["aria-label"] ? undefined : true}
        focusable="false"
        {...props}
      >
        {area ? (
          <path d={path.fill} className="fill-current opacity-10" stroke="none" />
        ) : null}
        <path
          d={path.line}
          fill="none"
          className="stroke-current"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    );
  },
);
Sparkline.displayName = "Sparkline";

/* -------------------------------------------------------------------------------------------------
 * Props
 * -----------------------------------------------------------------------------------------------*/

type MetricCardOwnProps = {
  /** Metric name shown above the value (e.g. "Monthly recurring revenue"). i18n. */
  label: React.ReactNode;
  /**
   * The headline value. Pass a pre-formatted, locale-aware string/node (e.g. "$48,250", "1.2k",
   * "98.4%") — the component does not format numbers so currency/locale stay in the consumer's
   * control.
   */
  value: React.ReactNode;
  /** Optional leading icon (lucide node). Decorative — hidden from the a11y tree. */
  icon?: React.ReactNode;
  /** Optional change indicator. See {@link MetricDelta}. */
  delta?: MetricDelta;
  /**
   * Inverts the delta's good/bad color mapping so a *decrease* reads as positive. Use for metrics
   * where lower is better (churn, cost, latency, bounce rate). @default false
   */
  invertDelta?: boolean;
  /** Optional caption under the delta (e.g. "vs. last 30 days"). i18n. */
  deltaCaption?: React.ReactNode;
  /**
   * Optional sparkline / mini-chart slot rendered under the value. Pass the exported
   * {@link Sparkline} or any node. Treated as decorative supporting context.
   */
  sparkline?: React.ReactNode;
  /** Optional top-right slot (e.g. a period menu or info tooltip trigger). */
  header?: React.ReactNode;
  /** Optional supporting copy / footer rendered at the bottom of the card. i18n. */
  footer?: React.ReactNode;
  /**
   * Loading state — replaces the body with a shape-matched skeleton and sets aria-busy.
   * @default false
   */
  loading?: boolean;
  /**
   * Error state — replaces the value/delta with an inline error message. Use `errorMessage`
   * for the copy. The label and header still render so the card keeps its identity. @default false
   */
  error?: boolean;
  /** Error copy shown when `error` is true. i18n. @default "Couldn't load" */
  errorMessage?: React.ReactNode;
  /**
   * Empty / no-data state copy shown in place of the value when `value` is null/undefined and not
   * loading or errored (e.g. a metric with no readings yet). i18n. @default "—"
   */
  emptyLabel?: React.ReactNode;
  /** Accessible label for the loading skeleton region. i18n. @default "Loading" */
  loadingLabel?: string;
};

export interface MetricCardProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, keyof MetricCardOwnProps>,
    VariantProps<typeof cardVariants>,
    MetricCardOwnProps {}

/* -------------------------------------------------------------------------------------------------
 * Skeleton (shape-matched to the resolved layout)
 * -----------------------------------------------------------------------------------------------*/

function MetricCardSkeleton({
  size,
  hasIcon,
  hasDelta,
  hasSparkline,
  hasFooter,
  label,
}: {
  size: NonNullable<VariantProps<typeof cardVariants>["size"]>;
  hasIcon: boolean;
  hasDelta: boolean;
  hasSparkline: boolean;
  hasFooter: boolean;
  label: string;
}) {
  // Match the value skeleton height to the chosen size so the layout doesn't jump on load.
  const valueHeight = size === "sm" ? "h-7" : size === "md" ? "h-9" : "h-10";
  const block = "rounded-input bg-fg/10 motion-safe:animate-pulse";

  return (
    <div
      className="flex flex-col gap-2"
      role="status"
      aria-busy="true"
    >
      <div className="flex items-center gap-2" aria-hidden="true">
        {hasIcon ? <div className={cn("size-5 shrink-0 rounded-button bg-fg/10 motion-safe:animate-pulse")} /> : null}
        <div className={cn("h-4 w-24 max-w-full", block)} />
      </div>
      <div className={cn("w-32 max-w-full", valueHeight, block)} aria-hidden="true" />
      {hasDelta ? <div className={cn("h-4 w-20", block)} aria-hidden="true" /> : null}
      {hasSparkline ? <div className={cn("mt-1 h-8 w-full", block)} aria-hidden="true" /> : null}
      {hasFooter ? <div className={cn("h-3 w-40 max-w-full", block)} aria-hidden="true" /> : null}
      <span className="sr-only">{label}</span>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * MetricCard
 * -----------------------------------------------------------------------------------------------*/

const MetricCard = React.forwardRef<HTMLDivElement, MetricCardProps>(
  (
    {
      className,
      size,
      label,
      value,
      icon,
      delta,
      invertDelta = false,
      deltaCaption,
      sparkline,
      header,
      footer,
      loading = false,
      error = false,
      errorMessage = "Couldn't load",
      emptyLabel = "—", // em dash
      loadingLabel = "Loading",
      "aria-labelledby": ariaLabelledbyProp,
      ...props
    },
    ref,
  ) => {
    const labelId = React.useId();
    const resolvedSize = size ?? "md";

    const isEmpty = !loading && !error && (value === null || value === undefined);

    const DeltaIcon = delta ? DELTA_ICON[delta.direction] : null;
    const deltaSrLabel = delta
      ? delta.srLabel ?? DELTA_DEFAULT_LABEL[delta.direction]
      : "";

    // The card is always named by its label. We render the label as a visually-hidden node even
    // while loading so the <article> landmark keeps a stable accessible name across states (a
    // dangling aria-labelledby IDREF would otherwise leave it unnamed during loading).
    const labelSpanId = ariaLabelledbyProp ? undefined : labelId;

    return (
      <article
        ref={ref}
        // The label provides the card's accessible name; the value is read as its content.
        aria-labelledby={ariaLabelledbyProp ?? labelId}
        aria-busy={loading || undefined}
        className={cn(cardVariants({ size, interactive: false }), className)}
        {...props}
      >
        {loading ? (
          <>
            {/* Keep the label in the a11y tree so aria-labelledby still resolves while loading. */}
            <span id={labelSpanId} className="sr-only">
              {label}
            </span>
            <MetricCardSkeleton
              size={resolvedSize}
              hasIcon={icon != null}
              hasDelta={delta != null}
              hasSparkline={sparkline != null}
              hasFooter={footer != null}
              label={loadingLabel}
            />
          </>
        ) : (
          <>
            {/* Label row + optional header slot */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                {icon != null ? (
                  <span
                    className="flex shrink-0 items-center text-fg-muted [&_svg]:size-5 [&_svg]:shrink-0"
                    aria-hidden="true"
                  >
                    {icon}
                  </span>
                ) : null}
                <span
                  id={labelSpanId}
                  className="min-w-0 truncate text-sm font-medium text-fg-muted"
                >
                  {label}
                </span>
              </div>
              {header != null ? (
                <div className="-mt-1 -mr-1 flex shrink-0 items-center">{header}</div>
              ) : null}
            </div>

            {/* Value / error / empty */}
            {error ? (
              <p
                role="alert"
                className="flex items-center gap-1.5 text-sm font-medium text-danger"
              >
                <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </p>
            ) : (
              <p className={cn(valueVariants({ size }))}>
                {isEmpty ? (
                  <span className="text-fg-muted">{emptyLabel}</span>
                ) : (
                  value
                )}
              </p>
            )}

            {/* Delta (icon + sign + color, never color alone) */}
            {!error && !isEmpty && delta != null ? (
              <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 font-medium tabular-nums",
                    deltaTone(delta.direction, invertDelta),
                  )}
                >
                  {DeltaIcon ? <DeltaIcon className="size-4 shrink-0" aria-hidden="true" /> : null}
                  <span className="sr-only">{deltaSrLabel} </span>
                  {delta.value != null ? (
                    <span>
                      {DELTA_SIGN[delta.direction]}
                      {delta.value}
                    </span>
                  ) : null}
                </span>
                {deltaCaption != null ? (
                  <span className="text-fg-muted">{deltaCaption}</span>
                ) : null}
              </p>
            ) : null}

            {/* Sparkline slot */}
            {!error && sparkline != null ? (
              <div className="mt-1 w-full">{sparkline}</div>
            ) : null}

            {/* Footer / supporting copy */}
            {footer != null ? (
              <div className="mt-auto pt-1 text-xs text-fg-muted text-pretty">{footer}</div>
            ) : null}
          </>
        )}
      </article>
    );
  },
);

MetricCard.displayName = "MetricCard";

export { MetricCard, cardVariants as metricCardVariants, Sparkline };
