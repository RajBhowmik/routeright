"use client";

import * as React from "react";
import { Cell, Pie, PieChart as RechartsPieChart, ResponsiveContainer, Tooltip } from "recharts";

import { cn } from "@/lib/utils";

import {
  ChartEmptyOverlay,
  ChartErrorOverlay,
  ChartLegend,
  ChartSkeleton,
  ResponsiveFrame,
  SeriesSwatch,
  type LegendItem,
} from "./chrome";
import { ChartPatternDefs, patternId } from "./patterns";
import { chartVarRef } from "./colors";
import { PATTERN_CYCLE, type ChartPattern, type NumericKey } from "./types";
import { DEFAULT_CHART_LABELS, type BaseChartProps, type ChartLabels } from "./types";
import { useChartAnimationEnabled } from "./useSeries";

/* -------------------------------------------------------------------------------------------------
 * PieChart — proportional breakdown of a single numeric value across categories (pie or donut).
 *
 * Contract:
 *   • Typed rows `data: T[]`, one `valueKey` (numeric) and one `nameKey` (the category label).
 *   • Every SLICE gets its own token color (--chart-*) AND an SVG texture, plus a visible label
 *     (name and/or percent) connected by a leader line — so a slice is identifiable without color
 *     (WCAG 1.4.1). An accessible legend lists each category with its shaped/patterned swatch.
 *   • `innerRadius` > 0 makes a donut; an optional `centerLabel` slot sits in the hole.
 *   • Wrapped in <ResponsiveContainer>; the frame carries role="img" + aria-label.
 * -----------------------------------------------------------------------------------------------*/

export interface PieChartProps<T> extends Omit<BaseChartProps<T>, "showGrid"> {
  /** Numeric field giving each slice's magnitude. Type-checked against `T`. */
  valueKey: NumericKey<T>;
  /** Field giving each slice's i18n category name. */
  nameKey: Extract<keyof T, string>;
  /** Donut hole as a fraction of the outer radius (0 = full pie). @default 0 */
  innerRadius?: number;
  /** What each slice's leader label shows. @default "percent" */
  sliceLabel?: "none" | "name" | "percent" | "name-percent" | "value";
  /** Slot rendered in the donut hole (only meaningful when innerRadius > 0). i18n. */
  centerLabel?: React.ReactNode;
  /** Pad angle (deg) between slices for visual separation. @default 1 */
  padAngle?: number;
  /** Explicit per-slice palette indices / patterns, parallel to `data`. Auto-cycled when omitted. */
  sliceColorIndex?: number[];
  slicePattern?: ChartPattern[];
}

function PieChartInner<T extends Record<string, unknown>>(
  {
    data,
    valueKey,
    nameKey,
    innerRadius = 0,
    sliceLabel = "percent",
    centerLabel,
    padAngle = 1,
    sliceColorIndex,
    slicePattern,
    ariaLabel,
    ariaDescription,
    height = 320,
    minWidth = 0,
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
  }: PieChartProps<T>,
  ref: React.ForwardedRef<HTMLDivElement>,
) {
  const labels = React.useMemo<ChartLabels>(() => ({ ...DEFAULT_CHART_LABELS, ...labelsProp }), [labelsProp]);
  const animate = useChartAnimationEnabled(disableAnimation);
  const scope = React.useId();

  const rows = data ?? [];
  const valueKeyStr = String(valueKey);
  const nameKeyStr = String(nameKey);

  const total = React.useMemo(
    () => rows.reduce((sum, r) => sum + (Number((r as Record<string, unknown>)[valueKeyStr]) || 0), 0),
    [rows, valueKeyStr],
  );

  // Per-slice color + texture assignment (theme-tracking refs; textures keep slices color-free).
  const slices = React.useMemo(
    () =>
      rows.map((row, i) => {
        const colorIndex = sliceColorIndex?.[i] ?? i;
        const pattern = slicePattern?.[i] ?? (PATTERN_CYCLE[i % PATTERN_CYCLE.length] as ChartPattern);
        const name = String((row as Record<string, unknown>)[nameKeyStr] ?? i);
        const value = Number((row as Record<string, unknown>)[valueKeyStr]) || 0;
        return { colorIndex, pattern, name, value, pct: total > 0 ? value / total : 0 };
      }),
    [rows, sliceColorIndex, slicePattern, nameKeyStr, valueKeyStr, total],
  );

  const usedPatterns = slices.map((s) => ({ colorIndex: s.colorIndex, pattern: s.pattern }));
  const percentFmt = React.useCallback(
    (pct: number) => new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 1 }).format(pct),
    [],
  );

  // Leader-line label renderer: gives each slice a visible, color-independent identity. Recharts
  // hands a loosely-typed props bag (geometry + the datum index); we read it defensively.
  const renderSliceLabel = React.useCallback(
    (raw: unknown) => {
      if (sliceLabel === "none") return null;
      const props = (raw ?? {}) as { cx?: number; cy?: number; midAngle?: number; outerRadius?: number; index?: number };
      const cx = Number(props.cx ?? 0);
      const cy = Number(props.cy ?? 0);
      const midAngle = Number(props.midAngle ?? 0);
      const outerRadius = Number(props.outerRadius ?? 0);
      const index = Number(props.index ?? -1);

      const RAD = Math.PI / 180;
      const s = slices[index];
      if (!s || s.pct <= 0) return null;

      const r = outerRadius + 16;
      const x = cx + r * Math.cos(-midAngle * RAD);
      const y = cy + r * Math.sin(-midAngle * RAD);
      const anchor = x > cx ? "start" : "end";

      let text = "";
      if (sliceLabel === "name") text = s.name;
      else if (sliceLabel === "percent") text = percentFmt(s.pct);
      else if (sliceLabel === "value") text = valueFormatter ? String(valueFormatter(s.value)) : s.value.toLocaleString();
      else text = `${s.name} ${percentFmt(s.pct)}`;

      return (
        <text
          x={x}
          y={y}
          textAnchor={anchor}
          dominantBaseline="central"
          fill="var(--color-fg-muted)"
          style={{ fontSize: "var(--text-xs)" }}
        >
          {text}
        </text>
      );
    },
    [sliceLabel, slices, percentFmt, valueFormatter],
  );

  const tooltipFmt = React.useCallback(
    (value: number) => (valueFormatter ? valueFormatter(value) : value.toLocaleString()),
    [valueFormatter],
  );

  const isEmpty = !loading && !errorState && (rows.length === 0 || total <= 0);
  const showError = !loading && !!errorState;
  const chartHidden = loading || showError || isEmpty;

  const legendItems: LegendItem[] = slices.map((s) => ({
    key: s.name,
    label: labelFormatter ? labelFormatter(s.name) : s.name,
    colorRef: chartVarRef(s.colorIndex),
    pattern: s.pattern,
    shape: "square",
  }));

  // Token-styled tooltip (single-slice). Reuses the chrome card look. Recharts hands a loosely-typed
  // content props bag, so we read it defensively rather than constraining it to a strict shape.
  const PieTooltip = React.useCallback(
    (raw: unknown) => {
      const p = (raw ?? {}) as {
        active?: boolean;
        payload?: Array<{ name?: string | number; value?: number; payload?: { __index?: number } }>;
      };
      if (!p.active || !p.payload || p.payload.length === 0) return null;
      const entry = p.payload[0];
      const idx = entry.payload?.__index ?? -1;
      const s = idx >= 0 ? slices[idx] : undefined;
      const value = typeof entry.value === "number" ? entry.value : 0;
      return (
        <div role="tooltip" className="min-w-36 rounded-card border border-border bg-surface p-3 text-sm text-fg shadow-lg">
          <div className="flex items-center justify-between gap-4">
            <span className="flex min-w-0 items-center gap-1.5">
              <SeriesSwatch colorRef={chartVarRef(s?.colorIndex ?? 0)} pattern={s?.pattern} shape="square" />
              <span className="truncate text-fg-muted">{s?.name ?? entry.name}</span>
            </span>
            <span className="shrink-0 font-medium tabular-nums text-fg">
              {tooltipFmt(value)}
              {s ? <span className="ml-1 text-fg-muted">({percentFmt(s.pct)})</span> : null}
            </span>
          </div>
        </div>
      );
    },
    [slices, tooltipFmt, percentFmt],
  );

  // Attach a stable index onto each datum so the tooltip can map back to its slice.
  const indexedData = React.useMemo(
    () => rows.map((r, i) => ({ ...(r as Record<string, unknown>), __index: i })),
    [rows],
  );

  const overlay = loading ? (
    <ChartSkeleton />
  ) : showError ? (
    <ChartErrorOverlay content={errorState!} />
  ) : isEmpty && emptyState ? (
    <ChartEmptyOverlay content={emptyState} />
  ) : null;

  const isDonut = innerRadius > 0;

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
        {/* Center label sits in the donut hole, centered over the chart. Decorative-ish: the data is
            also in the accessible legend + tooltip, so this is supporting context. */}
        {isDonut && centerLabel != null && !chartHidden ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="text-center">{centerLabel}</div>
          </div>
        ) : null}

        <ResponsiveContainer width="100%" height="100%" minWidth={minWidth || undefined}>
          <RechartsPieChart margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
            <ChartPatternDefs scope={scope} used={usedPatterns} backingOpacity={0.9} />
            {showTooltip ? <Tooltip content={PieTooltip} /> : null}
            {/* Accessible legend renders as HTML below (ChartLegend), not Recharts' SVG legend. */}
            <Pie
              data={indexedData}
              dataKey={valueKeyStr}
              nameKey={nameKeyStr}
              cx="50%"
              cy="50%"
              innerRadius={isDonut ? `${Math.round(innerRadius * 100)}%` : 0}
              outerRadius="78%"
              paddingAngle={padAngle}
              minAngle={2}
              isAnimationActive={animate}
              label={sliceLabel === "none" ? false : renderSliceLabel}
              labelLine={sliceLabel === "none" ? false : { stroke: "var(--color-border)" }}
              stroke="var(--color-surface)"
              strokeWidth={2}
            >
              {slices.map((s, i) => (
                <Cell key={i} fill={`url(#${patternId(scope, s.colorIndex, s.pattern)})`} />
              ))}
            </Pie>
          </RechartsPieChart>
        </ResponsiveContainer>
      </ResponsiveFrame>

      {showLegend && !loading && !showError ? <ChartLegend items={legendItems} /> : null}
    </div>
  );
}

export const PieChart = React.forwardRef(PieChartInner) as <T extends Record<string, unknown>>(
  props: PieChartProps<T> & { ref?: React.ForwardedRef<HTMLDivElement> },
) => React.ReactElement;

(PieChart as unknown as { displayName: string }).displayName = "PieChart";
