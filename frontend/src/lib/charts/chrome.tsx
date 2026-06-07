"use client";

import * as React from "react";
import { AlertCircle, BarChart3 } from "lucide-react";
import type { TooltipProps } from "recharts";

import { cn } from "@/lib/utils";

import type {
  ChartEmptyContent,
  ChartErrorContent,
  ChartLabels,
  ChartPattern,
} from "./types";

/* -------------------------------------------------------------------------------------------------
 * Shared chart chrome — the framing every wrapper reuses so all four charts look and behave the
 * same: token-styled tooltip, a legend whose swatches carry per-series SHAPE/PATTERN (not just
 * color), default axis/grid styling driven by tokens, the responsive frame with a role="img"
 * accessible wrapper, and the loading / empty / error overlays.
 *
 * Tokens are law throughout: surfaces, borders, text, and radii are semantic utilities; chart
 * geometry colors come from --chart-* (resolved in colors.ts). Motion uses --motion-* and respects
 * prefers-reduced-motion. All copy is i18n via props.
 * -----------------------------------------------------------------------------------------------*/

/* =================================================================================================
 * Axis / grid / cursor style constants (token-driven, shared by cartesian charts)
 * Recharts takes literal style values on these, so we reference the semantic CSS vars the design
 * system emits — never a hardcoded color.
 * ===============================================================================================*/

export const AXIS_LINE_STYLE = { stroke: "var(--color-border)" } as const;
export const AXIS_TICK_STYLE = {
  fill: "var(--color-fg-muted)",
  fontSize: "var(--text-xs)",
} as const;
export const GRID_STYLE = { stroke: "var(--color-border)" } as const;
export const CURSOR_STYLE = { stroke: "var(--color-fg-muted)", strokeOpacity: 0.4 } as const;
/** Faint fill behind the hovered category band (bar/area). */
export const CURSOR_FILL = "var(--color-fg)";

/* =================================================================================================
 * Legend swatch — encodes the series with a SHAPE + optional PATTERN, not color alone.
 * ===============================================================================================*/

/** A small glyph that mirrors a series' visual treatment for the legend / accessible summary. */
export function SeriesSwatch({
  colorRef,
  pattern,
  shape = "square",
  dashed = false,
}: {
  /** `var(--chart-*)` reference for this series. */
  colorRef: string;
  pattern?: ChartPattern;
  /** Visual marker shape, loosely matching the chart type. */
  shape?: "square" | "line" | "circle";
  /** Render a dashed line marker (line series with strokeDasharray). */
  dashed?: boolean;
}) {
  // Inline SVG so the pattern reads at legend size; size is fixed-small via viewBox (no layout px).
  const size = 12;

  const texture = (() => {
    switch (pattern) {
      case "diagonal":
        return <path d={`M0,${size} L${size},0`} stroke={colorRef} strokeWidth={2} />;
      case "diagonal-reverse":
        return <path d={`M0,0 L${size},${size}`} stroke={colorRef} strokeWidth={2} />;
      case "dots":
        return <circle cx={size / 2} cy={size / 2} r={2} fill={colorRef} />;
      case "grid":
        return (
          <path d={`M${size / 2},0 L${size / 2},${size} M0,${size / 2} L${size},${size / 2}`} stroke={colorRef} strokeWidth={1.5} />
        );
      case "horizontal":
        return <path d={`M0,${size / 2} L${size},${size / 2}`} stroke={colorRef} strokeWidth={2} />;
      default:
        return null;
    }
  })();

  if (shape === "line") {
    return (
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0" aria-hidden="true" focusable="false">
        <line
          x1={0}
          y1={size / 2}
          x2={size}
          y2={size / 2}
          stroke={colorRef}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeDasharray={dashed ? "3 3" : undefined}
        />
      </svg>
    );
  }

  const isCircle = shape === "circle";
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0" aria-hidden="true" focusable="false">
      {isCircle ? (
        <>
          <circle cx={size / 2} cy={size / 2} r={size / 2} fill={colorRef} opacity={texture ? 0.16 : 1} />
          {texture}
        </>
      ) : (
        <>
          <rect width={size} height={size} rx={2} fill={colorRef} opacity={texture ? 0.16 : 1} />
          {texture}
          <rect x={0.5} y={0.5} width={size - 1} height={size - 1} rx={2} fill="none" stroke={colorRef} strokeOpacity={0.5} />
        </>
      )}
    </svg>
  );
}

export interface LegendItem {
  /** Series identity key. */
  key: string;
  /** i18n series name. */
  label: React.ReactNode;
  colorRef: string;
  pattern?: ChartPattern;
  shape?: "square" | "line" | "circle";
  dashed?: boolean;
  /** Dimmed when the series is toggled off. */
  inactive?: boolean;
}

/**
 * Token-styled legend. Rendered as a real list for assistive tech; each item pairs a shaped/
 * patterned swatch with the series label so the legend is meaningful without color. When
 * `onToggle` is supplied, items become keyboard-operable toggle buttons (WCAG target size ≥ 24px).
 */
export function ChartLegend({
  items,
  onToggle,
  className,
}: {
  items: LegendItem[];
  onToggle?: (key: string) => void;
  className?: string;
}) {
  const interactive = typeof onToggle === "function";

  return (
    <ul className={cn("flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5", className)}>
      {items.map((it) => {
        const content = (
          <>
            <SeriesSwatch colorRef={it.colorRef} pattern={it.pattern} shape={it.shape} dashed={it.dashed} />
            <span className={cn("truncate", it.inactive && "line-through")}>{it.label}</span>
          </>
        );
        return (
          <li key={it.key} className="min-w-0">
            {interactive ? (
              <button
                type="button"
                onClick={() => onToggle!(it.key)}
                aria-pressed={!it.inactive}
                className={cn(
                  "inline-flex min-h-6 cursor-pointer items-center gap-1.5 rounded-button px-1.5 py-1 text-xs font-medium text-fg-muted",
                  "transition-colors [transition-duration:var(--motion-fast)]",
                  "hover:text-fg hover:bg-fg/5",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
                  it.inactive && "opacity-60",
                )}
              >
                {content}
              </button>
            ) : (
              <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium text-fg-muted", it.inactive && "opacity-60")}>
                {content}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/* =================================================================================================
 * Tooltip — token-styled card. Each row shows the series' shaped swatch + label + value.
 * ===============================================================================================*/

export interface ChartTooltipRowMeta {
  /** Maps a Recharts payload entry's dataKey → presentation. */
  [dataKey: string]: { label: React.ReactNode; colorRef: string; pattern?: ChartPattern; shape?: "square" | "line" | "circle" };
}

/**
 * A Recharts content-renderer for <Tooltip>. Pass `meta` (per-dataKey presentation) and optional
 * formatters. Renders an on-token card; values use tabular figures for alignment.
 */
export function makeTooltipContent(opts: {
  meta: ChartTooltipRowMeta;
  labelFormatter?: (label: React.ReactNode) => React.ReactNode;
  valueFormatter?: (value: number) => React.ReactNode;
}) {
  function ChartTooltip({ active, payload, label }: TooltipProps<number, string>) {
    if (!active || !payload || payload.length === 0) return null;
    const heading = opts.labelFormatter ? opts.labelFormatter(label as React.ReactNode) : (label as React.ReactNode);

    return (
      <div
        role="tooltip"
        className={cn(
          "min-w-36 max-w-xs rounded-card border border-border bg-surface p-3 text-fg shadow-lg",
          "text-sm",
        )}
      >
        {heading != null && heading !== "" ? (
          <p className="mb-2 font-heading text-xs font-semibold text-fg-muted">{heading}</p>
        ) : null}
        <ul className="flex flex-col gap-1.5">
          {payload.map((entry, i) => {
            const key = String(entry.dataKey ?? entry.name ?? i);
            const m = opts.meta[key];
            const value = typeof entry.value === "number" ? entry.value : Number(entry.value ?? 0);
            const formatted = opts.valueFormatter ? opts.valueFormatter(value) : value.toLocaleString();
            return (
              <li key={key} className="flex items-center justify-between gap-4">
                <span className="flex min-w-0 items-center gap-1.5">
                  <SeriesSwatch
                    colorRef={m?.colorRef ?? "var(--color-fg-muted)"}
                    pattern={m?.pattern}
                    shape={m?.shape}
                  />
                  <span className="truncate text-fg-muted">{m?.label ?? entry.name ?? key}</span>
                </span>
                <span className="shrink-0 font-medium tabular-nums text-fg">{formatted}</span>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }
  ChartTooltip.displayName = "ChartTooltip";
  return ChartTooltip;
}

/* =================================================================================================
 * Skeleton + state overlays
 * ===============================================================================================*/

/** Shape-matched chart skeleton: faux axes + bars, motion-gated, never a spinner. */
export function ChartSkeleton() {
  const bars = ["h-1/3", "h-2/3", "h-1/2", "h-3/4", "h-2/5", "h-4/5", "h-1/2"];
  return (
    <div className="absolute inset-0 flex flex-col gap-3 p-1" aria-hidden="true">
      <div className="flex flex-1 items-end gap-2 border-b border-l border-border pb-px pl-px">
        {bars.map((h, i) => (
          <div key={i} className={cn("flex-1 rounded-input rounded-b-none bg-fg/10 motion-safe:animate-pulse", h)} />
        ))}
      </div>
      <div className="flex items-center justify-between gap-2 pl-1">
        {bars.map((_, i) => (
          <div key={i} className="h-3 w-8 rounded-input bg-fg/10 motion-safe:animate-pulse" />
        ))}
      </div>
    </div>
  );
}

function MessageBlock({
  icon,
  title,
  description,
  action,
  tone = "muted",
}: {
  icon: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  tone?: "muted" | "danger";
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 py-8 text-center">
      <span className={cn(tone === "danger" ? "text-danger" : "text-fg-muted")} aria-hidden="true">
        {icon}
      </span>
      <div className="flex flex-col gap-1">
        <p className="font-heading text-base font-semibold text-fg">{title}</p>
        {description ? <p className="text-sm text-fg-muted text-pretty">{description}</p> : null}
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}

export function ChartErrorOverlay({ content }: { content: ChartErrorContent }) {
  return (
    <div className="absolute inset-0" role="alert">
      <MessageBlock
        tone="danger"
        icon={content.icon ?? <AlertCircle className="size-8" strokeWidth={1.5} aria-hidden="true" />}
        title={content.title}
        description={content.description}
        action={content.action}
      />
    </div>
  );
}

export function ChartEmptyOverlay({ content }: { content: ChartEmptyContent }) {
  return (
    <div className="absolute inset-0">
      <MessageBlock
        icon={content.icon ?? <BarChart3 className="size-8" strokeWidth={1.5} aria-hidden="true" />}
        title={content.title}
        description={content.description}
        action={content.action}
      />
    </div>
  );
}

/* =================================================================================================
 * ResponsiveFrame — the accessible, fixed-height wrapper hosting the ResponsiveContainer.
 * ===============================================================================================*/

export interface ResponsiveFrameProps {
  ariaLabel: string;
  ariaDescription?: React.ReactNode;
  height: number | string;
  loading: boolean;
  labels: ChartLabels;
  /** When loading/error/empty, the chart is replaced by an overlay but the footprint is preserved. */
  overlay?: React.ReactNode;
  /** Hide the live chart (overlay is showing) while keeping height reserved (no CLS). */
  chartHidden?: boolean;
  children: React.ReactNode;
  className?: string;
}

/**
 * Frames a chart with: a role="img" accessible name (+ optional description), a polite sr-only
 * loading status, a fixed height so swapping states never shifts layout, and the overlay slot for
 * loading/empty/error. The visualization itself (a ResponsiveContainer) is the child.
 */
export const ResponsiveFrame = React.forwardRef<HTMLDivElement, ResponsiveFrameProps>(
  ({ ariaLabel, ariaDescription, height, loading, labels, overlay, chartHidden, children, className }, ref) => {
    const descId = React.useId();
    const statusId = React.useId();
    const hasDesc = ariaDescription != null && ariaDescription !== false;

    return (
      <div
        ref={ref}
        role="img"
        aria-label={ariaLabel}
        aria-describedby={hasDesc ? descId : undefined}
        aria-busy={loading || undefined}
        className={cn("relative w-full min-w-0", className)}
        style={{ height: typeof height === "number" ? `${height}px` : height }}
      >
        {hasDesc ? (
          <span id={descId} className="sr-only">
            {ariaDescription}
          </span>
        ) : null}
        <span id={statusId} role="status" aria-live="polite" className="sr-only">
          {loading ? labels.loading : null}
        </span>

        {/* The live chart fills the frame; hidden (but space-reserved) while an overlay shows. */}
        <div className={cn("absolute inset-0", chartHidden && "invisible")} aria-hidden={chartHidden || undefined}>
          {children}
        </div>

        {overlay}
      </div>
    );
  },
);
ResponsiveFrame.displayName = "ResponsiveFrame";
