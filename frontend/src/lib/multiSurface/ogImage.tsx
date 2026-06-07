/**
 * ogImage.tsx — OG / social-share image template (1200×630) for apps GODMode
 * generates, rendered by satori / @vercel/og.
 *
 * WHY A SPECIAL TEMPLATE
 * OG images are rasterised server-side by satori. Satori does NOT run a browser:
 * it supports only a flexbox subset of CSS via *inline* styles — no Tailwind, no
 * CSS variables, no `display: block`/`grid`, no shorthand `background`, no
 * `gap` on some versions, every leaf must be flex. So this template, like the
 * email surface, projects the design tokens to concrete hex (see ./theme.ts)
 * and accepts the resolved palette as props. Tokens remain law; we emit hex
 * because satori cannot consume the variables.
 *
 * OUTPUT
 * A 1200×630 (the canonical OG aspect, 1.91:1) element tree: a token-colored
 * background with a subtle brand-tinted accent bar, an eyebrow/category label, a
 * large title, an optional description, a chart-palette accent rule, and a
 * footer row with the brand wordmark + an optional URL/handle. Returns a plain
 * React element (NOT HTML) — hand it straight to `new ImageResponse(...)`.
 *
 * ACCESSIBILITY / QUALITY
 * Foreground colors are auto-selected to contrast with the chosen background via
 * ./theme.ts helpers, so text stays legible whatever brand color is injected.
 * The function also returns the dimensions so the caller can set the matching
 * ImageResponse size and the <meta og:image:width/height> tags.
 *
 * DEPENDENCY INJECTION
 * No secrets, no network. Fonts are passed by the caller to ImageResponse (we
 * only reference family names from the theme). Everything is a prop.
 *
 * USAGE (Next.js / edge, illustrative — not imported here):
 *   import { ImageResponse } from "@vercel/og";
 *   import { OgImage, OG_SIZE } from "uiSystem/multiSurface/ogImage";
 *   export default function handler(req) {
 *     return new ImageResponse(
 *       <OgImage brand="Acme" title="Ship faster" theme={hexTheme} />,
 *       { ...OG_SIZE },
 *     );
 *   }
 */

import * as React from "react";
import {
  resolveSurfaceTheme,
  readableOn,
  flattenAlpha,
  type PartialSurfaceTheme,
} from "./theme";

/** Canonical OG image dimensions (1.91:1). Spread into `new ImageResponse`. */
export const OG_SIZE = { width: 1200, height: 630 } as const;

/* ──────────────────────────────────────────────────────────────────────────
   Props
   ────────────────────────────────────────────────────────────────────────── */

export interface OgImageProps {
  /** Brand / product name shown in the footer wordmark. Required. */
  brand: string;
  /** The main title (the headline of the shared page). Required. */
  title: string;
  /** Optional supporting description under the title. */
  description?: string;
  /** Optional small eyebrow/category label above the title (e.g. "Blog"). */
  eyebrow?: string;
  /** Optional URL / handle shown on the right of the footer (e.g. "acme.com"). */
  url?: string;
  /**
   * Absolute URL to a logo image rendered in the footer beside the wordmark.
   * (satori fetches/embeds it server-side.) Requires an explicit size.
   */
  logoSrc?: string;
  /** Logo height in px when `logoSrc` is set. @default 40 */
  logoHeight?: number;
  /** Host-injected hex theme; defaults fill any gap. `scheme` picks light/dark. */
  theme?: PartialSurfaceTheme;
  /**
   * Visual treatment:
   *  - "accent-bar" (default): left brand bar + clean surface.
   *  - "gradient": brand→surface diagonal wash behind content.
   *  - "minimal": flat surface, no decoration.
   */
  variant?: "accent-bar" | "gradient" | "minimal";
}

/* ──────────────────────────────────────────────────────────────────────────
   Helpers
   ────────────────────────────────────────────────────────────────────────── */

/** Truncate to a sane number of characters so titles don't overflow the canvas. */
function clampText(value: string, max: number): string {
  const t = value.trim();
  return t.length <= max ? t : `${t.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

/* ──────────────────────────────────────────────────────────────────────────
   Component
   ────────────────────────────────────────────────────────────────────────── */

/**
 * Render the 1200×630 OG image element tree. Returns a React element suitable
 * for `@vercel/og`'s `ImageResponse`. Every leaf node carries `display:flex`
 * because satori requires it.
 */
export function OgImage({
  brand,
  title,
  description,
  eyebrow,
  url,
  logoSrc,
  logoHeight = 40,
  theme,
  variant = "accent-bar",
}: OgImageProps): React.ReactElement {
  const { colors, fonts, chart } = resolveSurfaceTheme(theme, theme?.scheme ?? "light");

  // satori has no alpha compositing for some props; pre-flatten the canvas color.
  const surface = flattenAlpha(colors.surface, colors.bg);
  const fg = colors.fg;
  const muted = colors.fgMuted;
  const onPrimary = readableOn(colors.primary, "#ffffff", colors.fg);

  // Background per variant. satori needs `backgroundImage` for gradients and a
  // solid `backgroundColor` otherwise (no `background` shorthand).
  const rootBackground: React.CSSProperties =
    variant === "gradient"
      ? {
          backgroundColor: surface,
          backgroundImage: `linear-gradient(135deg, ${colors.primary} 0%, ${surface} 55%, ${surface} 100%)`,
        }
      : { backgroundColor: surface };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: `${OG_SIZE.width}px`,
        height: `${OG_SIZE.height}px`,
        padding: "64px 72px",
        fontFamily: fonts.sans,
        color: fg,
        ...rootBackground,
      }}
    >
      {/* Left brand accent bar (accent-bar variant only) */}
      {variant === "accent-bar" ? (
        <div
          style={{
            display: "flex",
            position: "absolute",
            top: 0,
            left: 0,
            width: "16px",
            height: `${OG_SIZE.height}px`,
            backgroundColor: colors.primary,
          }}
        />
      ) : null}

      {/* Top block: eyebrow + title + description */}
      <div style={{ display: "flex", flexDirection: "column" }}>
        {eyebrow ? (
          <div
            style={{
              display: "flex",
              alignSelf: "flex-start",
              backgroundColor: colors.primary,
              color: onPrimary,
              fontSize: "22px",
              fontWeight: 600,
              letterSpacing: "0.04em",
              textTransform: "uppercase",
              padding: "8px 16px",
              borderRadius: "999px",
              marginBottom: "28px",
            }}
          >
            {clampText(eyebrow, 28)}
          </div>
        ) : null}

        <div
          style={{
            display: "flex",
            fontFamily: fonts.heading,
            fontSize: "68px",
            lineHeight: 1.08,
            fontWeight: 800,
            color: fg,
            letterSpacing: "-0.02em",
          }}
        >
          {clampText(title, 110)}
        </div>

        {description ? (
          <div
            style={{
              display: "flex",
              fontSize: "30px",
              lineHeight: 1.35,
              color: muted,
              marginTop: "24px",
              maxWidth: "920px",
            }}
          >
            {clampText(description, 180)}
          </div>
        ) : null}
      </div>

      {/* Footer: chart-palette accent rule + brand row */}
      <div style={{ display: "flex", flexDirection: "column" }}>
        {/* A short multi-hue rule from the chart palette ties the image to the
            app's categorical colors without relying on any single one. */}
        <div style={{ display: "flex", marginBottom: "28px" }}>
          {chart.map((c, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                width: "56px",
                height: "8px",
                backgroundColor: c,
                borderRadius: "999px",
                marginRight: i < chart.length - 1 ? "8px" : "0px",
              }}
            />
          ))}
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", flexDirection: "row", alignItems: "center" }}>
            {logoSrc ? (
              // eslint-disable-next-line @next/next/no-img-element -- satori embeds this server-side
              <img
                src={logoSrc}
                height={logoHeight}
                alt=""
                style={{ display: "flex", height: `${logoHeight}px`, marginRight: "16px" }}
              />
            ) : null}
            <div
              style={{
                display: "flex",
                fontFamily: fonts.heading,
                fontSize: "30px",
                fontWeight: 700,
                color: fg,
              }}
            >
              {clampText(brand, 40)}
            </div>
          </div>

          {url ? (
            <div style={{ display: "flex", fontSize: "26px", color: muted }}>
              {clampText(url, 48)}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default OgImage;
