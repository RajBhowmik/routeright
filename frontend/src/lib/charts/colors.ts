"use client";

import * as React from "react";

/* -------------------------------------------------------------------------------------------------
 * Chart color access — the single source of truth for series colors in every chart wrapper.
 *
 * Tokens are law: chart series MUST use the generated categorical palette emitted by the design
 * system as the CSS custom properties --chart-1 .. --chart-N (see src/styles/tokens.css). Those
 * vars flip automatically under [data-theme="dark"], so reading them keeps charts on-system in both
 * themes with zero hardcoded color. We NEVER read raw hex and NEVER inline a literal color.
 *
 * Recharts needs a concrete color string for stroke/fill (it can't take a Tailwind class on its
 * geometry). We bridge that gap here:
 *   • getChartColors()      — resolves the actual computed values of --chart-* at call time (browser).
 *   • chartVarRef(i)        — returns the CSS var *reference* string `var(--chart-i)` for SSR / when
 *                              a live value isn't needed; the browser still resolves it to the token.
 *   • useChartColors()      — a hook that resolves on mount and re-resolves when the theme attribute
 *                              flips, so a runtime light/dark toggle repaints series correctly.
 *
 * Because the palette is categorical and finite, requests beyond the palette length wrap around
 * (modulo), exactly like a Recharts color cycle — but always staying inside the token set.
 * -----------------------------------------------------------------------------------------------*/

/** How many --chart-* tokens the design system emits. The generator produces a 6-hue palette. */
export const CHART_TOKEN_COUNT = 6;

/** The CSS custom-property name for the i-th (0-based) chart token, e.g. `--chart-1`. */
export function chartVarName(index: number): string {
  const n = (((index % CHART_TOKEN_COUNT) + CHART_TOKEN_COUNT) % CHART_TOKEN_COUNT) + 1;
  return `--chart-${n}`;
}

/**
 * A CSS `var()` reference to the i-th chart token, e.g. `var(--chart-2)`. Safe to hand straight to
 * Recharts `stroke`/`fill`: the browser resolves it against the token at paint time, so it tracks
 * the active [data-theme] automatically. Prefer this over a resolved value unless you specifically
 * need the literal string (e.g. to build an SVG gradient stop in code).
 */
export function chartVarRef(index: number): string {
  return `var(${chartVarName(index)})`;
}

export interface GetChartColorsOptions {
  /** How many colors to return. @default CHART_TOKEN_COUNT */
  count?: number;
  /**
   * Element to resolve the custom properties against (so a scoped [data-theme] subtree wins over the
   * document default). @default document.documentElement
   */
  element?: Element | null;
  /**
   * When the literal value can't be read (SSR, or an empty var), fall back to the `var(--chart-*)`
   * reference string instead of an empty string, so geometry still paints. @default true
   */
  fallbackToVarRef?: boolean;
}

/**
 * Resolve the live values of the chart palette (`--chart-1 .. --chart-N`).
 *
 * In the browser this returns the *computed* token values (e.g. `oklch(0.65 0.15 30)`), reflecting
 * the current theme. On the server (or before hydration) `getComputedStyle` is unavailable, so each
 * entry falls back to its `var(--chart-i)` reference string — which the browser still resolves to
 * the right token once painted. Either way you get an on-system color, never a hardcoded one.
 *
 * @returns an array of `count` color strings, cycling through the palette when `count` exceeds it.
 */
export function getChartColors(options: GetChartColorsOptions = {}): string[] {
  const { count = CHART_TOKEN_COUNT, element, fallbackToVarRef = true } = options;

  const canRead =
    typeof window !== "undefined" &&
    typeof getComputedStyle === "function" &&
    typeof document !== "undefined";

  const root = element ?? (canRead ? document.documentElement : null);
  const styles = canRead && root ? getComputedStyle(root) : null;

  return Array.from({ length: Math.max(0, count) }, (_, i) => {
    const name = chartVarName(i);
    const raw = styles?.getPropertyValue(name).trim();
    if (raw) return raw;
    return fallbackToVarRef ? `var(${name})` : "";
  });
}

/** Resolve a single series color by (0-based) index, honoring the active theme when in the browser. */
export function getChartColor(index: number, options: Omit<GetChartColorsOptions, "count"> = {}): string {
  const name = chartVarName(index);
  const canRead =
    typeof window !== "undefined" &&
    typeof getComputedStyle === "function" &&
    typeof document !== "undefined";
  const root = options.element ?? (canRead ? document.documentElement : null);
  const raw = canRead && root ? getComputedStyle(root).getPropertyValue(name).trim() : "";
  if (raw) return raw;
  return options.fallbackToVarRef === false ? "" : `var(${name})`;
}

/**
 * React hook: resolve the chart palette and keep it fresh across theme flips.
 *
 * Resolves once after mount (so SSR markup matches, then upgrades to live values), and again
 * whenever the `[data-theme]`/`class`/`style` attribute on the observed element changes — covering
 * a runtime light/dark toggle. Returns `count` token-derived color strings.
 */
export function useChartColors(
  count: number = CHART_TOKEN_COUNT,
  element?: Element | null,
): string[] {
  // Start from the var-reference strings so the first paint is already on-system and stable for SSR.
  const initial = React.useMemo(
    () => getChartColors({ count, fallbackToVarRef: true, element: undefined }),
    [count],
  );
  const [colors, setColors] = React.useState<string[]>(initial);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const target = element ?? document.documentElement;
    const resolve = () => setColors(getChartColors({ count, element: target }));

    resolve();

    const observer = new MutationObserver(resolve);
    observer.observe(target, {
      attributes: true,
      attributeFilter: ["data-theme", "class", "style"],
    });
    // The document root also carries the theme even when a scoped element is observed.
    if (target !== document.documentElement) {
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme", "class", "style"],
      });
    }
    return () => observer.disconnect();
  }, [count, element]);

  return colors;
}
