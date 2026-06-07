"use client";

/* -------------------------------------------------------------------------------------------------
 * i18n — adapter-agnostic internationalization for GODMode-generated apps.
 *
 * This module is the seam between generated components and *whatever* i18n library the host app
 * chooses. Components in the design system never import i18next or react-intl directly; they call
 * `useT()` and `useLocale()`. The host wires a concrete backend in exactly once, at the root, by
 * passing an adapter to <I18nProvider>. Swap the adapter and every generated component follows.
 *
 * Why dependency injection:
 *   - The generator does not (and should not) know which i18n stack a given product ships with.
 *   - Tokens are law for *visuals*; for *copy*, the law is "no hardcoded user-facing strings". The
 *     adapter is the injection point that keeps that promise without coupling to a vendor.
 *
 * Contract for an adapter (see `I18nAdapter`): given a locale, return a `translate(key, vars?)`
 * function and the active locale string. That is the entire surface. Below are two reference
 * adapters you can copy verbatim:
 *
 *   // -- i18next --------------------------------------------------------------------------------
 *   import i18next from "i18next";
 *   const i18nextAdapter: I18nAdapter = {
 *     getLocale: () => i18next.language,
 *     translate: (key, vars) => i18next.t(key, vars ?? undefined) as string,
 *     setLocale: (l) => { void i18next.changeLanguage(l); },
 *   };
 *   <I18nProvider adapter={i18nextAdapter}>...</I18nProvider>
 *
 *   // -- react-intl -----------------------------------------------------------------------------
 *   import { createIntl, createIntlCache } from "react-intl";
 *   const intl = createIntl({ locale, messages }, createIntlCache());
 *   const reactIntlAdapter: I18nAdapter = {
 *     getLocale: () => intl.locale,
 *     translate: (key, vars) => intl.formatMessage({ id: key, defaultMessage: key }, vars),
 *   };
 *
 *   // -- no library (object lookup, good for tests / tiny apps) ---------------------------------
 *   const dict = { "en-US": { greeting: "Hello, {name}" } };
 *   const localAdapter = createDictionaryAdapter(dict, "en-US");
 *
 * Note: this file ships NO hardcoded user-facing strings. Keys and copy live in the host's
 * message catalogs, reached through the adapter.
 * -----------------------------------------------------------------------------------------------*/

import * as React from "react";

import { dirFor } from "./rtl";

/** Interpolation values passed to a translation key, e.g. t("cart.items", { count: 3 }). */
export type TranslationVars = Record<string, string | number | Date | boolean | null | undefined>;

/** A translate function: resolve `key` (with optional interpolation `vars`) to a localized string. */
export type TFunction = (key: string, vars?: TranslationVars) => string;

/** Text direction for the active locale. Components must rely on this + CSS logical properties. */
export type Direction = "ltr" | "rtl";

/**
 * The injection seam. A host supplies one of these (backed by i18next, react-intl, a plain object,
 * a server payload, ...). The provider treats it as an opaque source of a locale + a translate fn.
 */
export interface I18nAdapter {
  /** Active BCP-47 locale tag, e.g. "en-US", "ar-EG", "ja-JP". */
  getLocale: () => string;
  /** Resolve a message key to localized text. Missing keys should degrade (return key or default). */
  translate: TFunction;
  /**
   * Optional: change the active locale. When provided, `setLocale` from `useLocale()` delegates to
   * it; otherwise locale changes must be driven by re-rendering with a new `adapter`.
   */
  setLocale?: (locale: string) => void | Promise<void>;
  /**
   * Optional: a monotonically-changing value (e.g. i18next's resource version) the provider can
   * watch to know when translations changed underneath it. Bump it to force consumers to re-read.
   */
  version?: string | number;
}

/** Everything `useT` / `useLocale` expose. Kept minimal so any backend can satisfy it. */
export interface I18nContextValue {
  /** Translate a key. Stable identity per (locale, version) so it is safe in deps arrays. */
  t: TFunction;
  /** Active BCP-47 locale tag. */
  locale: string;
  /** "ltr" | "rtl" derived from the locale; mirror onto a wrapper's `dir` attribute. */
  dir: Direction;
  /** True when the active locale is right-to-left. */
  isRTL: boolean;
  /** Request a locale change (delegates to the adapter when it supports `setLocale`). */
  setLocale: (locale: string) => void | Promise<void>;
}

const I18nContext = React.createContext<I18nContextValue | null>(null);
I18nContext.displayName = "I18nContext";

export interface I18nProviderProps {
  /** The injected backend. Required -- this is how a host chooses i18next / react-intl / etc. */
  adapter: I18nAdapter;
  /**
   * When true (default), the provider renders a wrapping element carrying `lang` and `dir` so the
   * whole subtree gets correct directionality and language metadata for free. Set false if the host
   * sets these on <html> itself (typical for SSR apps that read the locale on the server).
   */
  withDirWrapper?: boolean;
  /** Tag for the dir/lang wrapper when `withDirWrapper` is true. Defaults to a contents-only span. */
  wrapperAs?: keyof React.JSX.IntrinsicElements;
  /** Extra className for the wrapper (token utilities only -- no raw values). */
  wrapperClassName?: string;
  children: React.ReactNode;
}

/**
 * Root provider. Place once near the app root and pass the host's adapter.
 *
 * Rendering note: the optional wrapper uses `display: contents` semantics by default (via a span
 * with no box styling) so it never introduces layout. It exists only to host `dir`/`lang`, which
 * is what activates CSS logical properties and `:dir()` selectors throughout the tree.
 */
export function I18nProvider({
  adapter,
  withDirWrapper = true,
  wrapperAs = "div",
  wrapperClassName,
  children,
}: I18nProviderProps): React.JSX.Element {
  // Subscribe to adapter-driven changes: re-read whenever the adapter identity, the locale it
  // reports, or its version token changes. We snapshot locale into state so a `setLocale` that
  // mutates an external store still re-renders consumers even if the adapter object is stable.
  const reportedLocale = adapter.getLocale();
  const [localeOverride, setLocaleOverride] = React.useState<string | null>(null);
  const locale = localeOverride ?? reportedLocale;

  // If the backend reports a new locale (e.g. i18next changed language elsewhere), drop our override
  // so the source of truth wins.
  React.useEffect(() => {
    setLocaleOverride(null);
  }, [reportedLocale, adapter, adapter.version]);

  const setLocale = React.useCallback<I18nContextValue["setLocale"]>(
    (next) => {
      // Optimistically reflect the change for instant directionality/UI updates...
      setLocaleOverride(next);
      // ...then delegate to the backend if it owns locale state.
      return adapter.setLocale?.(next);
    },
    [adapter],
  );

  const value = React.useMemo<I18nContextValue>(() => {
    const dir = dirFor(locale);
    return {
      // Bind translate to the live adapter; identity changes with locale/version so memoized
      // consumers re-render exactly when copy could change.
      t: (key, vars) => adapter.translate(key, vars),
      locale,
      dir,
      isRTL: dir === "rtl",
      setLocale,
    };
    // `adapter.version` is intentionally a dependency so external catalog reloads propagate.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adapter, locale, setLocale, adapter.version]);

  if (!withDirWrapper) {
    return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
  }

  const Wrapper = wrapperAs as React.ElementType;
  return (
    <I18nContext.Provider value={value}>
      {/* `dir`/`lang` here activate logical properties + `:dir()` for the whole subtree. */}
      <Wrapper dir={value.dir} lang={value.locale} className={wrapperClassName}>
        {children}
      </Wrapper>
    </I18nContext.Provider>
  );
}
I18nProvider.displayName = "I18nProvider";

function useI18nContext(hookName: string): I18nContextValue {
  const ctx = React.useContext(I18nContext);
  if (ctx === null) {
    throw new Error(
      `${hookName} must be used within <I18nProvider>. Wrap your app root and pass an adapter ` +
        `(i18next / react-intl / a dictionary). See src/utils/uiSystem/i18n/index.tsx for examples.`,
    );
  }
  return ctx;
}

/**
 * Primary hook for components: returns a stable `t(key, vars?)`.
 *
 *   const t = useT();
 *   <Button>{t("actions.save")}</Button>
 *   <p>{t("cart.summary", { count: items.length })}</p>
 *
 * The returned function delegates to the injected adapter, so the exact catalog/format
 * (ICU MessageFormat under react-intl, interpolation under i18next, ...) is the host's concern.
 */
export function useT(): TFunction {
  return useI18nContext("useT").t;
}

/**
 * Locale + direction access (and a setter that delegates to the adapter when supported).
 *
 *   const { locale, dir, isRTL, setLocale } = useLocale();
 *   <html dir={dir} lang={locale} />            // if you manage <html> yourself
 *   <LanguageSwitcher onChange={setLocale} />   // copy still comes via props/children
 */
export function useLocale(): Omit<I18nContextValue, "t"> {
  const { t: _t, ...rest } = useI18nContext("useLocale");
  void _t;
  return rest;
}

/**
 * Convenience: the full context in one call, for components that need both `t` and locale info.
 */
export function useI18n(): I18nContextValue {
  return useI18nContext("useI18n");
}

/**
 * Build a zero-dependency adapter from an in-memory message catalog. Useful for tests, Storybook,
 * and tiny apps that don't want a full i18n library. Supports `{name}`-style interpolation and a
 * minimal `{count, plural, one {...} other {...}}` form so plurals don't force a library.
 *
 *   const adapter = createDictionaryAdapter(
 *     {
 *       "en-US": { greeting: "Hello, {name}", "cart.items": "{count, plural, one {# item} other {# items}}" },
 *       "ar-EG": { greeting: "..." },
 *     },
 *     "en-US",
 *   );
 */
export function createDictionaryAdapter(
  catalog: Record<string, Record<string, string>>,
  initialLocale: string,
  options: { fallbackLocale?: string } = {},
): I18nAdapter {
  let current = initialLocale;
  const fallback = options.fallbackLocale ?? initialLocale;

  const lookup = (locale: string, key: string): string | undefined =>
    catalog[locale]?.[key] ??
    // Fall back to the base language (e.g. "ar" for "ar-EG") then the configured fallback locale.
    catalog[locale.split("-")[0]!]?.[key] ??
    catalog[fallback]?.[key];

  return {
    getLocale: () => current,
    setLocale: (l) => {
      current = l;
    },
    translate: (key, vars) => {
      const template = lookup(current, key);
      if (template === undefined) return key; // degrade to the key, never throw
      return interpolate(template, vars, current);
    },
  };
}

/** Minimal interpolation + tiny ICU-ish plural support for the dictionary adapter. */
function interpolate(template: string, vars: TranslationVars | undefined, locale: string): string {
  if (!vars) return template;

  // {count, plural, one {# item} other {# items}} -- supports the # placeholder for the count.
  const withPlurals = template.replace(
    /\{(\w+),\s*plural,\s*([^}]*(?:\{[^}]*\}[^}]*)*)\}/g,
    (_match, name: string, body: string) => {
      const value = vars[name];
      if (typeof value !== "number") return body;
      const category = new Intl.PluralRules(locale).select(value);
      const cases = parsePluralCases(body);
      const chosen = cases[category] ?? cases.other ?? "";
      return chosen.replace(/#/g, String(value));
    },
  );

  // {name} -- simple value substitution.
  return withPlurals.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = vars[name];
    return value === undefined || value === null ? match : String(value);
  });
}

function parsePluralCases(body: string): Record<string, string> {
  const cases: Record<string, string> = {};
  const re = /(\w+)\s*\{([^}]*)\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body)) !== null) {
    cases[m[1]!] = m[2]!;
  }
  return cases;
}

// Re-export rtl helpers so consumers can import everything i18n-related from one place.
export { isRTL, dirFor } from "./rtl";
export type { RtlOptions } from "./rtl";
