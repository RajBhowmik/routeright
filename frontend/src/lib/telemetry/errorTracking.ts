/**
 * errorTracking.ts — Lazy, guarded error tracking (Sentry-backed, no-op safe).
 *
 * Part of the GODMode UI System telemetry module (v2 Stage 27).
 *
 * What this file provides:
 *  - `initErrorTracking({ dsn, environment, ... })`: initialises error tracking.
 *    The Sentry SDK is loaded LAZILY (dynamic import) and only when a `dsn` is
 *    supplied. With no `dsn` the whole module is a safe NO-OP — ideal for local
 *    dev, tests, and previews where you do not want to ship errors anywhere.
 *  - `captureError(error, context?)`: report an error/exception. Buffers calls
 *    made before init completes and replays them once the SDK is ready.
 *  - `captureMessage`, `setUser`, `addBreadcrumb`, `closeErrorTracking`.
 *
 * Design notes:
 *  - The DSN and environment are INJECTED as params — no secrets in this file.
 *  - `@sentry/browser` is referenced via a dynamic `import()` so it is not a
 *    hard dependency: apps that never call `initErrorTracking` with a DSN pay
 *    nothing, and bundlers code-split the SDK out of the main chunk.
 *  - Nothing here ever throws into the caller; a failed SDK load degrades to
 *    no-op and is reported once via the optional `onError` callback.
 *
 * Usage:
 *   await initErrorTracking({ dsn: env.SENTRY_DSN, environment: env.MODE });
 *   captureError(new Error('boom'), { tags: { surface: 'checkout' } });
 */

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

/** Severity levels mirroring common tracker conventions. */
export type ErrorSeverity = 'fatal' | 'error' | 'warning' | 'info' | 'debug';

/** Extra context attached to a captured error. All optional. */
export interface CaptureContext {
  /** Indexed key/value tags for filtering (values stringified by the SDK). */
  tags?: Record<string, string | number | boolean>;
  /** Arbitrary structured context (non-indexed). */
  extra?: Record<string, unknown>;
  /** Severity for this capture. Defaults to 'error'. */
  level?: ErrorSeverity;
  /** Logical grouping/category, e.g. 'network', 'render'. */
  fingerprint?: string[];
}

/** A lightweight breadcrumb for reconstructing what led to an error. */
export interface Breadcrumb {
  category?: string;
  message: string;
  level?: ErrorSeverity;
  data?: Record<string, unknown>;
}

/** Minimal user descriptor for attribution (avoid PII beyond what you need). */
export interface ErrorUser {
  id?: string;
  /** Any extra non-PII identifiers. */
  [key: string]: unknown;
}

/** Options for {@link initErrorTracking}. */
export interface InitErrorTrackingOptions {
  /**
   * The Sentry DSN. INJECTED by the host app. When empty/undefined, error
   * tracking is a complete no-op (nothing is loaded, nothing is sent).
   */
  dsn?: string;
  /** Deployment environment, e.g. 'production', 'staging'. */
  environment?: string;
  /** Application release/version for grouping. */
  release?: string;
  /** Performance-tracing sample rate 0..1. Defaults to 0 (off). */
  tracesSampleRate?: number;
  /**
   * Allow callers to scrub/transform or drop events before send. Return `null`
   * to drop. Mirrors Sentry's `beforeSend`, but typed loosely to avoid a hard
   * SDK type dependency.
   */
  beforeSend?: (event: unknown, hint: unknown) => unknown | null;
  /**
   * Optional custom loader for the Sentry SDK. Lets tests inject a fake and
   * lets apps pin their own SDK instance. Defaults to `import('@sentry/browser')`.
   */
  loadSdk?: () => Promise<SentryLike>;
  /** Notified once if initialisation fails. Never throws into the caller. */
  onError?: (error: unknown) => void;
}

/**
 * The subset of the Sentry browser SDK surface we rely on. Kept minimal and
 * structural so we do not hard-depend on `@sentry/browser` types.
 */
export interface SentryLike {
  init(options: Record<string, unknown>): void;
  captureException(error: unknown, context?: Record<string, unknown>): string;
  captureMessage(message: string, context?: Record<string, unknown>): string;
  setUser(user: Record<string, unknown> | null): void;
  addBreadcrumb(breadcrumb: Record<string, unknown>): void;
  close?(timeout?: number): Promise<boolean>;
}

/* -------------------------------------------------------------------------- */
/* Module state                                                               */
/* -------------------------------------------------------------------------- */

interface BufferedCapture {
  kind: 'exception' | 'message';
  payload: unknown;
  context?: CaptureContext;
}

let sdk: SentryLike | null = null;
let initialised = false;
let initPromise: Promise<void> | null = null;
let reportError: (error: unknown) => void = () => undefined;

/** Pending user/breadcrumbs/captures recorded before the SDK finished loading. */
const preInitBuffer: BufferedCapture[] = [];
let pendingUser: ErrorUser | null = null;
const pendingBreadcrumbs: Breadcrumb[] = [];

/** Cap the buffer so a missing init never grows memory unbounded. */
const MAX_BUFFER = 50;

function toSentryContext(context?: CaptureContext): Record<string, unknown> | undefined {
  if (!context) return undefined;
  const out: Record<string, unknown> = {};
  if (context.tags) out.tags = context.tags;
  if (context.extra) out.extra = context.extra;
  if (context.level) out.level = context.level;
  if (context.fingerprint) out.fingerprint = context.fingerprint;
  return out;
}

function flushBuffer(): void {
  if (!sdk) return;

  if (pendingUser) {
    try {
      sdk.setUser(pendingUser as Record<string, unknown>);
    } catch (err) {
      reportError(err);
    }
    pendingUser = null;
  }

  while (pendingBreadcrumbs.length > 0) {
    const crumb = pendingBreadcrumbs.shift() as Breadcrumb;
    try {
      sdk.addBreadcrumb({ ...crumb });
    } catch (err) {
      reportError(err);
    }
  }

  while (preInitBuffer.length > 0) {
    const item = preInitBuffer.shift() as BufferedCapture;
    try {
      if (item.kind === 'exception') {
        sdk.captureException(item.payload, toSentryContext(item.context));
      } else {
        sdk.captureMessage(String(item.payload), toSentryContext(item.context));
      }
    } catch (err) {
      reportError(err);
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Public API                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Initialise error tracking. Safe to call multiple times (subsequent calls are
 * ignored once initialised). Returns a promise that resolves when the SDK is
 * ready (or immediately, in no-op mode).
 *
 * No-op behaviour: if `dsn` is falsy, the SDK is never loaded and all capture
 * APIs become silent no-ops. This is the correct default for dev/test/preview.
 */
export async function initErrorTracking(
  options: InitErrorTrackingOptions = {},
): Promise<void> {
  // Idempotent: don't re-init.
  if (initialised || initPromise) {
    return initPromise ?? Promise.resolve();
  }

  reportError = options.onError ?? (() => undefined);

  // No DSN -> complete no-op. Mark initialised so buffered calls are discarded.
  if (!options.dsn) {
    initialised = true;
    // Drop anything buffered pre-init; there is nowhere to send it.
    preInitBuffer.length = 0;
    pendingBreadcrumbs.length = 0;
    pendingUser = null;
    return;
  }

  const loadSdk =
    options.loadSdk ??
    (() => import('@sentry/browser') as unknown as Promise<SentryLike>);

  initPromise = (async () => {
    try {
      const loaded = await loadSdk();
      // Some bundlers wrap the module in a `default` namespace.
      const resolved =
        (loaded as unknown as { default?: SentryLike }).default ?? loaded;

      resolved.init({
        dsn: options.dsn,
        environment: options.environment,
        release: options.release,
        tracesSampleRate: options.tracesSampleRate ?? 0,
        beforeSend: options.beforeSend,
      });

      sdk = resolved;
      initialised = true;
      flushBuffer();
    } catch (err) {
      // Loading/initialising failed: degrade to no-op, report once.
      initialised = true;
      sdk = null;
      preInitBuffer.length = 0;
      pendingBreadcrumbs.length = 0;
      pendingUser = null;
      reportError(err);
    }
  })();

  return initPromise;
}

/**
 * Report an error/exception. If called before init completes, the call is
 * buffered (up to a cap) and replayed once the SDK is ready. In no-op mode the
 * call is silently ignored. Never throws.
 */
export function captureError(error: unknown, context?: CaptureContext): void {
  if (sdk) {
    try {
      sdk.captureException(error, toSentryContext(context));
    } catch (err) {
      reportError(err);
    }
    return;
  }
  if (!initialised && preInitBuffer.length < MAX_BUFFER) {
    preInitBuffer.push({ kind: 'exception', payload: error, context });
  }
}

/**
 * Report a string message (non-exception). Buffered/no-op semantics match
 * {@link captureError}. Never throws.
 */
export function captureMessage(message: string, context?: CaptureContext): void {
  if (sdk) {
    try {
      sdk.captureMessage(message, toSentryContext(context));
    } catch (err) {
      reportError(err);
    }
    return;
  }
  if (!initialised && preInitBuffer.length < MAX_BUFFER) {
    preInitBuffer.push({ kind: 'message', payload: message, context });
  }
}

/**
 * Associate subsequent events with a user (or clear with `null`). Buffered
 * until init in the same way as captures. Never throws.
 */
export function setUser(user: ErrorUser | null): void {
  if (sdk) {
    try {
      sdk.setUser(user as Record<string, unknown> | null);
    } catch (err) {
      reportError(err);
    }
    return;
  }
  if (!initialised) {
    pendingUser = user;
  }
}

/**
 * Record a breadcrumb for context leading up to future errors. Buffered until
 * init. Never throws.
 */
export function addBreadcrumb(breadcrumb: Breadcrumb): void {
  if (sdk) {
    try {
      sdk.addBreadcrumb({ ...breadcrumb });
    } catch (err) {
      reportError(err);
    }
    return;
  }
  if (!initialised && pendingBreadcrumbs.length < MAX_BUFFER) {
    pendingBreadcrumbs.push(breadcrumb);
  }
}

/**
 * Flush and shut down the tracker (e.g. before process exit / SSR teardown).
 * Resolves `true` if flushed cleanly (or in no-op mode), `false` on timeout.
 */
export async function closeErrorTracking(timeoutMs = 2000): Promise<boolean> {
  const active = sdk;
  // Reset module state regardless so re-init is possible.
  sdk = null;
  initialised = false;
  initPromise = null;
  preInitBuffer.length = 0;
  pendingBreadcrumbs.length = 0;
  pendingUser = null;

  if (active && typeof active.close === 'function') {
    try {
      return await active.close(timeoutMs);
    } catch (err) {
      reportError(err);
      return false;
    }
  }
  return true;
}

/** Whether error tracking is actively sending (i.e. a DSN-backed SDK loaded). */
export function isErrorTrackingActive(): boolean {
  return sdk !== null;
}
