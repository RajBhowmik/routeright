/**
 * TransactionalEmail.tsx — a concrete, ready-to-send transactional email built
 * on BaseEmail, for apps GODMode generates.
 *
 * SCOPE
 * Covers the common transactional shape: a greeting, a headline, one or more
 * body paragraphs, an optional primary call-to-action button, an optional
 * secondary action, an optional key/value detail list (e.g. order summary,
 * invoice lines), and a sign-off — wrapped in the branded BaseEmail shell with
 * header + footer. Suitable for: welcome, verify-email, password-reset,
 * receipt, invitation, and notification messages.
 *
 * STYLING
 * Inline-only and token-derived (via BaseEmail.buildEmailStyles). Email clients
 * can't read Tailwind/CSS variables, so we project the design tokens to hex (see
 * ../theme.ts) and accept the resolved set as a `theme` prop. Tokens stay law;
 * we emit their hex form because the medium requires it.
 *
 * ACCESSIBILITY
 * - Semantic heading order; the CTA is a real <Button>/<a> with descriptive text
 *   plus an aria-label, never "click here".
 * - The detail list renders as a bordered table with row separators so it reads
 *   without relying on color.
 * - A plain-text URL fallback is rendered under the CTA so the action survives
 *   clients that block buttons.
 *
 * DEPENDENCY INJECTION
 * No secrets. All URLs, copy, brand, theme, and footer are props.
 *
 * PEER DEPENDENCY: @react-email/components.
 */

import * as React from "react";
import {
  Button,
  Column,
  Row,
  Section,
  Text,
  Link,
} from "@react-email/components";
import {
  BaseEmail,
  buildEmailStyles,
  type EmailBrand,
  type EmailFooter,
} from "./BaseEmail";
import { resolveSurfaceTheme, type PartialSurfaceTheme } from "../theme";

/* ──────────────────────────────────────────────────────────────────────────
   Props
   ────────────────────────────────────────────────────────────────────────── */

/** A primary or secondary call-to-action. */
export interface EmailAction {
  /** Visible button label (also used to derive the aria-label). */
  label: string;
  /** Absolute https URL the button points to. */
  href: string;
}

/** One row in the optional detail/summary table. */
export interface EmailDetailRow {
  /** Left-hand label, e.g. "Order #". */
  label: string;
  /** Right-hand value, e.g. "10042". */
  value: string;
  /** Render the value with emphasis (bold). Useful for totals. */
  emphasis?: boolean;
}

export interface TransactionalEmailProps {
  /** Inbox preview/snippet text. */
  preview: string;
  /** Brand identity (forwarded to BaseEmail). */
  brand: EmailBrand;
  /** Email-safe hex theme; omitted fields fall back to defaults. */
  theme?: PartialSurfaceTheme;
  /** Optional greeting, e.g. "Hi Jordan,". */
  greeting?: string;
  /** Headline shown as the main heading. */
  headline: string;
  /**
   * Body copy. A string renders one paragraph; an array renders several.
   * React nodes are allowed for inline emphasis/links.
   */
  body: React.ReactNode | React.ReactNode[];
  /** Primary CTA button. Omit for notification-only mail. */
  primaryAction?: EmailAction;
  /** Secondary, lower-emphasis action shown beside/under the primary. */
  secondaryAction?: EmailAction;
  /**
   * When true (default) and a `primaryAction` exists, render the raw URL under
   * the button as a copy-paste fallback for clients that strip buttons.
   */
  showActionUrlFallback?: boolean;
  /** Optional key/value detail table (order summary, invoice lines, …). */
  details?: EmailDetailRow[];
  /** Optional caption shown above the detail table. */
  detailsTitle?: string;
  /** Optional sign-off, e.g. "Thanks, the Acme team". */
  signOff?: string;
  /** Footer content (legal, unsubscribe, preferences). */
  footer?: EmailFooter;
}

/* ──────────────────────────────────────────────────────────────────────────
   Component
   ────────────────────────────────────────────────────────────────────────── */

/**
 * Render a complete transactional email. Compose copy/actions/details via props;
 * all chrome and styling come from the branded, token-derived BaseEmail shell.
 */
export function TransactionalEmail({
  preview,
  brand,
  theme,
  greeting,
  headline,
  body,
  primaryAction,
  secondaryAction,
  showActionUrlFallback = true,
  details,
  detailsTitle,
  signOff,
  footer,
}: TransactionalEmailProps): React.ReactElement {
  const resolved = resolveSurfaceTheme(theme, theme?.scheme ?? "light");
  const s = buildEmailStyles(resolved);
  const paragraphs = Array.isArray(body) ? body : [body];

  return (
    <BaseEmail preview={preview} brand={brand} theme={theme} footer={footer}>
      {greeting ? <Text style={s.paragraph}>{greeting}</Text> : null}

      <Text style={s.heading}>{headline}</Text>

      {paragraphs.map((node, i) => (
        <Text key={i} style={s.paragraph}>
          {node}
        </Text>
      ))}

      {/* Detail / summary table */}
      {details && details.length > 0 ? (
        <Section
          style={{
            border: `1px solid ${resolved.colors.border}`,
            borderRadius: resolved.radii.card,
            margin: "8px 0 20px",
            overflow: "hidden",
          }}
        >
          {detailsTitle ? (
            <Text
              style={{
                ...s.muted,
                margin: 0,
                padding: "12px 16px",
                backgroundColor: resolved.colors.bg,
                borderBottom: `1px solid ${resolved.colors.border}`,
                fontWeight: 600,
              }}
            >
              {detailsTitle}
            </Text>
          ) : null}
          {details.map((row, i) => (
            <Row
              key={i}
              style={{
                borderBottom:
                  i < details.length - 1
                    ? `1px solid ${resolved.colors.border}`
                    : undefined,
              }}
            >
              <Column style={{ padding: "10px 16px", width: "55%" }}>
                <Text style={{ ...s.muted, margin: 0 }}>{row.label}</Text>
              </Column>
              <Column style={{ padding: "10px 16px", textAlign: "right" }}>
                <Text
                  style={{
                    ...s.paragraph,
                    margin: 0,
                    fontWeight: row.emphasis ? 700 : 400,
                  }}
                >
                  {row.value}
                </Text>
              </Column>
            </Row>
          ))}
        </Section>
      ) : null}

      {/* Call-to-action */}
      {primaryAction || secondaryAction ? (
        <Section style={{ margin: "8px 0 20px" }}>
          <Row>
            {primaryAction ? (
              <Column style={{ paddingRight: secondaryAction ? "8px" : 0 }}>
                <Button
                  href={primaryAction.href}
                  style={s.cta}
                  aria-label={primaryAction.label}
                >
                  {primaryAction.label}
                </Button>
              </Column>
            ) : null}
            {secondaryAction ? (
              <Column>
                <Button
                  href={secondaryAction.href}
                  style={s.ctaSecondary}
                  aria-label={secondaryAction.label}
                >
                  {secondaryAction.label}
                </Button>
              </Column>
            ) : null}
          </Row>

          {primaryAction && showActionUrlFallback ? (
            <Text style={{ ...s.muted, margin: "12px 0 0" }}>
              Or copy and paste this link into your browser:{" "}
              <Link href={primaryAction.href} style={s.footerLink}>
                {primaryAction.href}
              </Link>
            </Text>
          ) : null}
        </Section>
      ) : null}

      {signOff ? <Text style={s.paragraph}>{signOff}</Text> : null}
    </BaseEmail>
  );
}

export default TransactionalEmail;
