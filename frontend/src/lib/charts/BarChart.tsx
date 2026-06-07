"use client";

import * as React from "react";
import {
  Bar,
  BarChart as RechartsBarChart,
  CartesianGrid,
  Cell,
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
  CURSOR_FILL,
  GRID_STYLE,
  ResponsiveFrame,
  makeTooltipContent,
  type LegendItem,
} from "./chrome";
import { ChartPatternDefs, patternFill, patternId } from "./patterns";
import { chartVarRef } from "./colors";
import { PATTERN_CYCLE, type ChartPattern } from "./types";
import { DEFAULT_CHART_LABELS, type BaseChartProps, type ChartLabels, type SeriesConfig } from "./types";
import { useChartAnimationEnabled, useResolvedSeries } from "./useSeries";

/* -------------------------------------------------------------------------------------------------
 * BarChart — grouped/stacked bars over a categorical axis, or a single colorized-by-category series.
 *
 * Two modes:
 *   • Multi-series (default): pass `series` (≥1). Each series is a Bar in its own token color +
 *     texture; grouped side-by-side, or stacked when they share a `stackId`.
 *   • Color-by-category: pass exactly one series and `colorByCategory`, and every BAR gets its own
 *     token color + texture (good for ranking a single metric across categories). A category legend
 *     is generated from `categoryKey`.
 *
 * Fills are SVG textures in token colors (registered as <defs>), so bars are separable without
 * color (WCAG 1.4.1). `layout="horizontal"` (default) or `"vertical"` (horizontal bars). Wrapped in
 * <ResponsiveContainer>; role="img" + aria-label.
 * -----------------------------------------------------------------------------------------------*/

export interface BarChartProps<T> extends BaseChartProps<T> {
  series: SeriesConfig<T>[];
  /** The categorical axis field (X when horizontal, Y when vertical). */
  categoryKey: Extract<keyof T, string>;
  /** Bar orientation. "horizontal" = vertical bars (category on X). @default "horizontal" */
  layout?: "horizontal" | "vertical";
  /** Corner radius for bars, as a token-derived value. @default uses --radius-input */
  rounded?: boolean;
  /**
   * Color each bar of a single series by its category (each category gets its own token color +
   * texture). Requires exactly one series. @default false
   */
  colorByCategory?: boolean;
  /** Allow toggling series via the legend (multi-series mode). @default false */
  toggleable?: boolean;
}

function BarChartInner<T extends Record<string, unknown>>(
  {
    data,
    series,
    categoryKey,
    layout = "horizontal",
    rounded = true,
    colorByCategory = false,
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
  }: BarChartProps<T>,
  ref: React.ForwardedRef<HTMLDivElement>,
) {
  const labels = React.useMemo<ChartLabels>(() => ({ ...DEFAULT_CHART_LABELS, ...labelsProp }), [labelsProp]);
  const animate = useChartAnimationEnabled(disableAnimation);
  const scope = React.useId();
  const byCategory = colorByCategory && series.length === 1;

  const [hidden, setHidden] = React.useState<Set<string>>(() => new Set());
  const effectiveSeries = React.useMemo<SeriesConfig<T>[]>(
    () => series.map((s) => (hidden.has(String(s.dataKey)) ? { ...s, hidden: true } : s)),
    [series, hidden],
  );

  const { visible, usedPatterns, tooltipMeta, legendItems } = useResolvedSeries<T>(effectiveSeries, "square");

  // Color-by-category: build a per-row color/pattern assignment + a category legend & defs.
  const categoryAssignments = React.useMemo(() => {
    if (!byCategory) return [];
    return (data ?? []).map((row, i) => ({
      colorIndex: i,
      pattern: PATTERN_CYCLE[i % PATTERN_CYCLE.length] as ChartPattern,
      label: String((row as Record<string, unknown>)[categoryKey] ?? i),
    }));
  }, [byCategory, data, categoryKey]);

  const radius: [number, number, number, number] = rounded
    ? layout === "horizontal"
      ? [4, 4, 0, 0]
      : [0, 4, 4, 0]
    : [0, 0, 0, 0];

  const isEmpty = !loading && !errorState && (!data || data.length === 0 || (byCategory ? false : visible.length === 0));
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

  // Category-axis vs value-axis props differ by orientation.
  const categoryAxisProps = {
    dataKey: categoryKey,
    type: "category" as const,
    tick: AXIS_TICK_STYLE,
    tickLine: false,
    axisLine: AXIS_LINE_STYLE,
    tickFormatter: labelFormatter ? (v: unknown) => String(labelFormatter(v as React.ReactNode)) : undefined,
    tickMargin: 8,
  };
  const valueAxisProps = {
    type: "number" as const,
    tick: AXIS_TICK_STYLE,
    tickLine: false,
    axisLine: false,
    tickMargin: 4,
  };

  // Defs cover both multi-series patterns and category-mode patterns.
  const allUsedPatterns = byCategory
    ? categoryAssignments.map((c) => ({ colorIndex: c.colorIndex, pattern: c.pattern }))
    : usedPatterns;

  const categoryLegend: LegendItem[] = byCategory
    ? categoryAssignments.map((c) => ({
        key: c.label,
        label: c.label,
        colorRef: chartVarRef(c.colorIndex),
        pattern: c.pattern,
        shape: "square",
      }))
    : [];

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
          <RechartsBarChart data={data} layout={layout} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <ChartPatternDefs scope={scope} used={allUsedPatterns} />
            {showGrid ? (
              <CartesianGrid
                {...GRID_STYLE}
                strokeOpacity={0.5}
                horizontal={layout === "horizontal"}
                vertical={layout === "vertical"}
              />
            ) : null}
            {layout === "horizontal" ? (
              <>
                <XAxis {...categoryAxisProps} minTickGap={8} />
                <YAxis {...valueAxisProps} width={44} />
              </>
            ) : (
              <>
                <XAxis {...valueAxisProps} />
                <YAxis {...categoryAxisProps} width={96} />
              </>
            )}
            {showTooltip ? <Tooltip content={Tip} cursor={{ fill: CURSOR_FILL, fillOpacity: 0.06 }} /> : null}
            {/* Accessible legend renders as HTML below (ChartLegend), not Recharts' SVG legend. */}
            {byCategory
              ? (() => {
                  const only = effectiveSeries[0];
                  return (
                    <Bar
                      dataKey={String(only.dataKey)}
                      name={only.label}
                      radius={radius}
                      isAnimationActive={animate}
                      maxBarSize={56}
                    >
                      {categoryAssignments.map((c, i) => (
                        <Cell key={i} fill={`url(#${patternId(scope, c.colorIndex, c.pattern)})`} stroke={chartVarRef(c.colorIndex)} strokeWidth={1} />
                      ))}
                    </Bar>
                  );
                })()
              : visible.map((s) => (
                  <Bar
                    key={s.dataKey}
                    dataKey={s.dataKey}
                    name={s.label}
                    stackId={s.stackId}
                    fill={patternFill(scope, s.colorIndex, s.pattern)}
                    stroke={s.colorRef}
                    strokeWidth={1}
                    radius={s.stackId ? [0, 0, 0, 0] : radius}
                    isAnimationActive={animate}
                    maxBarSize={56}
                  />
                ))}
          </RechartsBarChart>
        </ResponsiveContainer>
      </ResponsiveFrame>

      {showLegend && !loading && !showError ? (
        <ChartLegend items={byCategory ? categoryLegend : legendItems} onToggle={!byCategory && toggleable ? toggle : undefined} />
      ) : null}
    </div>
  );
}

export const BarChart = React.forwardRef(BarChartInner) as <T extends Record<string, unknown>>(
  props: BarChartProps<T> & { ref?: React.ForwardedRef<HTMLDivElement> },
) => React.ReactElement;

(BarChart as unknown as { displayName: string }).displayName = "BarChart";
