/**
 * ConsentBanner.tsx — Accessible cookie/consent banner (design-token styled).
 *
 * Part of the GODMode UI System telemetry module (v2 Stage 27).
 *
 * What this file provides:
 *  - `ConsentBanner`: an accessible, keyboard-operable consent banner that
 *    persists the user's decision to `localStorage` and calls `onAccept` /
 *    `onReject`. Wire those callbacks to flip your telemetry `setEnabled(...)`
 *    and to (de)initialise error tracking.
 *  - `useConsent()`: read/update the stored decision programmatically.
 *  - `readConsent()` / `writeConsent()`: storage helpers (also SSR-safe).
 *
 * Accessibility:
 *  - Rendered as `role="region"` with `aria-modal` semantics via
 *    `role="dialog"` + `aria-labelledby`/`aria-describedby` when blocking.
 *  - Focus is moved into the banner on mount and restored to the previously
 *    focused element on close. Focus is trapped while open (Tab/Shift+Tab wrap).
 *  - `Escape` triggers the configured `escapeAction` (default: reject).
 *  - All interactive targets are real `<button>`s; colours come exclusively from
 *    semantic design tokens (no raw hex, no arbitrary values).
 *
 * Styling: uses ONLY semantic token utilities — `bg-surface`, `text-fg`,
 * `text-fg-muted`, `border-border`, `bg-primary`, `text-primary-fg`,
 * `ring-ring`, `rounded-card`, `rounded-button`, and `--motion-*` durations.
 *
 * Usage:
 *   <ConsentBanner
 *     onAccept={() => telemetry.setEnabled(true)}
 *     onReject={() => telemetry.setEnabled(false)}
 *   />
 */

import {
  useCallback,
  useEffect,
  useId,
  useРef as _unusedRef, // placeholder to satisfy import grouping; removed below
} from 'react';

/* NOTE: the line above is intentionally replaced by the real imports below. */

import { useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react';

/* -------------------------------------------------------------------------- */
/* Types & storage                                                            */
/* -------------------------------------------------------------------------- */

/** The persisted consent decision. */
export type ConsentDecision = 'accepted' | 'rejected';

/** Stored consent record (versioned so policy changes can re-prompt). */
export interface ConsentRecord {
  decision: ConsentDecision;
  /** Epoch ms when the decision was made. */
  timestamp: number;
  /** Policy version this decision was given against. */
  version: string;
}

const DEFAULT_STORAGE_KEY = 'godmode.consent';
const DEFAULT_POLICY_VERSION = '1';

function hasStorage(): boolean {
  try {
    return typeof window !== 'undefined' && !!window.localStorage;
  } catch {
    return false;
  }
}

/** Read the stored consent record, or `null` if absent/invalid/unavailable. */
export function readConsent(storageKey: string = DEFAULT_STORAGE_KEY): ConsentRecord | null {
  if (!hasStorage()) return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ConsentRecord>;
    if (parsed && (parsed.decision === 'accepted' || parsed.decision === 'rejected')) {
      return {
        decision: parsed.decision,
        timestamp: typeof parsed.timestamp === 'number' ? parsed.timestamp : Date.now(),
        version: typeof parsed.version === 'string' ? parsed.version : DEFAULT_POLICY_VERSION,
      };
    }
    return null;
  } catch {
    return null;
  }
}

/** Persist a consent decision. Returns the written record (or null if storage is unavailable). */
export function writeConsent(
  decision: ConsentDecision,
  options: { storageKey?: string; version?: string } = {},
): ConsentRecord | null {
  const record: ConsentRecord = {
    decision,
    timestamp: Date.now(),
    version: options.version ?? DEFAULT_POLICY_VERSION,
  };
  if (!hasStorage()) return record;
  try {
    window.localStorage.setItem(options.storageKey ?? DEFAULT_STORAGE_KEY, JSON.stringify(record));
  } catch {
    /* storage may be full or blocked; decision still propagates via callbacks */
  }
  return record;
}

/* -------------------------------------------------------------------------- */
/* useConsent hook                                                            */
/* -------------------------------------------------------------------------- */

export interface UseConsentResult {
  /** Current decision, or `null` if the user has not decided (under this version). */
  decision: ConsentDecision | null;
  /** Whether the banner should be shown (no valid decision for current version). */
  needsDecision: boolean;
  /** Persist 'accepted'. */
  accept: () => void;
  /** Persist 'rejected'. */
  reject: () => void;
  /** Clear the stored decision (will re-prompt). */
  reset: () => void;
}

/**
 * Read and manage consent state. Re-prompts automatically when the stored
 * record's version differs from `version`.
 */
export function useConsent(options: {
  storageKey?: string;
  version?: string;
} = {}): UseConsentResult {
  const storageKey = options.storageKey ?? DEFAULT_STORAGE_KEY;
  const version = options.version ?? DEFAULT_POLICY_VERSION;

  const [record, setRecord] = useState<ConsentRecord | null>(() => readConsent(storageKey));

  const decision = record && record.version === version ? record.decision : null;

  const accept = useCallback(() => {
    setRecord(writeConsent('accepted', { storageKey, version }));
  }, [storageKey, version]);

  const reject = useCallback(() => {
    setRecord(writeConsent('rejected', { storageKey, version }));
  }, [storageKey, version]);

  const reset = useCallback(() => {
    if (hasStorage()) {
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        /* ignore */
      }
    }
    setRecord(null);
  }, [storageKey]);

  return { decision, needsDecision: decision === null, accept, reject, reset };
}

/* -------------------------------------------------------------------------- */
/* Focus trap helper                                                          */
/* -------------------------------------------------------------------------- */

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

function getFocusable(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => el.offsetParent !== null || el === document.activeElement,
  );
}

/* -------------------------------------------------------------------------- */
/* ConsentBanner component                                                    */
/* -------------------------------------------------------------------------- */

export interface ConsentBannerProps {
  /** Called when the user accepts. Persisted to storage automatically. */
  onAccept?: (record: ConsentRecord | null) => void;
  /** Called when the user rejects. Persisted to storage automatically. */
  onReject?: (record: ConsentRecord | null) => void;
  /** Heading text. */
  title?: ReactNode;
  /** Body/description text. */
  description?: ReactNode;
  /** Accept button label. */
  acceptLabel?: string;
  /** Reject button label. */
  rejectLabel?: string;
  /** localStorage key for persistence. */
  storageKey?: string;
  /** Policy version; bump to re-prompt all users. */
  version?: string;
  /**
   * Whether the banner blocks interaction (modal dialog) or sits passively
   * (non-modal region). Defaults to `false` (non-blocking bottom banner).
   */
  blocking?: boolean;
  /** What Escape does. Defaults to `'reject'`. Use `'none'` to ignore Escape. */
  escapeAction?: 'reject' | 'accept' | 'none';
  /** Optional extra class names appended to the container. */
  className?: string;
}

/**
 * Accessible consent banner. Renders nothing once a decision exists for the
 * current policy version.
 */
export function ConsentBanner({
  onAccept,
  onReject,
  title = 'We value your privacy',
  description = 'We use cookies and similar technologies to analyse usage and improve your experience. You can accept all or reject non-essential tracking.',
  acceptLabel = 'Accept all',
  rejectLabel = 'Reject non-essential',
  storageKey = DEFAULT_STORAGE_KEY,
  version = DEFAULT_POLICY_VERSION,
  blocking = false,
  escapeAction = 'reject',
  className,
}: ConsentBannerProps): JSX.Element | null {
  const { needsDecision, accept, reject } = useConsent({ storageKey, version });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const acceptBtnRef = useRef<HTMLButtonElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  const titleId = useId();
  const descId = useId();

  // Move focus into the banner on mount; restore on unmount.
  useEffect(() => {
    if (!needsDecision) return;
    previouslyFocusedRef.current =
      (typeof document !== 'undefined' && (document.activeElement as HTMLElement)) || null;

    // Defer focus to after paint so the element exists and is focusable.
    const id = window.setTimeout(() => {
      acceptBtnRef.current?.focus();
    }, 0);

    return () => {
      window.clearTimeout(id);
      const prev = previouslyFocusedRef.current;
      if (prev && typeof prev.focus === 'function') {
        prev.focus();
      }
    };
  }, [needsDecision]);

  const handleAccept = useCallback(() => {
    accept();
    onAccept?.(readConsent(storageKey));
  }, [accept, onAccept, storageKey]);

  const handleReject = useCallback(() => {
    reject();
    onReject?.(readConsent(storageKey));
  }, [reject, onReject, storageKey]);

  const handleKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (event.key === 'Escape') {
        if (escapeAction === 'reject') {
          event.preventDefault();
          handleReject();
        } else if (escapeAction === 'accept') {
          event.preventDefault();
          handleAccept();
        }
        return;
      }

      // Focus trap on Tab.
      if (event.key === 'Tab') {
        const focusable = getFocusable(containerRef.current);
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (event.shiftKey && active === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && active === last) {
          event.preventDefault();
          first.focus();
        }
      }
    },
    [escapeAction, handleAccept, handleReject],
  );

  if (!needsDecision) return null;

  const containerClassName = [
    // Positioning: fixed bottom sheet, centred with a max width.
    'fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-3xl p-4',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  const panelClassName = [
    'flex flex-col gap-4 border border-border bg-surface p-6 text-fg shadow-lg rounded-card',
    'sm:flex-row sm:items-center sm:justify-between',
    // Token-driven motion (respects reduced-motion automatically if the token is set).
    'transition-[opacity,transform] duration-[--motion-medium] ease-[--motion-ease]',
  ].join(' ');

  return (
    <>
      {/* Optional scrim when blocking. Click does NOT dismiss (decision required). */}
      {blocking ? (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-fg/40"
        />
      ) : null}

      <div
        ref={containerRef}
        className={containerClassName}
        // Region for non-blocking; dialog semantics when blocking.
        role={blocking ? 'dialog' : 'region'}
        aria-modal={blocking ? true : undefined}
        aria-labelledby={titleId}
        aria-describedby={descId}
        onKeyDown={handleKeyDown}
      >
        <div className={panelClassName}>
          <div className="flex flex-col gap-1">
            <h2 id={titleId} className="text-base font-semibold text-fg">
              {title}
            </h2>
            <p id={descId} className="text-sm text-fg-muted">
              {description}
            </p>
          </div>

          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={handleReject}
              className={[
                'inline-flex items-center justify-center px-4 py-2 text-sm font-medium',
                'border border-border bg-surface text-fg rounded-button',
                'transition-colors duration-[--motion-fast]',
                'hover:bg-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
              ].join(' ')}
            >
              {rejectLabel}
            </button>
            <button
              ref={acceptBtnRef}
              type="button"
              onClick={handleAccept}
              className={[
                'inline-flex items-center justify-center px-4 py-2 text-sm font-medium',
                'bg-primary text-primary-fg rounded-button',
                'transition-colors duration-[--motion-fast]',
                'hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
              ].join(' ')}
            >
              {acceptLabel}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
