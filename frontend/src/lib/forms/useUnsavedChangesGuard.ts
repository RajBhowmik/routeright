"use client";

/**
 * useUnsavedChangesGuard — warn the user before they navigate away from a form
 * that has unsaved changes, in the apps GODMode generates.
 *
 * It guards two distinct kinds of "leaving":
 *   1. Leaving the *page/app* — closing the tab, reloading, or following an
 *      external link. We hook `beforeunload`, which is the only mechanism the
 *      browser exposes; it shows the browser's own (non-customizable) prompt.
 *   2. Leaving the *route* in a client-side router — clicking an in-app link.
 *      Browsers can't intercept this, and there is no single router everyone
 *      uses, so we DON'T hardcode react-router / Next / TanStack Router here.
 *      Instead the caller injects a `blocker` describing how to register an
 *      in-app navigation interceptor (see `RouteBlocker` below). When omitted,
 *      only the `beforeunload` guard is active.
 *
 * Dependency injection
 * --------------------
 * The router is a parameter, not an import. Adapters are tiny — examples:
 *
 *   // react-router v6.4+ (data router): wrap useBlocker
 *   const blocker: RouteBlocker = (shouldBlock, onAttempt) => {
 *     const b = useBlocker(shouldBlock);
 *     React.useEffect(() => {
 *       if (b.state === "blocked") onAttempt({
 *         proceed: b.proceed, cancel: b.reset,
 *       });
 *     }, [b, onAttempt]);
 *     return () => {};
 *   };
 *
 *   // Next.js App Router: intercept router.push/replace, or listen to your own
 *   // navigation event bus, calling `onAttempt({ proceed, cancel })`.
 *
 * The hook returns a small controller so a custom confirmation UI (e.g. an
 * AlertDialog built from the design-system primitives) can drive the decision —
 * keeping the *copy* and *visuals* in the consumer (i18n-friendly) and the
 * *policy* (when to block) here.
 *
 * Tokens / a11y: this is a headless hook — it renders nothing, so there is no
 * markup, color, or copy to tokenize. The confirmation dialog is the
 * consumer's, and should use the design-system AlertDialog (role-correct, focus
 * trapped, translated copy).
 */

import * as React from "react";

/**
 * Handed to the caller when an *in-app* navigation is attempted while dirty.
 * Resolve exactly one of these to either continue or stay.
 */
export interface NavigationAttempt {
  /** Allow the blocked navigation to continue. */
  proceed: () => void;
  /** Abort the blocked navigation; stay on the page. */
  cancel: () => void;
}

/**
 * Router adapter. Called by the hook with:
 *   - `shouldBlock`: read the *current* dirty state (call it; don't capture).
 *   - `onAttempt`:   invoke when the router wants to navigate and `shouldBlock()`
 *                    is true, passing a {@link NavigationAttempt}.
 * Return a cleanup function (unsubscribe) — same contract as `useEffect`.
 *
 * Implementations typically call a router hook internally; that's why this is a
 * function the hook invokes during render rather than a plain object.
 */
export type RouteBlocker = (
  shouldBlock: () => boolean,
  onAttempt: (attempt: NavigationAttempt) => void,
) => void | (() => void);

export interface UseUnsavedChangesGuardOptions {
  /**
   * Whether there are unsaved changes right now. Typically
   * `form.formState.isDirty`. When `false`, no guard fires.
   */
  when: boolean;
  /**
   * Optional in-app router adapter. Omit to guard only full-page unload
   * (close/reload/external link).
   */
  blocker?: RouteBlocker;
  /**
   * Legacy `beforeunload` prompt text. Modern browsers ignore custom strings
   * and show their own copy, but some still require a non-empty return value to
   * trigger the prompt at all. Provided for i18n parity; not relied upon.
   */
  message?: string;
  /**
   * Escape hatch to disable the page-unload guard while keeping the in-app
   * blocker (e.g. you only care about SPA navigations). @default true
   */
  guardPageUnload?: boolean;
}

export interface UnsavedChangesController {
  /** True while an in-app navigation is being held for the user to decide. */
  isBlocking: boolean;
  /** Continue the held navigation (and clear the blocking state). */
  confirmNavigation: () => void;
  /** Abort the held navigation and stay (and clear the blocking state). */
  cancelNavigation: () => void;
}

/**
 * Guard against losing unsaved form changes on navigation.
 *
 * @example
 * const form = useZodForm(schema);
 * const guard = useUnsavedChangesGuard({
 *   when: form.formState.isDirty,
 *   blocker, // your router adapter (optional)
 * });
 * // Render your own AlertDialog when `guard.isBlocking`, wiring its confirm /
 * // cancel buttons to guard.confirmNavigation / guard.cancelNavigation.
 */
export function useUnsavedChangesGuard(
  options: UseUnsavedChangesGuardOptions,
): UnsavedChangesController {
  const { when, blocker, message, guardPageUnload = true } = options;

  // Keep `when` in a ref so the event handlers always read the latest value
  // without re-subscribing on every keystroke.
  const whenRef = React.useRef(when);
  React.useEffect(() => {
    whenRef.current = when;
  }, [when]);

  // ---- 1. Full-page unload (close / reload / external nav) -------------------
  React.useEffect(() => {
    if (!guardPageUnload) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!whenRef.current) return;
      // The spec dance: preventDefault + assign returnValue. The string is
      // largely ignored by browsers but kept for the engines that still need it.
      event.preventDefault();
      event.returnValue = message ?? "";
      return message ?? "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [guardPageUnload, message]);

  // ---- 2. In-app (client router) navigation ---------------------------------
  const [pending, setPending] = React.useState<NavigationAttempt | null>(null);

  // Stable predicate the adapter can call to read live dirty state.
  const shouldBlock = React.useCallback(() => whenRef.current, []);

  // Stable sink the adapter calls when a navigation is attempted. We only hold
  // it when actually dirty; otherwise we let it proceed immediately so a stale
  // `when` can never strand the user.
  const onAttempt = React.useCallback((attempt: NavigationAttempt) => {
    if (!whenRef.current) {
      attempt.proceed();
      return;
    }
    setPending(attempt);
  }, []);

  React.useEffect(() => {
    if (!blocker) return;
    // The adapter may itself call a router hook; invoking it inside an effect is
    // safe because the adapter returns a cleanup just like useEffect expects.
    const cleanup = blocker(shouldBlock, onAttempt);
    return typeof cleanup === "function" ? cleanup : undefined;
  }, [blocker, shouldBlock, onAttempt]);

  const confirmNavigation = React.useCallback(() => {
    setPending((current) => {
      current?.proceed();
      return null;
    });
  }, []);

  const cancelNavigation = React.useCallback(() => {
    setPending((current) => {
      current?.cancel();
      return null;
    });
  }, []);

  return {
    isBlocking: pending !== null,
    confirmNavigation,
    cancelNavigation,
  };
}

export default useUnsavedChangesGuard;
