/* -------------------------------------------------------------------------------------------------
 * format.ts -- locale-aware value formatting built on the platform `Intl` APIs.
 *
 * These are pure functions (no React) so they work in server code, workers, and tests. Generated
 * components call them with the active locale from `useLocale()`. Everything routes through the
 * standard `Intl.*` constructors, so output respects the user's locale conventions automatically:
 * digit shaping (e.g. Arabic-Indic), grouping/decimal separators, currency placement, RTL-aware
 * date order, and so on. No locale data is hardcoded.
 *
 * Performance: constructing an `Intl.*Format` is non-trivial, so each formatter is memoized by a
 * cache key derived from its locale + options. This matters for tables/lists that format thousands
 * of cells. Caches are bounded (LRU-ish) to avoid unbounded growth under many distinct options.
 *
 * No user-facing strings live here: relative-time *words* ("yesterday", "in 3 days") come from
 * `Intl.RelativeTimeFormat`, which is locale data, not app copy.
 * -----------------------------------------------------------------------------------------------*/

/** BCP-47 locale tag, e.g. "en-US". Accept a list too (first supported wins, per Intl semantics). */
export type LocaleArg = string | string[];

type CacheKeyParts = readonly unknown[];

/**
 * Tiny bounded cache. Intl constructors are the expensive part; we key on locale+options so repeat
 * formats reuse one instance. Bounded so pathological option variety can't leak memory.
 */
function createBoundedCache<V>(max = 64) {
  const map = new Map<string, V>();
  return {
    get(parts: CacheKeyParts, make: () => V): V {
      const key = JSON.stringify(parts);
      const hit = map.get(key);
      if (hit !== undefined) {
        // Touch for recency: re-insert so the oldest key is evicted first.
        map.delete(key);
        map.set(key, hit);
        return hit;
      }
      const value = make();
      map.set(key, value);
      if (map.size > max) {
        const oldest = map.keys().next().value;
        if (oldest !== undefined) map.delete(oldest);
      }
      return value;
    },
  };
}

const numberCache = createBoundedCache<Intl.NumberFormat>();
const dateCache = createBoundedCache<Intl.DateTimeFormat>();
const relativeCache = createBoundedCache<Intl.RelativeTimeFormat>();
const listCache = createBoundedCache<Intl.ListFormat>();

function getNumberFormat(locale: LocaleArg, options?: Intl.NumberFormatOptions): Intl.NumberFormat {
  return numberCache.get([locale, options], () => new Intl.NumberFormat(locale, options));
}
function getDateTimeFormat(locale: LocaleArg, options?: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  return dateCache.get([locale, options], () => new Intl.DateTimeFormat(locale, options));
}
function getRelativeTimeFormat(
  locale: LocaleArg,
  options?: Intl.RelativeTimeFormatOptions,
): Intl.RelativeTimeFormat {
  return relativeCache.get([locale, options], () => new Intl.RelativeTimeFormat(locale, options));
}
function getListFormat(locale: LocaleArg, options?: Intl.ListFormatOptions): Intl.ListFormat {
  return listCache.get([locale, options], () => new Intl.ListFormat(locale, options));
}

/** Coerce common inputs (Date | number | ISO string) to a Date; throw on clearly invalid input. */
function toDate(value: Date | number | string): Date {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) {
    throw new RangeError(`Invalid date value passed to formatter: ${String(value)}`);
  }
  return d;
}

/* ------------------------------------------------------------------------------------------------
 * Numbers
 * ----------------------------------------------------------------------------------------------*/

/**
 * Format a number for the locale (grouping, decimal separator, digit shaping all handled by Intl).
 *
 *   formatNumber("en-US", 1234.5)            -> "1,234.5"
 *   formatNumber("de-DE", 1234.5)            -> "1.234,5"
 *   formatNumber("en-US", 0.812, { style: "percent" }) -> "81%"
 */
export function formatNumber(
  locale: LocaleArg,
  value: number,
  options?: Intl.NumberFormatOptions,
): string {
  return getNumberFormat(locale, options).format(value);
}

export interface FormatCurrencyOptions extends Omit<Intl.NumberFormatOptions, "style"> {
  /** ISO 4217 code, e.g. "USD", "EUR", "JPY". Required -- currency is data, never assumed. */
  currency: string;
}

/**
 * Format money. The currency code is required and injected by the caller (it is product/locale
 * data, not something this module should guess). Symbol placement, spacing, and minor-unit digits
 * follow the locale + currency automatically.
 *
 *   formatCurrency("en-US", 4200, { currency: "USD" })  -> "$4,200.00"
 *   formatCurrency("de-DE", 4200, { currency: "EUR" })  -> "4.200,00 EUR"
 *   formatCurrency("ja-JP", 4200, { currency: "JPY" })  -> "JPY 4,200"
 */
export function formatCurrency(
  locale: LocaleArg,
  value: number,
  options: FormatCurrencyOptions,
): string {
  const { currency, ...rest } = options;
  return getNumberFormat(locale, { style: "currency", currency, ...rest }).format(value);
}

/**
 * Compact notation for dense UI (KPI tiles, chart axes).
 *
 *   formatCompact("en-US", 1_250_000)        -> "1.3M"
 *   formatCompact("en-US", 1_250_000, { compactDisplay: "long" }) -> "1.3 million"
 */
export function formatCompact(
  locale: LocaleArg,
  value: number,
  options?: Omit<Intl.NumberFormatOptions, "notation">,
): string {
  return getNumberFormat(locale, { notation: "compact", ...options }).format(value);
}

/** Format a fraction (0-1) or a ready-made percentage as a localized percent. */
export function formatPercent(
  locale: LocaleArg,
  value: number,
  options?: Omit<Intl.NumberFormatOptions, "style">,
): string {
  return getNumberFormat(locale, { style: "percent", ...options }).format(value);
}

/* ------------------------------------------------------------------------------------------------
 * Dates & times
 * ----------------------------------------------------------------------------------------------*/

/** Friendly presets so callers don't have to remember dateStyle/timeStyle combos. */
export type DatePreset = "date" | "time" | "datetime" | "full" | "long" | "medium" | "short";

const DATE_PRESETS: Record<DatePreset, Intl.DateTimeFormatOptions> = {
  date: { dateStyle: "medium" },
  time: { timeStyle: "short" },
  datetime: { dateStyle: "medium", timeStyle: "short" },
  full: { dateStyle: "full", timeStyle: "long" },
  long: { dateStyle: "long" },
  medium: { dateStyle: "medium" },
  short: { dateStyle: "short" },
};

/**
 * Format a date/time for the locale. Pass a preset for the common cases or raw `Intl` options for
 * full control. Calendar, numbering system, and field order all follow the locale.
 *
 *   formatDate("en-US", new Date("2026-06-06"))                 -> "Jun 6, 2026"
 *   formatDate("en-GB", "2026-06-06", "short")                  -> "06/06/2026"
 *   formatDate("ja-JP", Date.now(), "datetime")                 -> "2026/06/06 14:30"
 *   formatDate("en-US", d, { month: "long", year: "numeric" })  -> "June 2026"
 */
export function formatDate(
  locale: LocaleArg,
  value: Date | number | string,
  presetOrOptions: DatePreset | Intl.DateTimeFormatOptions = "date",
): string {
  const options =
    typeof presetOrOptions === "string" ? DATE_PRESETS[presetOrOptions] : presetOrOptions;
  return getDateTimeFormat(locale, options).format(toDate(value));
}

/** Format a [start, end] range compactly (Intl collapses shared parts, e.g. "Jun 6 - 8, 2026"). */
export function formatDateRange(
  locale: LocaleArg,
  start: Date | number | string,
  end: Date | number | string,
  presetOrOptions: DatePreset | Intl.DateTimeFormatOptions = "date",
): string {
  const options =
    typeof presetOrOptions === "string" ? DATE_PRESETS[presetOrOptions] : presetOrOptions;
  return getDateTimeFormat(locale, options).formatRange(toDate(start), toDate(end));
}

/* ------------------------------------------------------------------------------------------------
 * Relative time
 * ----------------------------------------------------------------------------------------------*/

const RELATIVE_THRESHOLDS: ReadonlyArray<{ unit: Intl.RelativeTimeFormatUnit; ms: number }> = [
  { unit: "year", ms: 1000 * 60 * 60 * 24 * 365 },
  { unit: "month", ms: 1000 * 60 * 60 * 24 * 30 },
  { unit: "week", ms: 1000 * 60 * 60 * 24 * 7 },
  { unit: "day", ms: 1000 * 60 * 60 * 24 },
  { unit: "hour", ms: 1000 * 60 * 60 },
  { unit: "minute", ms: 1000 * 60 },
  { unit: "second", ms: 1000 },
];

export interface FormatRelativeOptions extends Intl.RelativeTimeFormatOptions {
  /** Reference point for "relative to". Defaults to now. Injectable for deterministic tests. */
  now?: Date | number;
}

/**
 * Format a timestamp relative to now ("3 hours ago", "in 2 days"). Auto-selects the largest
 * sensible unit. The words are locale data from `Intl.RelativeTimeFormat`, never app copy.
 *
 *   formatRelative("en-US", Date.now() - 3_600_000)     -> "1 hour ago"
 *   formatRelative("en-US", Date.now() + 172_800_000)   -> "in 2 days"
 *   formatRelative("es-ES", past)                        -> "hace 1 hora"
 *
 * `numeric: "auto"` (the default here) lets Intl say "yesterday"/"tomorrow" where the locale has a
 * word for it; pass `numeric: "always"` to force "1 day ago" style.
 */
export function formatRelative(
  locale: LocaleArg,
  value: Date | number | string,
  options: FormatRelativeOptions = {},
): string {
  const { now, ...rtfOptions } = options;
  const target = toDate(value).getTime();
  const reference = now === undefined ? Date.now() : toDate(now).getTime();
  const diffMs = target - reference;
  const absMs = Math.abs(diffMs);

  const rtf = getRelativeTimeFormat(locale, { numeric: "auto", ...rtfOptions });

  // Sub-second differences read as "now"; let Intl produce the localized word via 0 seconds.
  if (absMs < 1000) return rtf.format(0, "second");

  for (const { unit, ms } of RELATIVE_THRESHOLDS) {
    if (absMs >= ms) {
      const amount = Math.round(diffMs / ms);
      return rtf.format(amount, unit);
    }
  }
  return rtf.format(0, "second");
}

/* ------------------------------------------------------------------------------------------------
 * Lists
 * ----------------------------------------------------------------------------------------------*/

/**
 * Join items with locale-correct conjunctions/disjunctions ("A, B, and C" / "A, B o C").
 *
 *   formatList("en-US", ["Red", "Green", "Blue"])                       -> "Red, Green, and Blue"
 *   formatList("en-US", ["Red", "Green", "Blue"], { type: "disjunction" }) -> "Red, Green, or Blue"
 */
export function formatList(
  locale: LocaleArg,
  items: Iterable<string>,
  options?: Intl.ListFormatOptions,
): string {
  return getListFormat(locale, options).format(items);
}

/* ------------------------------------------------------------------------------------------------
 * Convenience factory
 * ----------------------------------------------------------------------------------------------*/

/**
 * Bind every formatter to a single locale so call sites stay terse. Pair with `useLocale()`:
 *
 *   const { locale } = useLocale();
 *   const fmt = React.useMemo(() => createFormatters(locale), [locale]);
 *   <td>{fmt.currency(row.total, { currency: row.currency })}</td>
 *   <span>{fmt.relative(row.updatedAt)}</span>
 */
export function createFormatters(locale: LocaleArg) {
  return {
    number: (value: number, options?: Intl.NumberFormatOptions) =>
      formatNumber(locale, value, options),
    currency: (value: number, options: FormatCurrencyOptions) =>
      formatCurrency(locale, value, options),
    compact: (value: number, options?: Omit<Intl.NumberFormatOptions, "notation">) =>
      formatCompact(locale, value, options),
    percent: (value: number, options?: Omit<Intl.NumberFormatOptions, "style">) =>
      formatPercent(locale, value, options),
    date: (value: Date | number | string, preset?: DatePreset | Intl.DateTimeFormatOptions) =>
      formatDate(locale, value, preset),
    dateRange: (
      start: Date | number | string,
      end: Date | number | string,
      preset?: DatePreset | Intl.DateTimeFormatOptions,
    ) => formatDateRange(locale, start, end, preset),
    relative: (value: Date | number | string, options?: FormatRelativeOptions) =>
      formatRelative(locale, value, options),
    list: (items: Iterable<string>, options?: Intl.ListFormatOptions) =>
      formatList(locale, items, options),
  };
}

export type Formatters = ReturnType<typeof createFormatters>;
