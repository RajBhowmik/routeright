/**
 * theme.ts — the tokens-to-hex bridge for surfaces that cannot read CSS.
 *
 * WHY THIS EXISTS
 * Email clients (Gmail, Outlook, Apple Mail, Yahoo, …) strip <style> blocks,
 * ignore CSS custom properties, and never run Tailwind. OG/social-share images
 * are rasterised by satori/@vercel/og, which only understands a flat subset of
 * inline CSS — again, no variables, no utilities. Both surfaces therefore need
 * *concrete* color/radius/spacing values resolved ahead of time.
 *
 * The generated app's real palette is produced per-archetype at build time (see
 * uiSystem/designSystem.js) and is unknown when this module is emitted. So we
 * never hardcode an app's colors. Instead we define a fully-typed `SurfaceTheme`
 * shape that mirrors the semantic design tokens (--color-bg, --color-surface,
 * --color-fg, --color-fg-muted, --color-border, --color-primary,
 * --color-primary-fg, --color-ring, --color-danger/success/warning, --chart-1..6,
 * radii, fonts) and a `resolveSurfaceTheme()` that merges a caller-injected,
 * partial theme over calm, accessible, on-system defaults. Hosts pass their real
 * resolved hex values (e.g. extracted from the token sheet via
 * designSystem.exportPaletteHex) as a prop; we fill any gaps.
 *
 * TOKENS ARE LAW: every value here corresponds 1:1 to a semantic token. We emit
 * hex only because the target surface literally cannot consume a token. Nothing
 * is invented outside the token vocabulary.
 *
 * No secrets, no providers, no side effects — pure data + pure functions.
 */

/* ──────────────────────────────────────────────────────────────────────────
   Types
   ────────────────────────────────────────────────────────────────────────── */

/** Light or dark variant of the palette. Mirrors `[data-theme]`. */
export type ColorScheme = "light" | "dark";

/**
 * The semantic color tokens, as concrete hex strings (`#rrggbb` / `#rrggbbaa`).
 * Keys are the camelCase form of the `--color-*` custom properties the design
 * system emits, so a token rename is a one-line change here.
 */
export interface SurfaceColors {
  /** App background — `--color-bg`. */
  bg: string;
  /** Raised surface (cards, email body) — `--color-surface`. */
  surface: string;
  /** Primary foreground / body text — `--color-fg`. */
  fg: string;
  /** Secondary / muted text — `--color-fg-muted`. */
  fgMuted: string;
  /** Hairline borders & dividers — `--color-border`. */
  border: string;
  /** Brand / primary action fill — `--color-primary`. */
  primary: string;
  /** Readable text on top of `primary` — `--color-primary-fg`. */
  primaryFg: string;
  /** Focus ring — `--color-ring`. */
  ring: string;
  /** Destructive / error — `--color-danger`. */
  danger: string;
  /** Positive / success — `--color-success`. */
  success: string;
  /** Caution / warning — `--color-warning`. */
  warning: string;
}

/** The categorical chart palette (`--chart-1 .. --chart-6`), as hex. */
export type ChartPalette = readonly [string, string, string, string, string, string];

/** Corner radii in CSS px strings — mirrors `--radius-*`. */
export interface SurfaceRadii {
  /** Cards / containers — `--radius-card`. */
  card: string;
  /** Buttons / CTAs — `--radius-button`. */
  button: string;
  /** Inputs / fields — `--radius-input`. */
  input: string;
}

/** Font stacks — mirrors `--font-sans` / `--font-heading` / `--font-mono`. */
export interface SurfaceFonts {
  sans: string;
  heading: string;
  mono: string;
}

/**
 * A complete, hex-resolved theme for non-CSS surfaces. Pass a full one, or a
 * `Partial` to `resolveSurfaceTheme` to merge over defaults.
 */
export interface SurfaceTheme {
  scheme: ColorScheme;
  colors: SurfaceColors;
  chart: ChartPalette;
  radii: SurfaceRadii;
  fonts: SurfaceFonts;
}

/** Deep-partial of {@link SurfaceTheme} accepted as a host-injected prop. */
export interface PartialSurfaceTheme {
  scheme?: ColorScheme;
  colors?: Partial<SurfaceColors>;
  chart?: Partial<ChartPalette> | readonly string[];
  radii?: Partial<SurfaceRadii>;
  fonts?: Partial<SurfaceFonts>;
}

/* ──────────────────────────────────────────────────────────────────────────
   Defaults — calm, neutral, WCAG-AA-contrasting placeholders used ONLY when a
   value is not injected. These are deliberately archetype-agnostic greys + a
   restrained indigo accent so unbranded output still looks intentional and
   stays legible in either scheme; real apps override every field.
   ────────────────────────────────────────────────────────────────────────── */

const SHARED_FONTS: SurfaceFonts = {
  sans: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  heading:
    "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  mono: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace",
};

const SHARED_RADII: SurfaceRadii = { card: "12px", button: "8px", input: "8px" };

const LIGHT_DEFAULT: SurfaceTheme = {
  scheme: "light",
  colors: {
    bg: "#f7f7f8",
    surface: "#ffffff",
    fg: "#16181d",
    fgMuted: "#5b606b",
    border: "#e4e6eb",
    primary: "#4f46e5",
    primaryFg: "#ffffff",
    ring: "#4f46e5",
    danger: "#d92d20",
    success: "#067647",
    warning: "#b54708",
  },
  chart: ["#4f46e5", "#0ea5a4", "#e0651a", "#9333ea", "#2563eb", "#ca8a04"],
  radii: SHARED_RADII,
  fonts: SHARED_FONTS,
};

const DARK_DEFAULT: SurfaceTheme = {
  scheme: "dark",
  colors: {
    bg: "#0c0d10",
    surface: "#16181d",
    fg: "#f3f4f6",
    fgMuted: "#9aa0ac",
    border: "#2b2e36",
    primary: "#8b85f0",
    primaryFg: "#0c0d10",
    ring: "#8b85f0",
    danger: "#f97066",
    success: "#47c98a",
    warning: "#f5a623",
  },
  chart: ["#8b85f0", "#2dd4bf", "#fb923c", "#c084fc", "#60a5fa", "#facc15"],
  radii: SHARED_RADII,
  fonts: SHARED_FONTS,
};

/** The built-in default theme for a given scheme (cloned defensively). */
export function defaultSurfaceTheme(scheme: ColorScheme = "light"): SurfaceTheme {
  const base = scheme === "dark" ? DARK_DEFAULT : LIGHT_DEFAULT;
  return {
    scheme: base.scheme,
    colors: { ...base.colors },
    chart: [...base.chart] as unknown as ChartPalette,
    radii: { ...base.radii },
    fonts: { ...base.fonts },
  };
}

/* ──────────────────────────────────────────────────────────────────────────
   Resolution
   ────────────────────────────────────────────────────────────────────────── */

/** Merge a 6-tuple chart palette, keeping defaults for any missing/blank slot. */
function mergeChart(
  base: ChartPalette,
  override: PartialSurfaceTheme["chart"],
): ChartPalette {
  if (!override) return [...base] as unknown as ChartPalette;
  const src = Array.isArray(override) ? override : Object.values(override);
  return base.map((fallback, i) => {
    const v = src[i];
    return typeof v === "string" && v.trim() ? v.trim() : fallback;
  }) as unknown as ChartPalette;
}

/** Drop `undefined`/empty-string entries so they don't clobber defaults. */
function defined<T extends object>(obj?: Partial<T>): Partial<T> {
  if (!obj) return {};
  const out: Partial<T> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined && v !== null && !(typeof v === "string" && v.trim() === "")) {
      (out as Record<string, unknown>)[k] = v;
    }
  }
  return out;
}

/**
 * Resolve a caller-injected partial theme into a complete {@link SurfaceTheme}.
 *
 * The host injects whatever concrete hex values it has (typically the output of
 * the design system's palette export for the active scheme); everything omitted
 * falls back to the calm built-in default for that scheme. This is the single
 * entry point every non-CSS surface (email, OG image) uses to obtain colors.
 *
 * @param theme   Partial theme from the host (props). May be `undefined`.
 * @param scheme  Preferred scheme when `theme.scheme` is absent. Default "light".
 */
export function resolveSurfaceTheme(
  theme?: PartialSurfaceTheme,
  scheme: ColorScheme = "light",
): SurfaceTheme {
  const chosen = theme?.scheme ?? scheme;
  const base = defaultSurfaceTheme(chosen);
  return {
    scheme: chosen,
    colors: { ...base.colors, ...defined<SurfaceColors>(theme?.colors) },
    chart: mergeChart(base.chart, theme?.chart),
    radii: { ...base.radii, ...defined<SurfaceRadii>(theme?.radii) },
    fonts: { ...base.fonts, ...defined<SurfaceFonts>(theme?.fonts) },
  };
}

/* ──────────────────────────────────────────────────────────────────────────
   Hex helpers — small, dependency-free utilities shared by email + OG image.
   ────────────────────────────────────────────────────────────────────────── */

/** Normalise `#rgb` / `#rrggbb` / `#rrggbbaa` to lowercase `#rrggbb(aa)`. */
export function normalizeHex(hex: string): string {
  const m = hex.trim().replace(/^#/, "");
  const full =
    m.length === 3
      ? m.split("").map((c) => c + c).join("")
      : m.length === 4
        ? m.split("").map((c) => c + c).join("")
        : m;
  return `#${full.toLowerCase()}`;
}

/** Parse a hex color to `{ r, g, b, a }` with channels in 0..255 (a in 0..1). */
export function hexToRgba(hex: string): { r: number; g: number; b: number; a: number } {
  const m = normalizeHex(hex).slice(1);
  const r = parseInt(m.slice(0, 2), 16) || 0;
  const g = parseInt(m.slice(2, 4), 16) || 0;
  const b = parseInt(m.slice(4, 6), 16) || 0;
  const a = m.length >= 8 ? (parseInt(m.slice(6, 8), 16) || 0) / 255 : 1;
  return { r, g, b, a };
}

/**
 * Flatten a (possibly translucent) color onto an opaque background, returning an
 * opaque `#rrggbb`. Email + raster surfaces don't reliably support alpha, so we
 * pre-composite. `over` defaults to the theme surface white.
 */
export function flattenAlpha(hex: string, over = "#ffffff"): string {
  const fg = hexToRgba(hex);
  if (fg.a >= 1) return normalizeHex(hex).slice(0, 7);
  const bg = hexToRgba(over);
  const mix = (f: number, b: number) => Math.round(f * fg.a + b * (1 - fg.a));
  const to2 = (n: number) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, "0");
  return `#${to2(mix(fg.r, bg.r))}${to2(mix(fg.g, bg.g))}${to2(mix(fg.b, bg.b))}`;
}

/** Relative luminance (WCAG 2.x) of a hex color, 0 (black) … 1 (white). */
export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgba(hex);
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** WCAG 2.x contrast ratio (1…21) between two hex colors. */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Pick whichever of two foreground candidates contrasts better with `bg`.
 * Used so an auto-derived label on a brand fill stays legible regardless of how
 * light/dark the injected brand color is.
 */
export function readableOn(
  bg: string,
  light = "#ffffff",
  dark = "#16181d",
): string {
  return contrastRatio(light, bg) >= contrastRatio(dark, bg) ? light : dark;
}
