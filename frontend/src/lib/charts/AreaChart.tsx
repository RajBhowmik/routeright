"use client";

import * as React from "react";
import {
  Area,
  AreaChart as RechartsAreaChart,
  CartesianGrid,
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
import { ChartPatternDefs, patternFill } from "./patterns";
import { DEFAULT_CHART_LABELS, type BaseChartProps, type ChartLabels, type SeriesConfig } from "./types";
import { useChartAnimationEnabled, useResolvedSeries } from "./useSeries";

/* -------------------------------------------------------------------------------------------------
 * AreaChart — multi-series filled area chart over a categorical X axis (optionally stacked).
 *
 * Contract mirrors LineChart, plus: each area's fill is a per-series SVG TEXTURE in the series'
 * token color (registered as <defs> patterns), so overlapping/stacked areas are separable in
 * grayscale and for color-blind users — meaning is never carried by hue alone (WCAG 1.4.1). Set
 * a shared `stackId` on series to stack them. Wrapped in <ResponsiveContainer>; role="img" + label.
 * -----------------------------------------------------------------------------------------------*/

export interface AreaChartProps<T> extends BaseChartProps<T> {
  series: SeriesConfig<T>[];
  /** The categorical X-axis field. */
  xKey: Extract<keyof T, string>;
  /** Interpolation. @default "monotone" */
  curve?: "linear" | "monotone" | "step";
  /** Stroke width of the area's top edge. @default 2 */
  strokeWidth?: number;
  /** Allow toggling series via the legend. @default false */
  toggleable?: boolean;
}

function AreaChartInner<T extends Record<string, unknown>>(
  {
    data,
    series,
    xKey,
    curve = "monotone",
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
  }: AreaChartProps<T>,
  ref: React.ForwardedRef<HTMLDivElement>,
) {
  const labels = React.useMemo<ChartLabels>(() => ({ ...DEFAULT_CHART_LABELS, ...labelsProp }), [labelsProp]);
  const animate = useChartAnimationEnabled(disableAnimation);
  const scope = React.useId();

  const [hidden, setHidden] = React.useState<Set<string>>(() => new Set());
  const effectiveSeries = React.useMemo<SeriesConfig<T>[]>(
    () => series.map((s) => (hidden.has(String(s.dataKey)) ? { ...s, hidden: true } : s)),
    [series, hidden],
  );

  const { visible, usedPatterns, tooltipMeta, legendItems } = useResolvedSeries<T>(effectiveSeries, "square");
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
          <RechartsAreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            {/* Per-series fill textures live here so areas read without color. */}
            <ChartPatternDefs scope={scope} used={usedPatterns} />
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
            {/* Accessible legend renders as HTML below (ChartLegend), not Recharts' SVG legend. */}
            {visible.map((s) => (
              <Area
                key={s.dataKey}
                type={curveType}
                dataKey={s.dataKey}
                name={s.label}
                stackId={s.stackId}
                stroke={s.colorRef}
                strokeWidth={strokeWidth}
                strokeDasharray={s.strokeDasharray}
                fill={patternFill(scope, s.colorIndex, s.pattern)}
                fillOpacity={1}
                activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--color-surface)", fill: s.colorRef }}
                isAnimationActive={animate}
                connectNulls={false}
              />
            ))}
          </RechartsAreaChart>
        </ResponsiveContainer>
      </ResponsiveFrame>

      {showLegend && !loading && !showError ? (
        <ChartLegend items={legendItems} onToggle={toggleable ? toggle : undefined} />
      ) : null}
    </div>
  );
}

export const AreaChart = React.forwardRef(AreaChartInner) as <T extends Record<string, unknown>>(
  props: AreaChartProps<T> & { ref?: React.ForwardedRef<HTMLDivElement> },
) => React.ReactElement;

(AreaChart as unknown as { displayName: string }).displayName = "AreaChart";
