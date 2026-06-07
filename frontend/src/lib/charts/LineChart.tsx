"use client";

import * as React from "react";
import {
  CartesianGrid,
  Line,
  LineChart as RechartsLineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { cn } from "@/lib/utils";

import {
  AXIS_LINE_STYLE,
  AXIS_TICK_STYLE,
  ChartEmptyOverlay,
  ChartErrorOverlay,
  ChartLegend,
  ChartSkeleton,
  CURSOR_STYLE,
  GRID_STYLE,
  ResponsiveFrame,
  makeTooltipContent,
} from "./chrome";
import { DEFAULT_CHART_LABELS, type BaseChartProps, type ChartLabels, type SeriesConfig } from "./types";
import { useChartAnimationEnabled, useResolvedSeries } from "./useSeries";

/* -------------------------------------------------------------------------------------------------
 * LineChart — multi-series line chart over a categorical X axis.
 *
 * Contract:
 *   • Typed rows `data: T[]` + a `series` config array, each pointing at a numeric key of `T` via
 *     `dataKey`, with an i18n `label`. Color comes from the chart tokens (--chart-*) — never a raw
 *     value — and series are also separated by line marker shape + optional dash, so they read
 *     without color (WCAG 1.4.1). The X category comes from `xKey`.
 *   • Wrapped in Recharts <ResponsiveContainer>; the frame carries role="img" + aria-label.
 *   • Token-styled axes/grid/tooltip/legend; motion honors prefers-reduced-motion.
 *   • States: loading (shape-matched skeleton), empty (auto when data is []), error.
 * -----------------------------------------------------------------------------------------------*/

export interface LineChartProps<T> extends BaseChartProps<T> {
  /** Series to plot — each maps a numeric key of `T`. */
  series: SeriesConfig<T>[];
  /** The categorical X-axis field (e.g. a month/date string). Type-checked against `T`'s keys. */
  xKey: Extract<keyof T, string>;
  /** Interpolation between points. @default "monotone" */
  curve?: "linear" | "monotone" | "step";
  /** Draw point dots. @default false (dots add noise on dense series; markers live in the legend) */
  dots?: boolean;
  /** Stroke width for all lines. @default 2 */
  strokeWidth?: number;
  /** Allow toggling series via the legend. @default false */
  toggleable?: boolean;
}

function LineChartInner<T extends Record<string, unknown>>(
  {
    data,
    series,
    xKey,
    curve = "monotone",
    dots = false,
    strokeWidth = 2,
    toggleable = false,
    ariaLabel,
    ariaDescription,
    height = 320,
    minWidth = 0,
    showGrid = true,
    showLegend = true,
    showTooltip = true,
    labelFormatter,
    valueFormatter,
    loading = false,
    emptyState,
    errorState,
    labels: labelsProp,
    disableAnimation = false,
    className,
    ...rest
  }: LineChartProps<T>,
  ref: React.ForwardedRef<HTMLDivElement>,
) {
  const labels = React.useMemo<ChartLabels>(() => ({ ...DEFAULT_CHART_LABELS, ...labelsProp }), [labelsProp]);
  const animate = useChartAnimationEnabled(disableAnimation);

  // Uncontrolled legend toggle support.
  const [hidden, setHidden] = React.useState<Set<string>>(() => new Set());
  const effectiveSeries = React.useMemo<SeriesConfig<T>[]>(
    () => series.map((s) => (hidden.has(String(s.dataKey)) ? { ...s, hidden: true } : s)),
    [series, hidden],
  );

  const { visible, tooltipMeta, legendItems } = useResolvedSeries<T>(effectiveSeries, "line");
  const curveType = curve === "step" ? "stepAfter" : curve;

  const isEmpty = !loading && !errorState && (!data || data.length === 0 || visible.length === 0);
  const showError = !loading && !!errorState;
  const chartHidden = loading || showError || isEmpty;

  const Tip = React.useMemo(
    () => makeTooltipContent({ meta: tooltipMeta, labelFormatter, valueFormatter }),
    [tooltipMeta, labelFormatter, valueFormatter],
  );

  const toggle = React.useCallback((key: string) => {
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  const overlay = loading ? (
    <ChartSkeleton />
  ) : showError ? (
    <ChartErrorOverlay content={errorState!} />
  ) : isEmpty && emptyState ? (
    <ChartEmptyOverlay content={emptyState} />
  ) : null;

  return (
    <div ref={ref} className={cn("flex w-full flex-col gap-3", className)} {...rest}>
      <ResponsiveFrame
        ariaLabel={ariaLabel}
        ariaDescription={ariaDescription}
        height={height}
        loading={loading}
        labels={labels}
        overlay={overlay}
        chartHidden={chartHidden}
      >
        <ResponsiveContainer width="100%" height="100%" minWidth={minWidth || undefined}>
          <RechartsLineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            {showGrid ? <CartesianGrid {...GRID_STYLE} strokeOpacity={0.5} vertical={false} /> : null}
            <XAxis
              dataKey={xKey}
              tick={AXIS_TICK_STYLE}
              tickLine={false}
              axisLine={AXIS_LINE_STYLE}
              tickFormatter={labelFormatter ? (v) => String(labelFormatter(v)) : undefined}
              tickMargin={8}
              minTickGap={16}
            />
            <YAxis tick={AXIS_TICK_STYLE} tickLine={false} axisLine={false} width={44} tickMargin={4} />
            {showTooltip ? <Tooltip content={Tip} cursor={CURSOR_STYLE} /> : null}
            {/* The accessible legend is rendered as real HTML below the chart (see ChartLegend), not
                via Recharts' SVG legend, so swatches can carry per-series shape + pattern. */}
            {visible.map((s) => (
              <Line
                key={s.dataKey}
                type={curveType}
                dataKey={s.dataKey}
                name={s.label}
                stroke={s.colorRef}
                strokeWidth={strokeWidth}
                strokeDasharray={s.strokeDasharray}
                dot={dots ? { r: 2.5, strokeWidth: 0, fill: s.colorRef } : false}
                activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--color-surface)", fill: s.colorRef }}
                isAnimationActive={animate}
                connectNulls={false}
              />
            ))}
          </RechartsLineChart>
        </ResponsiveContainer>
      </ResponsiveFrame>

      {showLegend && !loading && !showError ? (
        <ChartLegend items={legendItems} onToggle={toggleable ? toggle : undefined} />
      ) : null}
    </div>
  );
}

/**
 * Forward-ref + generic. The cast preserves the `<T>` generic through React.forwardRef so callers
 * keep full dataKey type-checking: `<LineChart<Row> data={rows} series={[{ dataKey: "revenue" }]} />`.
 */
export const LineChart = React.forwardRef(LineChartInner) as <T extends Record<string, unknown>>(
  props: LineChartProps<T> & { ref?: React.ForwardedRef<HTMLDivElement> },
) => React.ReactElement;

(LineChart as unknown as { displayName: string }).displayName = "LineChart";
