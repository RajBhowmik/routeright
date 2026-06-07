"use client";

import * as React from "react";

import { chartVarRef } from "./colors";
import { PATTERN_CYCLE, type ChartPattern, type SeriesConfig } from "./types";

/* -------------------------------------------------------------------------------------------------
 * useResolvedSeries — turns the caller's typed `series` config into everything the wrappers and
 * shared chrome need, applying the project defaults consistently:
 *   • a stable palette index per series (explicit colorIndex, else ordinal position),
 *   • a distinct texture per series (explicit pattern, else cycled), so series are separable
 *     without color (WCAG 1.4.1),
 *   • the `var(--chart-*)` color reference (theme-tracking),
 *   • the (colorIndex, pattern) pairs to register as <defs>,
 *   • a tooltip meta map and legend items keyed by dataKey.
 * Pure/memoized; no DOM reads (colors stay as var() refs so they track [data-theme]).
 * -----------------------------------------------------------------------------------------------*/

export interface ResolvedSeries<T> {
  config: SeriesConfig<T>;
  dataKey: string;
  label: string;
  colorIndex: number;
  /** `var(--chart-*)` reference for stroke/legend/tooltip. */
  colorRef: string;
  pattern: ChartPattern;
  strokeDasharray?: string;
  stackId?: string;
  hidden: boolean;
}

export function useResolvedSeries<T>(
  series: SeriesConfig<T>[],
  shape: "square" | "line" | "circle",
): {
  resolved: ResolvedSeries<T>[];
  visible: ResolvedSeries<T>[];
  usedPatterns: Array<{ colorIndex: number; pattern: ChartPattern }>;
  tooltipMeta: Record<string, { label: React.ReactNode; colorRef: string; pattern?: ChartPattern; shape: "square" | "line" | "circle" }>;
  legendItems: Array<{ key: string; label: React.ReactNode; colorRef: string; pattern?: ChartPattern; shape: "square" | "line" | "circle"; dashed?: boolean; inactive?: boolean }>;
} {
  return React.useMemo(() => {
    const resolved: ResolvedSeries<T>[] = series.map((config, i) => {
      const colorIndex = config.colorIndex ?? i;
      const pattern = config.pattern ?? PATTERN_CYCLE[i % PATTERN_CYCLE.length];
      return {
        config,
        dataKey: String(config.dataKey),
        label: config.label,
        colorIndex,
        colorRef: chartVarRef(colorIndex),
        pattern,
        strokeDasharray: config.strokeDasharray,
        stackId: config.stackId,
        hidden: !!config.hidden,
      };
    });

    const visible = resolved.filter((s) => !s.hidden);
    const usedPatterns = visible.map((s) => ({ colorIndex: s.colorIndex, pattern: s.pattern }));

    const tooltipMeta: Record<string, { label: React.ReactNode; colorRef: string; pattern?: ChartPattern; shape: "square" | "line" | "circle" }> = {};
    for (const s of resolved) {
      tooltipMeta[s.dataKey] = { label: s.label, colorRef: s.colorRef, pattern: s.pattern, shape };
    }

    const legendItems = resolved.map((s) => ({
      key: s.dataKey,
      label: s.label,
      colorRef: s.colorRef,
      pattern: s.pattern,
      shape,
      dashed: !!s.strokeDasharray,
      inactive: s.hidden,
    }));

    return { resolved, visible, usedPatterns, tooltipMeta, legendItems };
  }, [series, shape]);
}

/**
 * Respects the user's motion preference. Returns `false` (animate) only when motion is allowed and
 * the caller hasn't force-disabled it. Re-evaluates if the OS preference changes mid-session.
 */
export function useChartAnimationEnabled(disableAnimation: boolean | undefined): boolean {
  const [reduced, setReduced] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    // addEventListener is the modern API; guarded for older Safari.
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", update);
      return () => mq.removeEventListener("change", update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, []);

  return !disableAnimation && !reduced;
}
