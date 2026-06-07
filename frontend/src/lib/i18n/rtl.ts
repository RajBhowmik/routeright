/* -------------------------------------------------------------------------------------------------
 * rtl.ts -- right-to-left direction helpers (framework-free).
 *
 * ===============================================================================================
 *  HOW GENERATED COMPONENTS HANDLE DIRECTION -- read this before adding directional styles.
 * ===============================================================================================
 *  Components must NOT branch on `isRTL(...)` in JSX to flip `left`/`right`. Instead they author
 *  layout with CSS *logical properties*, and the browser mirrors automatically once `dir="rtl"` is
 *  set on an ancestor (the <I18nProvider> wrapper does this). Concretely, in token-only Tailwind v4:
 *
 *    AVOID physical (breaks in RTL):  ml-4   mr-2   left-0   text-left   border-l   rounded-l-card
 *    USE logical (mirrors correctly): ms-4   me-2   start-0  text-start  border-s   rounded-s-card
 *
 *    pl-3 pr-6           -> ps-3 pe-6
 *    rounded-tr-card     -> rounded-se-card  (start/end + top/bottom corners)
 *
 *  Icons that encode direction (chevrons, back arrows, send) must mirror. Either:
 *    - use the `[dir=rtl]` selector via a token utility, e.g. `className="rtl:-scale-x-100"`, or
 *    - pick the directionally-correct lucide icon at render time from `useLocale().isRTL`
 *      (this is presentation logic, not layout, so a branch is acceptable here).
 *
 *  Things that must NOT mirror: phone numbers, code, brand logos, media timelines, and progress
 *  that represents physical time. Wrap those in a small `<bdi>` or set `dir="ltr"` locally.
 *
 *  The helpers below exist for the few places that genuinely need the resolved direction at the
 *  JS level (the provider wrapper, `<html dir>`, charts drawn on a canvas, virtualized lists that
 *  compute offsets manually). Day-to-day component styling should rely on logical properties and
 *  never import from this file.
 * -----------------------------------------------------------------------------------------------*/

import type { Direction } from "./index";

/**
 * Base languages that are written right-to-left. We match on the *language subtag* of a BCP-47 tag
 * so region/script variants ("ar-EG", "fa-IR") resolve correctly. This list is intentionally the
 * complete set of RTL scripts in common use; it is locale data, not app copy.
 *
 *   ar  Arabic        he/iw  Hebrew      fa  Persian/Farsi    ur  Urdu
 *   ps  Pashto        sd     Sindhi      ug  Uyghur           yi  Yiddish
 *   dv  Divehi        ckb    Sorani Kurdish                   syr Syriac
 *   nqo N'Ko          ks     Kashmiri    prs Dari
 */
const RTL_LANGUAGE_SUBTAGS: ReadonlySet<string> = new Set([
  "ar",
  "arc",
  "ckb",
  "dv",
  "fa",
  "ha", // when written in Ajami (Arabic) script; see script-tag handling below
  "he",
  "iw", // legacy code for Hebrew
  "ji", // legacy code for Yiddish
  "ks",
  "ku", // Kurdish (Sorani) is commonly RTL
  "nqo",
  "prs",
  "ps",
  "sd",
  "syr",
  "ug",
  "ur",
  "yi",
]);

/** Script subtags that are inherently right-to-left, regardless of the language they encode. */
const RTL_SCRIPT_SUBTAGS: ReadonlySet<string> = new Set([
  "Arab",
  "Hebr",
  "Syrc",
  "Thaa",
  "Nkoo",
  "Samr",
  "Mand",
  "Adlm",
  "Rohg",
  "Yezi",
]);

export interface RtlOptions {
  /**
   * Direction to assume when `locale` is empty/undefined/unparseable. Defaults to "ltr" so unknown
   * input never accidentally mirrors a whole UI.
   */
  fallback?: Direction;
}

/**
 * True when the locale is written right-to-left.
 *
 * Resolution order (most authoritative first):
 *   1. An explicit script subtag in the tag, e.g. "az-Arab" (RTL) vs "az-Latn" (LTR).
 *   2. `Intl.Locale(...).script` if the engine can infer the likely script for the language.
 *   3. The language subtag against the known RTL set.
 *
 *   isRTL("ar")        -> true
 *   isRTL("ar-EG")     -> true
 *   isRTL("az-Arab")   -> true
 *   isRTL("az-Latn")   -> false
 *   isRTL("en-US")     -> false
 *   isRTL("")          -> false (uses fallback)
 */
export function isRTL(locale: string | undefined | null, options: RtlOptions = {}): boolean {
  const fallback = options.fallback ?? "ltr";
  if (!locale || typeof locale !== "string") return fallback === "rtl";

  const trimmed = locale.trim();
  if (trimmed === "") return fallback === "rtl";

  // 1) Explicit script subtag wins (handles digraphic languages like Azerbaijani/Kurdish/Sindhi).
  const explicitScript = extractScriptSubtag(trimmed);
  if (explicitScript) return RTL_SCRIPT_SUBTAGS.has(explicitScript);

  // 2) Let the platform infer the maximized script when available; degrade silently if not.
  try {
    const inferred = new Intl.Locale(trimmed).maximize().script;
    if (inferred) return RTL_SCRIPT_SUBTAGS.has(inferred);
  } catch {
    /* Intl.Locale unsupported or tag invalid -- fall through to subtag matching. */
  }

  // 3) Fall back to the language subtag.
  const language = trimmed.split(/[-_]/)[0]!.toLowerCase();
  return RTL_LANGUAGE_SUBTAGS.has(language);
}

/** Resolve a locale to its text direction. Inverse-friendly companion to `isRTL`. */
export function dirFor(locale: string | undefined | null, options: RtlOptions = {}): Direction {
  return isRTL(locale, options) ? "rtl" : "ltr";
}

/**
 * The opposite direction -- handy for the rare component that must position something against the
 * reading direction (e.g. a drawer that always enters from the physical edge).
 */
export function oppositeDir(dir: Direction): Direction {
  return dir === "rtl" ? "ltr" : "rtl";
}

/**
 * Map a logical edge ("start" | "end") to a physical one for the given direction. Only for the
 * canvas/measurement cases noted at the top of this file -- prefer CSS logical properties in JSX.
 *
 *   physicalEdge("start", "ltr") -> "left"
 *   physicalEdge("start", "rtl") -> "right"
 */
export function physicalEdge(logical: "start" | "end", dir: Direction): "left" | "right" {
  const startIsLeft = dir === "ltr";
  if (logical === "start") return startIsLeft ? "left" : "right";
  return startIsLeft ? "right" : "left";
}

/**
 * Build the attributes a wrapping element needs to establish direction + language for a subtree.
 * Spread onto a container (or <html>) so descendants get logical properties + `:dir()` for free.
 *
 *   <main {...dirAttributes(locale)}>...</main>
 *   // => <main dir="rtl" lang="ar-EG">
 */
export function dirAttributes(
  locale: string,
  options: RtlOptions = {},
): { dir: Direction; lang: string } {
  return { dir: dirFor(locale, options), lang: locale };
}

/** Extract a 4-letter title-case script subtag (e.g. "Arab") from a BCP-47 tag, if present. */
function extractScriptSubtag(tag: string): string | undefined {
  for (const part of tag.split(/[-_]/)) {
    if (/^[A-Za-z]{4}$/.test(part)) {
      return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
    }
  }
  return undefined;
}
