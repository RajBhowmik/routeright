/**
 * motion.ts — the single source of truth for animation across generated apps.
 *
 * TOKENS ARE LAW. Durations are *read from* the design-system CSS variables
 * (`--motion-fast` / `--motion-base` / `--motion-slow`) and easing curves from
 * (`--ease-standard` / `--ease-entrance` / `--ease-hover` / `--ease-morph` /
 * `--ease-exit`), which the app injects via tailwind/theme.css + tokens.css.
 * Those values are archetype-specific and unknown at emit time, so this module
 * never hardcodes a "real" timing — it resolves the live CSS-variable value at
 * runtime and falls back to a calm, mid-range default only when the variable is
 * absent (e.g. server render, tests, or a token sheet that predates a key).
 *
 * Everything degrades under `prefers-reduced-motion: reduce`: variants collapse
 * to opacity-only (or instant) and transitions drop to a near-zero duration, so
 * motion-sensitive users get a static, flicker-free UI. This mirrors the global
 * reduced-motion rule already emitted into tokens.css, but also covers the
 * JS-driven Framer Motion path the CSS rule cannot reach.
 *
 * Dependency injection: nothing here assumes a fixed timing. `getTransition()`,
 * the variant factories, and `resolveDuration()` all accept overrides so callers
 * (or a host design system) can inject their own durations/curves/springs.
 *
 * Peer dependency: framer-motion (^12). Imported via the public `framer-motion`
 * entrypoint so it tracks whatever version the generated app installs.
 */

import * as React from "react";
import type { Transition, Variants } from "framer-motion";

/* ──────────────────────────────────────────────────────────────────────────
   Token names — kept in one place so a token rename is a one-line change.
   ────────────────────────────────────────────────────────────────────────── */

/** CSS custom properties that carry motion durations (defined in tokens.css). */
export const DURATION_VARS = {
  fast: "--motion-fast",
  base: "--motion-base",
  slow: "--motion-slow",
} as const;

/** CSS custom properties that carry easing curves (defined in tokens.css). */
export const EASING_VARS = {
  /** Default in/out — most transitions. Backed by `--ease-standard`. */
  standard: "--ease-standard",
  /** Expo-out — heroes, modals, big reveals. */
  entrance: "--ease-entrance",
  /** Quart-out — micro-interactions, hovers. */
  hover: "--ease-hover",
  /** In-out-cubic — FLIP / shared-element / layout morphs. */
  morph: "--ease-morph",
  /** Quart-in — exits only. */
  exit: "--ease-exit",
} as const;

export type DurationToken = keyof typeof DURATION_VARS;
export type EasingToken = keyof typeof EASING_VARS;

/* ──────────────────────────────────────────────────────────────────────────
   JS fallbacks — used ONLY when the CSS variable can't be read (SSR / tests /
   missing token). Deliberately mid-range across the shipped archetypes so a
   fallback render never feels jarringly fast or slow. Durations in seconds
   because Framer Motion's `Transition` is second-based.
   ────────────────────────────────────────────────────────────────────────── */

/** Duration fallbacks, in **seconds** (Framer Motion's unit). */
export const DURATION_FALLBACK_S: Record<DurationToken, number> = {
  fast: 0.15,
  base: 0.2,
  slow: 0.3,
};

/**
 * Easing fallbacks as cubic-bezier control points. Framer Motion accepts a
 * `[number, number, number, number]` tuple directly, so we never have to parse
 * the CSS string into a usable curve when running on the JS side. `standard`
 * mirrors the `cubic-bezier(.2,.8,.2,1)` token the generator emits.
 */
export const EASING_FALLBACK: Record<EasingToken, [number, number, number, number]> = {
  standard: [0.2, 0.8, 0.2, 1],
  entrance: [0.16, 1, 0.3, 1],
  hover: [0.22, 1, 0.36, 1],
  morph: [0.65, 0, 0.35, 1],
  exit: [0.7, 0, 0.84, 0],
};

/** Stagger fallback (seconds) for list/grid reveals. */
export const STAGGER_FALLBACK_S = 0.05;

/** Travel distance (px) for slide/lift variants. Small + token-free. */
const SLIDE_DISTANCE_PX = 8;

/* ──────────────────────────────────────────────────────────────────────────
   Environment + variable resolution
   ────────────────────────────────────────────────────────────────────────── */

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const canUseDOM =
  typeof window !== "undefined" &&
  typeof window.document !== "undefined" &&
  typeof window.getComputedStyle === "function";

/**
 * Read a CSS custom property off an element (defaults to <html>, where tokens.css
 * mounts `:root`). Returns the trimmed string, or `null` when unreadable so
 * callers can fall back deterministically. Never throws.
 */
export function readCssVar(name: string, el?: Element | null): string | null {
  if (!canUseDOM) return null;
  const target = el ?? document.documentElement;
  if (!target) return null;
  try {
    const raw = window.getComputedStyle(target).getPropertyValue(name);
    const trimmed = raw.trim();
    return trimmed.length > 0 ? trimmed : null;
  } catch {
    return null;
  }
}

/**
 * Parse a CSS time token ("200ms" / "0.2s") into **seconds**. Returns `null`
 * for unitless or unparseable input so the caller keeps its fallback rather
 * than animating for an absurd duration.
 */
export function parseCssDuration(value: string | null | undefined): number | null {
  if (!value) return null;
  const match = value.trim().match(/^(-?[\d.]+)\s*(ms|s)?$/i);
  if (!match) return null;
  const n = Number.parseFloat(match[1]);
  if (!Number.isFinite(n)) return null;
  const unit = (match[2] || "ms").toLowerCase();
  return unit === "s" ? n : n / 1000;
}

/**
 * Resolve a duration **token** to seconds, preferring the live CSS variable and
 * falling back to {@link DURATION_FALLBACK_S}. Pass a raw number to bypass token
 * resolution entirely (dependency injection for bespoke timings).
 *
 * @param token A duration token, or a literal number of **seconds**.
 * @param el    Element to read the variable from (defaults to :root / <html>).
 */
export function resolveDuration(token: DurationToken | number, el?: Element | null): number {
  if (typeof token === "number") return token;
  const fromVar = parseCssDuration(readCssVar(DURATION_VARS[token], el));
  return fromVar ?? DURATION_FALLBACK_S[token];
}

/**
 * Resolve an easing **token** to a value Framer Motion can consume. Framer can
 * read a cubic-bezier *string* (e.g. the raw `--ease-standard` value), so we
 * pass the live CSS variable through verbatim when present and fall back to the
 * numeric control-point tuple otherwise. Pass a raw string/array to inject your
 * own curve.
 */
export function resolveEasing(
  token: EasingToken | string | number[],
  el?: Element | null,
): string | number[] {
  if (Array.isArray(token)) return token;
  if (typeof token === "string" && !(token in EASING_VARS)) return token; // already a curve
  const key = token as EasingToken;
  const fromVar = readCssVar(EASING_VARS[key], el);
  return fromVar ?? EASING_FALLBACK[key];
}

/**
 * Resolve the stagger interval (seconds) from `--motion-fast` so list reveals
 * track the app's overall tempo, scaled down to a per-item cadence. Falls back
 * to {@link STAGGER_FALLBACK_S}.
 */
export function resolveStagger(el?: Element | null): number {
  const fast = parseCssDuration(readCssVar(DURATION_VARS.fast, el));
  return fast != null ? Math.max(0.02, fast / 3) : STAGGER_FALLBACK_S;
}

/* ──────────────────────────────────────────────────────────────────────────
   prefers-reduced-motion
   ────────────────────────────────────────────────────────────────────────── */

/**
 * Imperative, SSR-safe check for the reduced-motion preference. Useful outside
 * React (event handlers, imperative animations). Defaults to `false` when the
 * environment has no `matchMedia` (so server output animates normally and the
 * client corrects on hydration via {@link usePrefersReducedMotion}).
 */
export function prefersReducedMotion(): boolean {
  if (!canUseDOM || typeof window.matchMedia !== "function") return false;
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

/**
 * React hook tracking the user's `prefers-reduced-motion` setting, updating live
 * when the OS preference changes. SSR-safe via `useSyncExternalStore`: the
 * server snapshot is `false` and the client subscribes to `matchMedia`.
 *
 * @example
 *   const reduced = usePrefersReducedMotion();
 *   <motion.div variants={fadeIn({ reducedMotion: reduced })} initial="hidden" animate="visible" />
 */
export function usePrefersReducedMotion(): boolean {
  const subscribe = React.useCallback((onChange: () => void) => {
    if (!canUseDOM || typeof window.matchMedia !== "function") return () => {};
    const mql = window.matchMedia(REDUCED_MOTION_QUERY);
    // addEventListener is the modern API; addListener is the Safari < 14 shim.
    if (typeof mql.addEventListener === "function") {
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    }
    mql.addListener(onChange);
    return () => mql.removeListener(onChange);
  }, []);

  return React.useSyncExternalStore(
    subscribe,
    () => (canUseDOM && typeof window.matchMedia === "function"
      ? window.matchMedia(REDUCED_MOTION_QUERY).matches
      : false),
    () => false, // server snapshot — never reduced, client reconciles on mount
  );
}

/* ──────────────────────────────────────────────────────────────────────────
   getTransition() — the shared transition factory
   ────────────────────────────────────────────────────────────────────────── */

export interface GetTransitionOptions {
  /** Duration token, or a literal number of **seconds**. Default: `"base"`. */
  duration?: DurationToken | number;
  /** Easing token, a cubic-bezier string, or a control-point tuple. Default: `"standard"`. */
  easing?: EasingToken | string | number[];
  /** Seconds before the animation starts. Default: `0`. */
  delay?: number;
  /**
   * Honor reduced motion. When `true` the transition collapses to a near-zero
   * duration (no visible movement, but state still settles). Pass the value
   * from {@link usePrefersReducedMotion}. Default: `false`.
   */
  reducedMotion?: boolean;
  /**
   * Use a spring instead of a tween. When set, `easing` is ignored and the
   * spring config is forwarded to Framer Motion. Reduced motion overrides this
   * with an instant tween.
   */
  spring?: Pick<Transition, "stiffness" | "damping" | "mass" | "bounce"> | true;
  /** Read tokens from this element instead of :root (rarely needed). */
  scope?: Element | null;
  /** Extra Framer Motion transition fields, merged last (escape hatch / DI). */
  overrides?: Transition;
}

/**
 * Build a Framer Motion {@link Transition} from design-system tokens.
 *
 * - Durations/easing resolve from CSS variables (see {@link resolveDuration} /
 *   {@link resolveEasing}); pass raw numbers/strings to inject custom timing.
 * - Under reduced motion the result is an effectively instant tween so animated
 *   components settle without movement.
 *
 * @example
 *   <motion.div transition={getTransition({ duration: "slow", easing: "entrance", reducedMotion })} />
 */
export function getTransition(options: GetTransitionOptions = {}): Transition {
  const {
    duration = "base",
    easing = "standard",
    delay = 0,
    reducedMotion = false,
    spring,
    scope,
    overrides,
  } = options;

  // Reduced motion: settle near-instantly, ignore springs/curves entirely.
  if (reducedMotion) {
    return { type: "tween", duration: 0.001, delay: 0, ...overrides };
  }

  if (spring) {
    const springConfig = spring === true ? { stiffness: 320, damping: 30, mass: 1 } : spring;
    return { type: "spring", delay, ...springConfig, ...overrides };
  }

  return {
    type: "tween",
    duration: resolveDuration(duration, scope),
    ease: resolveEasing(easing, scope),
    delay,
    ...overrides,
  };
}

/* ──────────────────────────────────────────────────────────────────────────
   Reusable variants

   Each is a factory taking `reducedMotion` (and optional timing overrides) so a
   single source controls both the animated and the degraded path. When reduced
   motion is on, transform-based movement is dropped: opacity-only for
   appearance variants (no flicker, no jank), and identity transforms for layout.
   ────────────────────────────────────────────────────────────────────────── */

/** Shared timing overrides accepted by every variant factory. */
export interface VariantOptions {
  /** From {@link usePrefersReducedMotion}. Default `false`. */
  reducedMotion?: boolean;
  /** Override the enter duration. Default token `"base"`. */
  duration?: DurationToken | number;
  /** Override the enter easing. Default token `"entrance"`. */
  easing?: EasingToken | string | number[];
  /** Read tokens from this element instead of :root. */
  scope?: Element | null;
}

function enterTransition(o: VariantOptions, fallbackEase: EasingToken): Transition {
  return getTransition({
    duration: o.duration ?? "base",
    easing: o.easing ?? fallbackEase,
    reducedMotion: o.reducedMotion,
    scope: o.scope,
  });
}

function exitTransition(o: VariantOptions): Transition {
  return getTransition({
    duration: o.duration ?? "fast",
    easing: "exit",
    reducedMotion: o.reducedMotion,
    scope: o.scope,
  });
}

/** Simple opacity fade. Identical animated/reduced behavior (opacity is safe). */
export function fadeIn(options: VariantOptions = {}): Variants {
  return {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: enterTransition(options, "entrance") },
    exit: { opacity: 0, transition: exitTransition(options) },
  };
}

/** Rise + fade for content blocks. Reduced motion → opacity only (no Y travel). */
export function slideUp(options: VariantOptions = {}): Variants {
  const reduced = options.reducedMotion ?? false;
  const y = reduced ? 0 : SLIDE_DISTANCE_PX;
  return {
    hidden: { opacity: 0, y },
    visible: { opacity: 1, y: 0, transition: enterTransition(options, "entrance") },
    exit: { opacity: 0, y, transition: exitTransition(options) },
  };
}

/** Subtle scale + fade for popovers/menus/cards. Reduced motion → opacity only. */
export function scaleIn(options: VariantOptions = {}): Variants {
  const reduced = options.reducedMotion ?? false;
  const scale = reduced ? 1 : 0.96;
  return {
    hidden: { opacity: 0, scale },
    visible: { opacity: 1, scale: 1, transition: enterTransition(options, "entrance") },
    exit: { opacity: 0, scale, transition: exitTransition(options) },
  };
}

export interface ListStaggerOptions extends VariantOptions {
  /** Seconds between children. Defaults to {@link resolveStagger} (token-derived). */
  stagger?: number;
  /** Seconds before the first child. Default `0`. */
  delayChildren?: number;
}

/**
 * Parent variant for staggered list/grid reveals. Pair with a child variant
 * (e.g. {@link slideUp} or {@link fadeIn}) on each item. Under reduced motion the
 * stagger collapses to `0` so the whole list appears at once.
 *
 * @example
 *   <motion.ul variants={listStagger({ reducedMotion })} initial="hidden" animate="visible">
 *     {items.map((it) => <motion.li key={it.id} variants={slideUp({ reducedMotion })} />)}
 *   </motion.ul>
 */
export function listStagger(options: ListStaggerOptions = {}): Variants {
  const reduced = options.reducedMotion ?? false;
  const staggerChildren = reduced ? 0 : options.stagger ?? resolveStagger(options.scope);
  const delayChildren = reduced ? 0 : options.delayChildren ?? 0;
  return {
    hidden: {},
    visible: { transition: { staggerChildren, delayChildren } },
    exit: { transition: { staggerChildren: staggerChildren / 2, staggerDirection: -1 } },
  };
}

/**
 * Props for Framer Motion's shared-layout ("FLIP") animations. Spread onto a
 * `<motion.*>` element to animate size/position changes via the `morph` curve.
 * Reduced motion disables layout animation entirely (`layout: false`).
 *
 * @example
 *   <motion.div {...layout({ reducedMotion })}>…</motion.div>
 */
export function layout(
  options: Pick<VariantOptions, "reducedMotion" | "duration" | "scope"> = {},
): { layout: boolean; transition?: Transition } {
  const reduced = options.reducedMotion ?? false;
  if (reduced) return { layout: false };
  return {
    layout: true,
    transition: getTransition({
      duration: options.duration ?? "base",
      easing: "morph",
      scope: options.scope,
    }),
  };
}

/* ──────────────────────────────────────────────────────────────────────────
   Convenience aggregate — import a single object when wiring many components.
   ────────────────────────────────────────────────────────────────────────── */

export const motionVariants = { fadeIn, slideUp, scaleIn, listStagger, layout } as const;

export const motionTokens = {
  durationVars: DURATION_VARS,
  easingVars: EASING_VARS,
  durationFallbackS: DURATION_FALLBACK_S,
  easingFallback: EASING_FALLBACK,
  staggerFallbackS: STAGGER_FALLBACK_S,
} as const;
