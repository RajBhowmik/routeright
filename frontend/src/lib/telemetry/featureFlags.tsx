/**
 * featureFlags.tsx — Adapter-agnostic feature flags & experimentation.
 *
 * Part of the GODMode UI System telemetry module (v2 Stage 27).
 *
 * What this file provides:
 *  - `FlagsProvider`: a React context provider that holds a snapshot of flag
 *    values and an injected `adapter`. The ADAPTER is provider-agnostic — wire
 *    it to LaunchDarkly, PostHog, GrowthBook, a config endpoint, or a local map.
 *    Nothing here is hardcoded to a vendor and there are no secrets in this file.
 *  - `useFlag(key, defaultValue)`: typed hook that returns the current flag
 *    value (boolean / string / number / JSON), falling back to `defaultValue`
 *    when the adapter has no opinion or is still loading.
 *  - `useFlags()`: access the whole context (ready state, all flags, helpers).
 *  - `createLocalFlagsAdapter(initial)`: an in-memory adapter for tests/dev.
 *
 * Adapter contract (implement against your vendor):
 *   - `getAll()` returns the initial known flags synchronously (may be empty).
 *   - `subscribe(cb)` streams updates and returns an unsubscribe fn.
 *   - `evaluate(key, default)` optionally resolves a single flag (used as a
 *     fallback when a key is not in the snapshot).
 *   - `onExposure(key, value)` optional exposure/impression hook for experiments.
 *
 * Example (LaunchDarkly-style):
 *   const adapter: FlagsAdapter = {
 *     getAll: () => ldClient.allFlags(),
 *     subscribe: (cb) => { ldClient.on('change', cb); return () => ldClient.off('change', cb); },
 *     evaluate: (k, d) => ldClient.variation(k, d),
 *   };
 *   <FlagsProvider adapter={adapter}><App /></FlagsProvider>
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

/** JSON-serialisable values a flag may resolve to. */
export type FlagValue =
  | boolean
  | string
  | number
  | null
  | FlagValue[]
  | { [key: string]: FlagValue };

/** A map of flag key -> resolved value. */
export type FlagSet = Readonly<Record<string, FlagValue>>;

/**
 * The injectable adapter that backs the provider onto a real flag source.
 * All methods except `getAll` and `subscribe` are optional.
 */
export interface FlagsAdapter {
  /** Synchronous snapshot of currently-known flags (may be `{}`). */
  getAll(): FlagSet;
  /**
   * Subscribe to flag changes. The callback receives the full, updated set.
   * Must return an unsubscribe function.
   */
  subscribe(onChange: (flags: FlagSet) => void): () => void;
  /**
   * Optionally resolve a single flag when it is absent from the snapshot.
   * If omitted, the provider falls back to the caller's default.
   */
  evaluate?<T extends FlagValue>(key: string, defaultValue: T): T;
  /**
   * Optional readiness signal. Resolves once the adapter has hydrated initial
   * flags. If omitted, the provider is considered ready immediately.
   */
  waitUntilReady?(): Promise<void>;
  /**
   * Optional exposure/impression hook, fired the first time a key is read with
   * a given value. Useful for experiment analysis.
   */
  onExposure?(key: string, value: FlagValue): void;
}

/** Shape of the React context value. */
export interface FlagsContextValue {
  /** True once initial flags have hydrated (or immediately if no readiness API). */
  ready: boolean;
  /** Current snapshot of all known flags. */
  flags: FlagSet;
  /** Resolve a single flag with a typed default. */
  getFlag<T extends FlagValue>(key: string, defaultValue: T): T;
}

/* -------------------------------------------------------------------------- */
/* Context                                                                    */
/* -------------------------------------------------------------------------- */

const FlagsContext = createContext<FlagsContextValue | null>(null);
FlagsContext.displayName = 'FlagsContext';

export interface FlagsProviderProps {
  /** The injected, vendor-specific adapter. */
  adapter: FlagsAdapter;
  /**
   * Optional overrides applied on top of the adapter's values. Handy for
   * Storybook, tests, or query-string forcing (e.g. `?ff_newNav=true`).
   */
  overrides?: FlagSet;
  children: ReactNode;
}

/**
 * Provides flag state to the tree. Re-renders consumers when the adapter emits
 * changes. Safe for SSR: reads `getAll()` synchronously for the first paint and
 * subscribes only after mount.
 */
export function FlagsProvider({
  adapter,
  overrides,
  children,
}: FlagsProviderProps): JSX.Element {
  // Lazy initialiser so `getAll()` runs once for the initial snapshot.
  const [flags, setFlags] = useState<FlagSet>(() => adapter.getAll());
  const [ready, setReady] = useState<boolean>(
    () => typeof adapter.waitUntilReady !== 'function',
  );

  // Track keys we've already logged exposure for, to fire `onExposure` once.
  const exposedRef = useRef<Set<string>>(new Set());

  // Subscribe to live updates.
  useEffect(() => {
    let active = true;
    const unsubscribe = adapter.subscribe((next) => {
      if (active) setFlags(next);
    });

    // Resolve readiness if the adapter exposes it.
    if (typeof adapter.waitUntilReady === 'function') {
      adapter
        .waitUntilReady()
        .then(() => {
          if (active) {
            setReady(true);
            // Re-pull the latest snapshot post-hydration.
            setFlags(adapter.getAll());
          }
        })
        .catch(() => {
          // On failure, mark ready so the UI can proceed on defaults.
          if (active) setReady(true);
        });
    }

    return () => {
      active = false;
      unsubscribe();
    };
  }, [adapter]);

  // Merge adapter flags with static overrides (overrides win).
  const mergedFlags = useMemo<FlagSet>(
    () => (overrides ? { ...flags, ...overrides } : flags),
    [flags, overrides],
  );

  const getFlag = useCallback(
    <T extends FlagValue>(key: string, defaultValue: T): T => {
      let value: T;
      if (Object.prototype.hasOwnProperty.call(mergedFlags, key)) {
        value = mergedFlags[key] as T;
      } else if (typeof adapter.evaluate === 'function') {
        value = adapter.evaluate<T>(key, defaultValue);
      } else {
        value = defaultValue;
      }

      // Fire exposure once per key (best-effort, never throws into render).
      if (typeof adapter.onExposure === 'function' && !exposedRef.current.has(key)) {
        exposedRef.current.add(key);
        try {
          adapter.onExposure(key, value);
        } catch {
          /* exposure logging must never break rendering */
        }
      }

      return value;
    },
    [mergedFlags, adapter],
  );

  const contextValue = useMemo<FlagsContextValue>(
    () => ({ ready, flags: mergedFlags, getFlag }),
    [ready, mergedFlags, getFlag],
  );

  return <FlagsContext.Provider value={contextValue}>{children}</FlagsContext.Provider>;
}

/* -------------------------------------------------------------------------- */
/* Hooks                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Access the full flags context. Throws if used outside a {@link FlagsProvider}
 * so misconfiguration is caught early in development.
 */
export function useFlags(): FlagsContextValue {
  const ctx = useContext(FlagsContext);
  if (ctx === null) {
    throw new Error('useFlags must be used within a <FlagsProvider>.');
  }
  return ctx;
}

/**
 * Resolve a single feature flag.
 *
 * @param key          The flag key.
 * @param defaultValue Returned when the adapter has no value (also drives the
 *                     return type — pass `false` for a boolean flag, `'a'` for a
 *                     string variant, etc.).
 * @returns The resolved flag value, typed to match `defaultValue`.
 *
 * @example
 *   const newNav = useFlag('new-navigation', false);
 *   const variant = useFlag<'control' | 'b'>('checkout-exp', 'control');
 */
export function useFlag<T extends FlagValue>(key: string, defaultValue: T): T {
  const { getFlag } = useFlags();
  return getFlag<T>(key, defaultValue);
}

/**
 * Convenience hook for the common boolean-gate case.
 * @returns `true` only when the flag resolves truthy.
 */
export function useFlagEnabled(key: string): boolean {
  return useFlag<boolean>(key, false) === true;
}

/* -------------------------------------------------------------------------- */
/* Built-in local adapter (dev/test, vendor-neutral)                          */
/* -------------------------------------------------------------------------- */

/** A controllable in-memory adapter, useful for tests, Storybook, and local dev. */
export interface LocalFlagsAdapter extends FlagsAdapter {
  /** Set/replace a single flag and notify subscribers. */
  set(key: string, value: FlagValue): void;
  /** Replace the entire flag set and notify subscribers. */
  replaceAll(flags: FlagSet): void;
}

/**
 * Create an in-memory {@link FlagsAdapter}. No network, no vendor.
 *
 * @param initial Initial flag values.
 */
export function createLocalFlagsAdapter(initial: FlagSet = {}): LocalFlagsAdapter {
  let current: Record<string, FlagValue> = { ...initial };
  const listeners = new Set<(flags: FlagSet) => void>();

  const notify = (): void => {
    const snapshot: FlagSet = { ...current };
    listeners.forEach((cb) => cb(snapshot));
  };

  return {
    getAll() {
      return { ...current };
    },
    subscribe(onChange) {
      listeners.add(onChange);
      return () => {
        listeners.delete(onChange);
      };
    },
    evaluate<T extends FlagValue>(key: string, defaultValue: T): T {
      return Object.prototype.hasOwnProperty.call(current, key)
        ? (current[key] as T)
        : defaultValue;
    },
    set(key, value) {
      current = { ...current, [key]: value };
      notify();
    },
    replaceAll(flags) {
      current = { ...flags };
      notify();
    },
  };
}
