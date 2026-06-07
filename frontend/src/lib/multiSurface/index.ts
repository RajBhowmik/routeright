/**
 * index.ts — public surface of the multi-surface output module (v2 Stage 26)
 * for apps GODMode generates.
 *
 * This module renders the app's design system onto surfaces that are NOT the
 * live web view and therefore cannot consume Tailwind utilities or CSS custom
 * properties:
 *
 *   • print.css                — token-aware @media print stylesheet (import for
 *                                 side effects: `import "uiSystem/multiSurface/print.css"`).
 *   • theme.ts                 — the tokens-to-hex bridge + hex helpers shared by
 *                                 the email and OG surfaces.
 *   • email/BaseEmail.tsx      — react-email shell (inline, token-derived styles).
 *   • email/TransactionalEmail — a ready-to-send transactional email template.
 *   • ogImage.tsx              — a 1200×630 OG/social image for satori/@vercel/og.
 *   • pdf.ts                   — exportToPdf(target, opts): window.print path +
 *                                 a documented server/satori renderer hook.
 *
 * Tokens are law everywhere: each surface emits concrete values only because its
 * medium cannot read the variables; nothing here invents off-token colors.
 *
 * Note: `print.css` is a stylesheet, not a JS export, so it is imported for its
 * side effects rather than re-exported here.
 */

export {
  resolveSurfaceTheme,
  defaultSurfaceTheme,
  normalizeHex,
  hexToRgba,
  flattenAlpha,
  relativeLuminance,
  contrastRatio,
  readableOn,
  type ColorScheme,
  type SurfaceColors,
  type ChartPalette,
  type SurfaceRadii,
  type SurfaceFonts,
  type SurfaceTheme,
  type PartialSurfaceTheme,
} from "./theme";

export {
  BaseEmail,
  buildEmailStyles,
  type BaseEmailProps,
  type EmailBrand,
  type EmailFooter,
  type EmailStyles,
} from "./email/BaseEmail";

export {
  TransactionalEmail,
  type TransactionalEmailProps,
  type EmailAction,
  type EmailDetailRow,
} from "./email/TransactionalEmail";

export {
  OgImage,
  OG_SIZE,
  type OgImageProps,
} from "./ogImage";

export {
  exportToPdf,
  download,
  type PdfTarget,
  type PdfPageSize,
  type PdfOrientation,
  type PdfServerRenderer,
  type PdfServerRequest,
  type ExportToPdfOptions,
  type ExportToPdfResult,
} from "./pdf";
