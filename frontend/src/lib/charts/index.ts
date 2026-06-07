/* -------------------------------------------------------------------------------------------------
 * charts/ — Recharts-based, token-driven chart wrappers for the apps GODMode generates.
 *
 * Every chart:
 *   • colors series from the chart tokens (--chart-1..6) via getChartColors() / var(--chart-*) — no
 *     raw hex, no arbitrary values, theme-aware via [data-theme];
 *   • never encodes meaning by color alone — series carry SHAPE + PATTERN + labels (WCAG 1.4.1);
 *   • wraps the visualization in Recharts <ResponsiveContainer> inside a role="img" + aria-label
 *     frame, with a polite loading status and CLS-safe fixed height;
 *   • supports loading (shape-matched skeleton), empty (auto on []), and error states;
 *   • takes typed data + a dataKey-based series config; all user-facing copy comes via props (i18n).
 *
 * Pair with the ChartCard surface (components/app/chart-card.tsx) for title/description/actions and
 * an accessible data-table fallback.
 * -----------------------------------------------------------------------------------------------*/

export { LineChart, type LineChartProps } from "./LineChart";
export { AreaChart, type AreaChartProps } from "./AreaChart";
export { BarChart, type BarChartProps } from "./BarChart";
export { PieChart, type PieChartProps } from "./PieChart";

// Color access (the required getChartColors helper + friends).
export {
  getChartColors,
  getChartColor,
  useChartColors,
  chartVarName,
  chartVarRef,
  CHART_TOKEN_COUNT,
  type GetChartColorsOptions,
} from "./colors";

// Shared types for series config + states.
export {
  type SeriesConfig,
  type NumericKey,
  type ChartPattern,
  type BaseChartProps,
  type ChartEmptyContent,
  type ChartErrorContent,
  type ChartLabels,
  PATTERN_CYCLE,
  DEFAULT_CHART_LABELS,
} from "./types";

// Pattern + chrome primitives (exported for advanced composition / custom charts).
export { ChartPatternDefs, patternFill, patternId } from "./patterns";
export {
  ChartLegend,
  SeriesSwatch,
  makeTooltipContent,
  ResponsiveFrame,
  ChartSkeleton,
  ChartEmptyOverlay,
  ChartErrorOverlay,
} from "./chrome";
export { useResolvedSeries, useChartAnimationEnabled } from "./useSeries";
