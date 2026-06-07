"use client";

import * as React from "react";

import type { ChartPattern } from "./types";
import { chartVarRef } from "./colors";

/* -------------------------------------------------------------------------------------------------
 * SVG fill patterns — the "don't encode meaning by color alone" layer (WCAG 1.4.1 / 1.4.11).
 *
 * Each series can carry a texture (diagonal hatch, dots, grid, …) painted IN its own token color.
 * We register one <pattern> per (palette color, texture) pair inside the chart's <defs>, then a
 * series fills with `url(#<id>)` instead of a flat color. The result is distinguishable in
 * grayscale, for color-blind users, and when printed — while still being fully on-system, because
 * the stroke/fill of the texture is a `var(--chart-*)` reference that tracks the theme.
 *
 * Recharts renders into the same SVG, so injecting <defs> via a custom layer (or the chart's
 * children) makes these ids resolvable by `fill="url(#id)"` on Bar/Area/Pie geometry.
 * -----------------------------------------------------------------------------------------------*/

/** Deterministic, collision-resistant id for a (color index, pattern) pair within a chart instance. */
export function patternId(scope: string, colorIndex: number, pattern: ChartPattern): string {
  return `${scope}-pat-${colorIndex}-${pattern}`;
}

/**
 * Resolve the fill a series should use. `solid`/`none` paint with the flat token color reference;
 * any texture paints with `url(#patternId)`. Either way the underlying color is a chart token.
 */
export function patternFill(scope: string, colorIndex: number, pattern: ChartPattern): string {
  if (pattern === "none" || pattern === "solid") return chartVarRef(colorIndex);
  return `url(#${patternId(scope, colorIndex, pattern)})`;
}

interface SinglePatternProps {
  id: string;
  /** The series' token color, as a `var(--chart-*)` reference. */
  color: string;
  pattern: Exclude<ChartPattern, "none" | "solid">;
  /**
   * Opacity of the solid backing tint behind the texture, so areas/bars keep a sense of their hue
   * while the texture provides the non-color signal. @default 0.14
   */
  backingOpacity?: number;
}

/** One <pattern> definition. Coordinates are unitless SVG user space (no layout px). */
function SinglePattern({ id, color, pattern, backingOpacity = 0.14 }: SinglePatternProps) {
  const size = 8;
  const stroke = 1.5;

  const backing =
    backingOpacity > 0 ? (
      <rect width={size} height={size} fill={color} opacity={backingOpacity} />
    ) : null;

  let texture: React.ReactNode = null;
  switch (pattern) {
    case "diagonal":
      texture = (
        <path
          d={`M0,${size} L${size},0 M-2,2 L2,-2 M${size - 2},${size + 2} L${size + 2},${size - 2}`}
          stroke={color}
          strokeWidth={stroke}
          shapeRendering="auto"
        />
      );
      break;
    case "diagonal-reverse":
      texture = (
        <path
          d={`M0,0 L${size},${size} M-2,${size - 2} L2,${size + 2} M${size - 2},-2 L${size + 2},2`}
          stroke={color}
          strokeWidth={stroke}
          shapeRendering="auto"
        />
      );
      break;
    case "horizontal":
      texture = (
        <path
          d={`M0,${size / 2} L${size},${size / 2}`}
          stroke={color}
          strokeWidth={stroke}
        />
      );
      break;
    case "grid":
      texture = (
        <path
          d={`M0,0 L0,${size} M0,0 L${size},0`}
          stroke={color}
          strokeWidth={1}
          fill="none"
        />
      );
      break;
    case "dots":
      texture = <circle cx={size / 2} cy={size / 2} r={1.5} fill={color} />;
      break;
  }

  return (
    <pattern
      id={id}
      patternUnits="userSpaceOnUse"
      width={size}
      height={size}
      patternContentUnits="userSpaceOnUse"
    >
      {backing}
      {texture}
    </pattern>
  );
}

export interface ChartPatternDefsProps {
  /** Unique-per-chart scope used to namespace pattern ids (pass a React id). */
  scope: string;
  /** The (colorIndex, pattern) pairs actually used by the chart's series. */
  used: Array<{ colorIndex: number; pattern: ChartPattern }>;
  /** Backing tint opacity for textured fills. @default 0.14 */
  backingOpacity?: number;
}

/**
 * Renders the `<defs>` block with exactly the patterns the chart's series use. De-duplicates pairs
 * so each (color, texture) is defined once. Drop this inside the chart's children (Recharts forwards
 * unknown children into the SVG), or render it standalone in an absolutely-positioned <svg>.
 */
export function ChartPatternDefs({ scope, used, backingOpacity }: ChartPatternDefsProps) {
  const unique = React.useMemo(() => {
    const seen = new Set<string>();
    const out: Array<{ id: string; colorIndex: number; pattern: Exclude<ChartPattern, "none" | "solid"> }> = [];
    for (const u of used) {
      if (u.pattern === "none" || u.pattern === "solid") continue;
      const id = patternId(scope, u.colorIndex, u.pattern);
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ id, colorIndex: u.colorIndex, pattern: u.pattern });
    }
    return out;
  }, [scope, used]);

  if (unique.length === 0) return null;

  return (
    <defs>
      {unique.map((u) => (
        <SinglePattern
          key={u.id}
          id={u.id}
          color={chartVarRef(u.colorIndex)}
          pattern={u.pattern}
          backingOpacity={backingOpacity}
        />
      ))}
    </defs>
  );
}
