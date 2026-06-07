/**
 * BaseEmail.tsx — the shared email shell for apps GODMode generates.
 *
 * WHY INLINE STYLES (NOT TAILWIND)
 * Email clients are not browsers. Gmail strips <style> blocks and class-based
 * CSS, Outlook (Word engine) ignores most modern CSS, and almost none support
 * CSS custom properties or Tailwind utilities. The only reliable styling is
 * INLINE styles on table-based layout. So this shell does NOT use the app's
 * `bg-*`/`text-*` token utilities (they would silently no-op in mail). Instead
 * it accepts a `theme` prop and derives every inline value from the resolved
 * hex palette (see ../theme.ts), which is the email-safe projection of the same
 * design tokens. Tokens are still law — we just emit their hex form because the
 * medium cannot consume the variables.
 *
 * STRUCTURE
 * BaseEmail provides the document scaffold (Html/Head/Preview/Body) and a
 * centered, max-width "card" surface with a header (brand), a body slot, and a
 * footer (legal / unsubscribe). Concrete templates (e.g. TransactionalEmail)
 * compose their content into the body. Layout uses react-email primitives,
 * which render to bulletproof, table-based HTML.
 *
 * ACCESSIBILITY
 * - lang on <Html> for screen readers and translation.
 * - A <Preview> line for the inbox snippet.
 * - The brand logo requires `alt`; the wordmark fallback uses real text.
 * - The unsubscribe/footer links are real <a> with discernible text.
 * - Foreground colors are AA-checked against their surface in ../theme.ts
 *   defaults; host-injected colors are the host's responsibility but we still
 *   auto-pick a readable on-primary color for any derived chip.
 *
 * DEPENDENCY INJECTION
 * No secrets. URLs (logo, unsubscribe, brand href), brand name, preview text,
 * and the full theme are props. Nothing is hardcoded or fetched.
 *
 * PEER DEPENDENCY: @react-email/components (^0.0.x / 0.x). Imported from the
 * public entrypoint so it tracks the generated app's installed version.
 */

import * as React from "react";
import {
  Body,
  Container,
  Head,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import {
  resolveSurfaceTheme,
  readableOn,
  type PartialSurfaceTheme,
  type SurfaceTheme,
} from "../theme";

/* ──────────────────────────────────────────────────────────────────────────
   Props
   ────────────────────────────────────────────────────────────────────────── */

/** Brand identity shown in the email header + footer. */
export interface EmailBrand {
  /** Brand / product name. Used as the wordmark and in the footer line. */
  name: string;
  /** Absolute https URL the brand mark links to (homepage). Optional. */
  href?: string;
  /** Absolute https URL of a logo image. Falls back to a text wordmark. */
  logoUrl?: string;
  /** Required alt text when `logoUrl` is set (a11y). Defaults to `name`. */
  logoAlt?: string;
  /** Logo render width in px (height auto). @default 132 */
  logoWidth?: number;
}

/** Footer content. All optional; omitted pieces are simply not rendered. */
export interface EmailFooter {
  /** Postal address / legal line (CAN-SPAM etc.). */
  address?: string;
  /** Absolute unsubscribe URL. Renders an "Unsubscribe" link when present. */
  unsubscribeUrl?: string;
  /** Absolute "manage preferences" URL. */
  preferencesUrl?: string;
  /** Extra fine print rendered under the links. */
  legal?: string;
}

export interface BaseEmailProps {
  /** Inbox preview/snippet text (hidden in the body, shown in clients). */
  preview: string;
  /** Brand identity. */
  brand: EmailBrand;
  /**
   * Host-injected hex theme (the email-safe projection of the app's tokens).
   * Anything omitted falls back to calm, AA-contrasting defaults. The `scheme`
   * controls whether the light or dark default set is used; most marketing/
   * transactional mail uses "light".
   */
  theme?: PartialSurfaceTheme;
  /** Footer content (legal, unsubscribe, preferences). */
  footer?: EmailFooter;
  /** The email body. Typically composed by a concrete template. */
  children?: React.ReactNode;
}

/* ──────────────────────────────────────────────────────────────────────────
   Inline-style builder — one place that turns a resolved theme into the inline
   style objects react-email needs. Exported so concrete templates style their
   own body content with the SAME token-derived values.
   ────────────────────────────────────────────────────────────────────────── */

export interface EmailStyles {
  body: React.CSSProperties;
  container: React.CSSProperties;
  card: React.CSSProperties;
  header: React.CSSProperties;
  wordmark: React.CSSProperties;
  bodySection: React.CSSProperties;
  heading: React.CSSProperties;
  paragraph: React.CSSProperties;
  muted: React.CSSProperties;
  hr: React.CSSProperties;
  footer: React.CSSProperties;
  footerText: React.CSSProperties;
  footerLink: React.CSSProperties;
  /** Primary CTA button (token primary fill + auto-readable label). */
  cta: React.CSSProperties;
  /** Secondary CTA — outlined, primary-colored. */
  ctaSecondary: React.CSSProperties;
}

/** Build the inline style set from a resolved {@link SurfaceTheme}. */
export function buildEmailStyles(theme: SurfaceTheme): EmailStyles {
  const { colors, radii, fonts } = theme;
  // Auto-pick a label color that contrasts with whatever brand fill was injected.
  const onPrimary = readableOn(colors.primary, "#ffffff", colors.fg);

  return {
    body: {
      backgroundColor: colors.bg,
      color: colors.fg,
      fontFamily: fonts.sans,
      margin: 0,
      padding: 0,
      width: "100%",
      WebkitTextSizeAdjust: "100%",
    },
    container: {
      maxWidth: "600px",
      margin: "0 auto",
      padding: "24px 12px",
      width: "100%",
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radii.card,
      border: `1px solid ${colors.border}`,
      overflow: "hidden",
    },
    header: {
      padding: "28px 32px 8px",
      textAlign: "left",
    },
    wordmark: {
      fontFamily: fonts.heading,
      fontSize: "20px",
      lineHeight: "24px",
      fontWeight: 700,
      color: colors.fg,
      textDecoration: "none",
      margin: 0,
    },
    bodySection: {
      padding: "8px 32px 24px",
    },
    heading: {
      fontFamily: fonts.heading,
      fontSize: "22px",
      lineHeight: "30px",
      fontWeight: 700,
      color: colors.fg,
      margin: "16px 0 8px",
    },
    paragraph: {
      fontFamily: fonts.sans,
      fontSize: "15px",
      lineHeight: "24px",
      color: colors.fg,
      margin: "0 0 16px",
    },
    muted: {
      fontFamily: fonts.sans,
      fontSize: "13px",
      lineHeight: "20px",
      color: colors.fgMuted,
      margin: "0 0 12px",
    },
    hr: {
      borderColor: colors.border,
      borderTopWidth: "1px",
      borderTopStyle: "solid",
      margin: "0",
      width: "100%",
    },
    footer: {
      padding: "20px 32px 28px",
    },
    footerText: {
      fontFamily: fonts.sans,
      fontSize: "12px",
      lineHeight: "18px",
      color: colors.fgMuted,
      margin: "0 0 8px",
    },
    footerLink: {
      color: colors.fgMuted,
      textDecoration: "underline",
    },
    cta: {
      display: "inline-block",
      backgroundColor: colors.primary,
      color: onPrimary,
      fontFamily: fonts.heading,
      fontSize: "15px",
      lineHeight: "20px",
      fontWeight: 600,
      textDecoration: "none",
      textAlign: "center",
      padding: "12px 24px",
      borderRadius: radii.button,
      border: `1px solid ${colors.primary}`,
    },
    ctaSecondary: {
      display: "inline-block",
      backgroundColor: colors.surface,
      color: colors.primary,
      fontFamily: fonts.heading,
      fontSize: "15px",
      lineHeight: "20px",
      fontWeight: 600,
      textDecoration: "none",
      textAlign: "center",
      padding: "12px 24px",
      borderRadius: radii.button,
      border: `1px solid ${colors.border}`,
    },
  };
}

/* ──────────────────────────────────────────────────────────────────────────
   Component
   ────────────────────────────────────────────────────────────────────────── */

/**
 * The reusable email shell. Renders document scaffold, a branded header, the
 * `children` body slot, and an optional footer. All styling is inline and
 * token-derived; safe across major email clients.
 */
export function BaseEmail({
  preview,
  brand,
  theme,
  footer,
  children,
}: BaseEmailProps): React.ReactElement {
  const resolved = resolveSurfaceTheme(theme, theme?.scheme ?? "light");
  const s = buildEmailStyles(resolved);

  const logoAlt = brand.logoAlt ?? brand.name;
  const wordmark = brand.logoUrl ? (
    <Img
      src={brand.logoUrl}
      alt={logoAlt}
      width={brand.logoWidth ?? 132}
      style={{ display: "block", border: 0, outline: "none", textDecoration: "none" }}
    />
  ) : (
    <Text style={s.wordmark}>{brand.name}</Text>
  );

  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={s.body}>
        <Container style={s.container}>
          <Section style={s.card}>
            {/* Header / brand */}
            <Section style={s.header}>
              {brand.href ? (
                <Link href={brand.href} style={s.wordmark} aria-label={brand.name}>
                  {wordmark}
                </Link>
              ) : (
                wordmark
              )}
            </Section>

            {/* Body slot */}
            <Section style={s.bodySection}>{children}</Section>

            {/* Footer */}
            {footer ? (
              <>
                <Hr style={s.hr} />
                <Section style={s.footer}>
                  <Text style={s.footerText}>
                    {brand.name}
                    {footer.address ? ` · ${footer.address}` : ""}
                  </Text>
                  {(footer.unsubscribeUrl || footer.preferencesUrl) && (
                    <Text style={s.footerText}>
                      {footer.unsubscribeUrl && (
                        <Link href={footer.unsubscribeUrl} style={s.footerLink}>
                          Unsubscribe
                        </Link>
                      )}
                      {footer.unsubscribeUrl && footer.preferencesUrl ? "  ·  " : ""}
                      {footer.preferencesUrl && (
                        <Link href={footer.preferencesUrl} style={s.footerLink}>
                          Manage preferences
                        </Link>
                      )}
                    </Text>
                  )}
                  {footer.legal && <Text style={s.footerText}>{footer.legal}</Text>}
                </Section>
              </>
            ) : null}
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export default BaseEmail;
