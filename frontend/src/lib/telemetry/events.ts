/**
 * events.ts — Typed analytics event taxonomy + provider-agnostic tracker.
 *
 * Part of the GODMode UI System telemetry module (v2 Stage 27).
 *
 * What this file provides:
 *  - A strongly-typed event taxonomy: a discriminated union mapping each event
 *    `name` to its required `payload` shape. Adding/changing an event is a
 *    compile-time contract — call sites that drift will fail type-checking.
 *  - `createTelemetry(sink, options?)`: a provider-agnostic factory that returns
 *    a `track(name, payload)` function plus lifecycle helpers. The SINK (the
 *    actual vendor: Segment, Amplitude, PostHog, a fetch-to-collector, console,
 *    etc.) is INJECTED — nothing here is hardcoded to a vendor and there are no
 *    secrets in this file.
 *
 * Design notes:
 *  - `track` never throws into the caller: sink failures are swallowed and routed
 *    to an optional `onError` so analytics can never break product flows.
 *  - Common context (anonymousId, userId, app version, etc.) can be set once via
 *    `identify`/`setContext` and is merged into every event automatically.
 *  - Everything is synchronous-friendly but supports async sinks (returns void;
 *    the sink may fire-and-forget or batch internally).
 *
 * Usage:
 *   const telemetry = createTelemetry(myHttpSink, { appVersion: '1.4.0' });
 *   telemetry.identify('user_123', { plan: 'pro' });
 *   telemetry.track('button.clicked', { buttonId: 'save', surface: 'editor' });
 */

/* -------------------------------------------------------------------------- */
/* Event taxonomy                                                             */
/* -------------------------------------------------------------------------- */

/**
 * Identifiers that are reused across many event payloads. Centralised so the
 * taxonomy stays consistent.
 */
export type SurfaceId = string;
export type ElementId = string;

/**
 * The canonical map of event name -> payload type.
 *
 * To add an event: add a key here. Every `track` call is validated against this
 * map, so there is exactly one source of truth for the analytics schema.
 *
 * Payloads should be flat, JSON-serialisable, and free of PII unless your
 * privacy review explicitly allows it.
 */
export interface EventPayloadMap {
  /** A page / route became visible to the user. */
  'page.viewed': {
    /** Logical screen name (not necessarily the URL), e.g. 'dashboard'. */
    screen: string;
    /** Optional route path, e.g. '/orders/123'. */
    path?: string;
    /** Where the navigation came from, if known. */
    referrer?: string;
  };

  /** A user clicked an interactive element. */
  'button.clicked': {
    /** Stable identifier for the control, e.g. 'save', 'nav.settings'. */
    buttonId: ElementId;
    /** Surface the control lives on, e.g. 'editor', 'top-nav'. */
    surface: SurfaceId;
    /** Optional human-readable label at click time. */
    label?: string;
  };

  /** A form was submitted (success or failure indicated by `ok`). */
  'form.submitted': {
    formId: string;
    surface: SurfaceId;
    ok: boolean;
    /** Number of validation errors at submit time, if applicable. */
    errorCount?: number;
    /** Milliseconds from first interaction to submit. */
    durationMs?: number;
  };

  /** A search/query was executed. */
  'search.performed': {
    surface: SurfaceId;
    /** Length of the query string — avoid logging raw user text by default. */
    queryLength: number;
    resultCount: number;
  };

  /** A feature flag was evaluated for the current user (useful for exposure logging). */
  'flag.evaluated': {
    flagKey: string;
    /** Stringified resolved value, e.g. 'true', 'control', 'variant-b'. */
    value: string;
    /** Whether the value came from the default (no adapter answer). */
    isDefault: boolean;
  };

  /** A user accepted/rejected consent. Mirrors ConsentBanner output. */
  'consent.updated': {
    decision: 'accepted' | 'rejected';
    /** Categories the user opted into, if your banner supports granularity. */
    categories?: string[];
  };

  /** A non-fatal, product-level error surfaced to the user. */
  'error.shown': {
    surface: SurfaceId;
    /** Stable, non-PII error code, e.g. 'NETWORK_TIMEOUT'. */
    code: string;
  };

  /** A feature was used (generic, when a dedicated event is overkill). */
  'feature.used': {
    feature: string;
    surface?: SurfaceId;
  };
}

/** Union of all valid event names. */
export type EventName = keyof EventPayloadMap;

/** The payload type for a specific event name. */
export type PayloadFor<N extends EventName> = EventPayloadMap[N];

/**
 * A fully-formed, normalised event as handed to the sink. The payload is merged
 * with shared context and stamped with a timestamp.
 */
export interface TelemetryEvent<N extends EventName = EventName> {
  name: N;
  payload: PayloadFor<N>;
  /** Shared context (ids, app version, etc.) merged at track time. */
  context: TelemetryContext;
  /** Epoch milliseconds when the event was created. */
  timestamp: number;
}

/* -------------------------------------------------------------------------- */
/* Context                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Ambient context attached to every event. All fields optional so the tracker
 * works before identity is known.
 */
export interface TelemetryContext {
  /** Stable id for a logged-in user. */
  userId?: string;
  /** Stable id for an anonymous session/device. */
  anonymousId?: string;
  /** Application version (semver/build), injected by the host app. */
  appVersion?: string;
  /** Deployment environment, e.g. 'production', 'staging'. */
  environment?: string;
  /** Locale, e.g. 'en-US'. */
  locale?: string;
  /** Any additional non-PII traits/properties. */
  [key: string]: unknown;
}

/* -------------------------------------------------------------------------- */
/* Sink (injected vendor adapter)                                             */
/* -------------------------------------------------------------------------- */

/**
 * The injectable destination for events. Implement this against any vendor.
 * Return value is ignored; async sinks may return a Promise which will be
 * awaited internally only to catch rejections.
 */
export interface TelemetrySink {
  /** Emit a single normalised event. */
  emit(event: TelemetryEvent): void | Promise<void>;
  /** Optional: associate the current session with a user. */
  identify?(userId: string, traits?: Record<string, unknown>): void | Promise<void>;
  /** Optional: flush any buffered events (e.g. on page unload). */
  flush?(): void | Promise<void>;
}

/** Options for {@link createTelemetry}. */
export interface TelemetryOptions {
  /** Initial ambient context. */
  context?: TelemetryContext;
  /**
   * Master on/off switch. When `false`, `track` becomes a no-op (still type-safe).
   * Useful for honouring consent — flip this from your ConsentBanner handler.
   * Defaults to `true`.
   */
  enabled?: boolean;
  /**
   * Called when the sink throws/rejects. Defaults to a guarded `console.warn`
   * in non-production. Analytics failures never propagate to callers.
   */
  onError?: (error: unknown, event: TelemetryEvent) => void;
  /** Override the clock (testing). Defaults to `Date.now`. */
  now?: () => number;
}

/** The public telemetry API returned by {@link createTelemetry}. */
export interface Telemetry {
  /**
   * Record an event. Fully type-checked: `payload` must match the shape
   * declared for `name` in {@link EventPayloadMap}. Never throws.
   */
  track<N extends EventName>(name: N, payload: PayloadFor<N>): void;
  /** Associate subsequent events with a user and merge traits into context. */
  identify(userId: string, traits?: Record<string, unknown>): void;
  /** Shallow-merge fields into the ambient context. */
  setContext(patch: Partial<TelemetryContext>): void;
  /** Read a snapshot of the current ambient context. */
  getContext(): Readonly<TelemetryContext>;
  /** Enable/disable emission at runtime (e.g. on consent change). */
  setEnabled(enabled: boolean): void;
  /** Whether emission is currently enabled. */
  isEnabled(): boolean;
  /** Flush the underlying sink, if it supports flushing. */
  flush(): Promise<void>;
}

/* -------------------------------------------------------------------------- */
/* Factory                                                                    */
/* -------------------------------------------------------------------------- */

function defaultOnError(error: unknown, event: TelemetryEvent): void {
  // Guarded: stay quiet in production builds; warn during development.
  const env =
    (typeof process !== 'undefined' &&
      (process as { env?: Record<string, string | undefined> }).env?.NODE_ENV) ||
    undefined;
  if (env !== 'production' && typeof console !== 'undefined') {
    // eslint-disable-next-line no-console
    console.warn(`[telemetry] sink failed for "${event.name}":`, error);
  }
}

/**
 * Create a provider-agnostic telemetry instance bound to an injected `sink`.
 *
 * @param sink    Vendor adapter implementing {@link TelemetrySink}.
 * @param options Initial context, enable flag, error handler, clock.
 */
export function createTelemetry(
  sink: TelemetrySink,
  options: TelemetryOptions = {},
): Telemetry {
  const now = options.now ?? (() => Date.now());
  const onError = options.onError ?? defaultOnError;

  let enabled = options.enabled ?? true;
  let context: TelemetryContext = { ...(options.context ?? {}) };

  const handleResult = (result: void | Promise<void>, event: TelemetryEvent): void => {
    if (result && typeof (result as Promise<void>).then === 'function') {
      (result as Promise<void>).catch((err) => onError(err, event));
    }
  };

  return {
    track(name, payload) {
      if (!enabled) return;
      const event: TelemetryEvent = {
        name,
        payload,
        context: { ...context },
        timestamp: now(),
      };
      try {
        handleResult(sink.emit(event), event);
      } catch (err) {
        onError(err, event);
      }
    },

    identify(userId, traits) {
      context = { ...context, userId, ...(traits ?? {}) };
      if (typeof sink.identify === 'function') {
        try {
          const result = sink.identify(userId, traits);
          if (result && typeof (result as Promise<void>).then === 'function') {
            (result as Promise<void>).catch((err) =>
              onError(err, {
                name: 'feature.used',
                payload: { feature: 'identify' },
                context: { ...context },
                timestamp: now(),
              }),
            );
          }
        } catch (err) {
          onError(err, {
            name: 'feature.used',
            payload: { feature: 'identify' },
            context: { ...context },
            timestamp: now(),
          });
        }
      }
    },

    setContext(patch) {
      context = { ...context, ...patch };
    },

    getContext() {
      return { ...context };
    },

    setEnabled(next) {
      enabled = next;
    },

    isEnabled() {
      return enabled;
    },

    async flush() {
      if (typeof sink.flush === 'function') {
        try {
          await sink.flush();
        } catch (err) {
          onError(err, {
            name: 'feature.used',
            payload: { feature: 'flush' },
            context: { ...context },
            timestamp: now(),
          });
        }
      }
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Built-in sinks (optional, vendor-neutral helpers)                          */
/* -------------------------------------------------------------------------- */

/**
 * A development sink that logs to the console. Never use in production paths;
 * provided for local debugging and tests.
 */
export function createConsoleSink(): TelemetrySink {
  return {
    emit(event) {
      if (typeof console !== 'undefined') {
        // eslint-disable-next-line no-console
        console.debug('[telemetry]', event.name, event.payload, event.context);
      }
    },
  };
}

/**
 * A sink that POSTs events as JSON to a collector endpoint using `fetch`.
 * The URL and any auth header are INJECTED — no secrets live in this module.
 *
 * @param endpoint Absolute URL of your events collector.
 * @param init     Optional fetch init (e.g. headers with an injected token).
 * @param fetchImpl Optional fetch implementation (for SSR/testing).
 */
export function createHttpSink(
  endpoint: string,
  init?: { headers?: Record<string, string>; keepalive?: boolean },
  fetchImpl: typeof fetch | undefined = typeof fetch !== 'undefined' ? fetch : undefined,
): TelemetrySink {
  if (!fetchImpl) {
    throw new Error('createHttpSink: no fetch implementation available; pass one explicitly.');
  }
  return {
    emit(event) {
      return fetchImpl(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
        body: JSON.stringify(event),
        keepalive: init?.keepalive ?? true,
      }).then(() => undefined);
    },
  };
}
