"use client";

import * as React from "react";

/* -------------------------------------------------------------------------------------------------
 * Shared chart types — the typed data + dataKey config contract every wrapper accepts.
 *
 * Charts are generic over the row shape `T`. A series points at one numeric key of `T` via
 * `dataKey`, carries an i18n `label`, and may pin a palette index and/or an overlay pattern. We
 * deliberately do NOT accept a raw `color` string anywhere — color always comes from the chart
 * tokens (--chart-*), so charts stay on-system and theme-aware. Meaning is encoded by label +
 * pattern + position, never by hue alone (WCAG 1.4.1).
 * -----------------------------------------------------------------------------------------------*/

/** A row key of `T` whose value is a number — the only thing a cartesian series may plot. */
export type NumericKey<T> = Extract<
  { [K in keyof T]: T[K] extends number | null | undefined ? K : never }[keyof T],
  string
>;

/**
 * Texture overlaid on a series' fill so it's distinguishable without relying on color (WCAG 1.4.1).
 * `none` keeps a solid fill (still paired with a labelled legend swatch shaped per-series).
 */
export type ChartPattern = "none" | "solid" | "diagonal" | "diagonal-reverse" | "dots" | "grid" | "horizontal";

/** All non-solid textures, in a stable order — used to auto-assign distinct patterns per series. */
export const PATTERN_CYCLE: ChartPattern[] = [
  "solid",
  "diagonal",
  "dots",
  "grid",
  "diagonal-reverse",
  "horizontal",
];

/**
 * One plotted series. Generic over the row type so `dataKey` is checked against `T`'s numeric keys.
 */
export interface SeriesConfig<T> {
  /** The numeric field of each datum to plot. Type-checked against `T`. */
  dataKey: NumericKey<T>;
  /** Human-readable, i18n-ready series name (legend + tooltip + accessible summary). */
  label: string;
  /**
   * Palette index into the chart tokens (0-based; wraps past the palette). When omitted the series'
   * ordinal position is used, so colors stay distinct and stable by default.
   */
  colorIndex?: number;
  /**
   * Texture overlaid on the series so it reads without color (WCAG 1.4.1). When omitted a distinct
   * pattern is auto-assigned from {@link PATTERN_CYCLE} by the series' position.
   */
  pattern?: ChartPattern;
  /**
   * For dashed/dotted line strokes (LineChart/AreaChart): an SVG `stroke-dasharray`. Pairs with
   * `pattern` to differentiate lines that can't carry a fill texture. e.g. "6 4".
   */
  strokeDasharray?: string;
  /** Stack identifier — series sharing a stackId are stacked (Bar/Area). i18n-irrelevant. */
  stackId?: string;
  /** Hide this series from rendering while keeping it in the config (e.g. legend toggle). */
  hidden?: boolean;
  /** Pre-formatter for this series' values in the tooltip/labels (locale/currency stays yours). */
  valueFormatter?: (value: number, datum: T) => React.ReactNode;
}

/** Empty-state copy (first-run vs. no-results). All strings are i18n-ready props. */
export interface ChartEmptyContent {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

/** Error-state copy. */
export interface ChartErrorContent {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

/** User-facing strings the chart renders itself; override for i18n. */
export interface ChartLabels {
  /** Announced while loading (sr-only status). */
  loading: string;
  /** Title prefix for the auto-generated accessible summary, e.g. "Chart". */
  chartRoleLabel: string;
}

export const DEFAULT_CHART_LABELS: ChartLabels = {
  loading: "Loading chart",
  chartRoleLabel: "Chart",
};

/**
 * Props shared by every chart wrapper. Concrete charts extend this and add their own series typing.
 * Extends the host `<div>`'s attributes so layout/className/data-* pass through.
 */
export interface BaseChartProps<T>
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title" | "onError"> {
  /** Typed rows to plot. */
  data: T[];

  /**
   * Accessible name for the chart. Charts can't describe themselves to assistive tech, so this is
   * REQUIRED — e.g. "Monthly revenue by channel, Jan–Jun 2026". Becomes the role="img" aria-label.
   */
  ariaLabel: string;
  /**
   * Optional longer description wired via aria-describedby (e.g. the takeaway / data source). i18n.
   */
  ariaDescription?: React.ReactNode;

  /** Fixed height for the responsive container, in px-equivalent number or any CSS length. @default 320 */
  height?: number | string;
  /**
   * Min width before the ResponsiveContainer lets its parent scroll instead of squashing the chart.
   * @default 0 (fill parent)
   */
  minWidth?: number;

  /** Show the cartesian/categorical grid lines. @default true (cartesian) */
  showGrid?: boolean;
  /** Render the legend. @default true */
  showLegend?: boolean;
  /** Render the hover tooltip. @default true */
  showTooltip?: boolean;

  /** Format an axis/category tick or tooltip label (the category value). i18n / locale stays yours. */
  labelFormatter?: (label: React.ReactNode) => React.ReactNode;
  /** Default value formatter for tooltips/labels when a series has none. */
  valueFormatter?: (value: number) => React.ReactNode;

  /** Shape-matched skeleton + aria-busy. @default false */
  loading?: boolean;
  /** First-run / no-data state. Also auto-shown when `data` is empty and not loading/error. */
  emptyState?: ChartEmptyContent;
  /** Error state. Takes precedence over data + empty. */
  errorState?: ChartErrorContent;

  /** Override the component's own user-facing strings (i18n). */
  labels?: Partial<ChartLabels>;

  /**
   * Disable entry/update animation regardless of motion preference. The wrappers already disable
   * animation under prefers-reduced-motion; set this to force-off everywhere. @default false
   */
  disableAnimation?: boolean;
}
