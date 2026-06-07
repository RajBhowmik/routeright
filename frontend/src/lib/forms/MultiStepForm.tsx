"use client";

/**
 * MultiStepForm — a headless multi-step wizard for the apps GODMode generates.
 *
 * "Headless" means it owns *behavior* (which step is active, how you move
 * between steps, whether the current step is valid, how far along you are) and
 * renders no opinionated chrome of its own. You bring the markup — stepper,
 * buttons, panels — built from the design-system primitives, so all color,
 * spacing, radius, type, motion, and copy stay token-driven and i18n-ready in
 * your components. This file deliberately contains no JSX styling.
 *
 * State is preserved across steps two ways, by design:
 *   - Wizard state (current index, visited steps) lives here and never unmounts
 *     between steps, so going back and forth is lossless.
 *   - *Field* state is owned by your form library (e.g. react-hook-form via
 *     `useZodForm`). Because the form instance lives above the wizard, the
 *     values for every step persist even when a step's panel is unmounted —
 *     mount only the active step and the data still survives navigation.
 *
 * Per-step validation is dependency-injected: pass each step a `validate`
 * callback (e.g. trigger RHF validation for that step's fields) and the wizard
 * will refuse to advance while it returns false. The wizard never imports a
 * specific form library — it just awaits whatever predicate you give it.
 *
 * Two entry points:
 *   - `useMultiStepForm(...)`  the hook — full control, render however you like.
 *   - `<MultiStepForm>`        a render-prop component wrapping the hook, handy
 *                              when you'd rather stay declarative.
 *
 * Accessibility note: this layer carries the *semantics you can't see* — it
 * tells you the current step, count, and progress so your stepper can expose
 * `aria-current`, an `aria-label` like "Step 2 of 4", and a `<progress>` or
 * `role=progressbar`. Wire those in your view; the data is provided here.
 */

import * as React from "react";

/* -------------------------------------------------------------------------------------------------
 * Types
 * -----------------------------------------------------------------------------------------------*/

/**
 * A wizard step definition. Keep these stable across renders (define outside the
 * component or memoize) so identity-based effects don't thrash.
 */
export interface WizardStep {
  /** Stable, unique id for the step — used for keys and `aria` wiring. */
  id: string;
  /**
   * Optional gate run before leaving this step (on "next" or a forward jump).
   * Return `false` (or a rejecting/`false` promise) to block advancing. Typical
   * impl: `() => form.trigger(["email", "name"])`. Injected — no library here.
   */
  validate?: () => boolean | Promise<boolean>;
  /**
   * Optional flag to let users skip this step (so "next" jumps past it when
   * appropriate). The wizard exposes it; your view decides how to honor it.
   */
  optional?: boolean;
  /** Free-form metadata your view may need (title, icon name, etc.). */
  meta?: Record<string, unknown>;
}

export interface UseMultiStepFormOptions<Step extends WizardStep = WizardStep> {
  /** Ordered list of steps. Order defines navigation. */
  steps: Step[];
  /** Initial step index. Clamped into range. @default 0 */
  initialStep?: number;
  /**
   * Called once the user advances past the final step (i.e. "next"/"submit" on
   * the last step passes validation). Wire your real submit here.
   */
  onComplete?: () => void | Promise<void>;
  /** Fired whenever the active step changes, with from/to indices. */
  onStepChange?: (to: number, from: number) => void;
}

export interface MultiStepFormApi<Step extends WizardStep = WizardStep> {
  /** All steps, as provided. */
  steps: Step[];
  /** Zero-based index of the active step. */
  currentIndex: number;
  /** The active step object. */
  currentStep: Step;
  /** Total number of steps. */
  totalSteps: number;
  /** `true` when on the first step. */
  isFirst: boolean;
  /** `true` when on the last step. */
  isLast: boolean;
  /** Ids of every step the user has reached at least once (for stepper UI). */
  visitedIds: ReadonlySet<string>;
  /** Fraction complete in [0, 1], based on current index. Handy for progress bars. */
  progress: number;
  /** `true` while an injected `validate` (or `onComplete`) is awaiting. */
  isValidating: boolean;

  /**
   * Advance one step. Runs the current step's `validate` first; if it fails,
   * stays put and returns `false`. On the last step, runs `onComplete` instead
   * of moving. Returns whether navigation/completion succeeded.
   */
  next: () => Promise<boolean>;
  /** Go back one step. Never validates (going back must always be allowed). */
  back: () => void;
  /**
   * Jump to an arbitrary step index. Moving *forward* validates every
   * intervening step that has a `validate` gate (so you can't skip a required
   * step by jumping); moving *backward* is unconditional. Returns success.
   */
  goTo: (index: number) => Promise<boolean>;
  /** Reset to `initialStep` and clear visited history (keeps step 0 visited). */
  reset: () => void;
}

/* -------------------------------------------------------------------------------------------------
 * Hook
 * -----------------------------------------------------------------------------------------------*/

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function useMultiStepForm<Step extends WizardStep = WizardStep>(
  options: UseMultiStepFormOptions<Step>,
): MultiStepFormApi<Step> {
  const { steps, initialStep = 0, onComplete, onStepChange } = options;

  if (process.env.NODE_ENV !== "production" && steps.length === 0) {
    // Fail loud in dev: a zero-step wizard is always a wiring mistake.
    throw new Error("[useMultiStepForm] `steps` must contain at least one step.");
  }

  const lastIndex = Math.max(steps.length - 1, 0);
  const start = clamp(initialStep, 0, lastIndex);

  const [currentIndex, setCurrentIndex] = React.useState(start);
  const [isValidating, setIsValidating] = React.useState(false);
  const [visitedIds, setVisitedIds] = React.useState<Set<string>>(
    () => new Set(steps[start] ? [steps[start].id] : []),
  );

  // Keep handlers reading the latest values without being deps of useCallback,
  // so the returned API functions stay referentially stable across renders.
  const latest = React.useRef({ currentIndex, steps, onComplete, onStepChange });
  React.useEffect(() => {
    latest.current = { currentIndex, steps, onComplete, onStepChange };
  });

  const markVisited = React.useCallback((index: number) => {
    const step = latest.current.steps[index];
    if (!step) return;
    setVisitedIds((prev) => {
      if (prev.has(step.id)) return prev; // no churn if already recorded
      const nextSet = new Set(prev);
      nextSet.add(step.id);
      return nextSet;
    });
  }, []);

  const move = React.useCallback(
    (to: number) => {
      const from = latest.current.currentIndex;
      if (to === from) return;
      setCurrentIndex(to);
      markVisited(to);
      latest.current.onStepChange?.(to, from);
    },
    [markVisited],
  );

  // Run a single step's gate (if any). Defensive try/catch so a throwing gate
  // is treated as "invalid" rather than crashing the wizard.
  const runValidate = React.useCallback(
    async (index: number): Promise<boolean> => {
      const gate = latest.current.steps[index]?.validate;
      if (!gate) return true;
      try {
        return await gate();
      } catch {
        return false;
      }
    },
    [],
  );

  const next = React.useCallback(async (): Promise<boolean> => {
    const { currentIndex: idx, steps: list, onComplete: done } = latest.current;
    setIsValidating(true);
    try {
      const ok = await runValidate(idx);
      if (!ok) return false;

      if (idx >= list.length - 1) {
        // Past the last step → complete.
        await done?.();
        return true;
      }
      move(idx + 1);
      return true;
    } finally {
      setIsValidating(false);
    }
  }, [move, runValidate]);

  const back = React.useCallback(() => {
    const idx = latest.current.currentIndex;
    if (idx <= 0) return;
    move(idx - 1);
  }, [move]);

  const goTo = React.useCallback(
    async (index: number): Promise<boolean> => {
      const { currentIndex: idx, steps: list } = latest.current;
      const target = clamp(index, 0, Math.max(list.length - 1, 0));
      if (target === idx) return true;

      // Backward jumps are always allowed.
      if (target < idx) {
        move(target);
        return true;
      }

      // Forward jumps must clear every intervening gate (current up to target-1)
      // so a required step can't be bypassed by jumping.
      setIsValidating(true);
      try {
        for (let i = idx; i < target; i += 1) {
          // eslint-disable-next-line no-await-in-loop
          const ok = await runValidate(i);
          if (!ok) {
            // Stop at the first blocking step so the user lands where the
            // problem is, rather than silently failing far away.
            if (i !== idx) move(i);
            return false;
          }
        }
        move(target);
        return true;
      } finally {
        setIsValidating(false);
      }
    },
    [move, runValidate],
  );

  const reset = React.useCallback(() => {
    const { steps: list } = latest.current;
    const resetTo = clamp(initialStep, 0, Math.max(list.length - 1, 0));
    setCurrentIndex(resetTo);
    setVisitedIds(new Set(list[resetTo] ? [list[resetTo].id] : []));
    setIsValidating(false);
  }, [initialStep]);

  const safeIndex = clamp(currentIndex, 0, lastIndex);
  const currentStep = steps[safeIndex] as Step;

  return {
    steps,
    currentIndex: safeIndex,
    currentStep,
    totalSteps: steps.length,
    isFirst: safeIndex === 0,
    isLast: safeIndex === lastIndex,
    visitedIds,
    // Progress reads as "how many steps are behind me" over the total spans, so
    // step 1 of 4 → 0, last of 4 → 1. Single-step wizard is trivially complete.
    progress: lastIndex === 0 ? 1 : safeIndex / lastIndex,
    isValidating,
    next,
    back,
    goTo,
    reset,
  };
}

/* -------------------------------------------------------------------------------------------------
 * Render-prop component
 * A thin declarative wrapper for teams that prefer JSX-as-children over calling
 * the hook directly. Renders exactly what its `children` returns — no wrapper
 * element, no styles, no copy — so it stays fully token/i18n neutral.
 * -----------------------------------------------------------------------------------------------*/

export interface MultiStepFormProps<Step extends WizardStep = WizardStep>
  extends UseMultiStepFormOptions<Step> {
  /** Render-prop receiving the full wizard API. */
  children: (api: MultiStepFormApi<Step>) => React.ReactNode;
}

function MultiStepFormImpl<Step extends WizardStep = WizardStep>(
  props: MultiStepFormProps<Step>,
) {
  const { children, ...options } = props;
  const api = useMultiStepForm<Step>(options);
  return <>{children(api)}</>;
}

// Generic components can't use forwardRef without losing the type parameter and
// this is a headless render-prop (nothing to forward a ref to), so we annotate
// the function component directly and set displayName for DevTools/contract.
export const MultiStepForm = MultiStepFormImpl as typeof MultiStepFormImpl & {
  displayName?: string;
};
MultiStepForm.displayName = "MultiStepForm";

export default MultiStepForm;
