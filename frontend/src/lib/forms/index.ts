/**
 * forms — the cross-cutting form toolkit for the apps GODMode generates.
 *
 * One import surface for everything form-related:
 *   - useZodForm                 react-hook-form bound to a (shared) zod schema.
 *   - MultiStepForm /            headless wizard that preserves state across
 *     useMultiStepForm           steps, with injectable per-step validation.
 *   - useUnsavedChangesGuard     warn on navigating away while a form is dirty.
 *   - ErrorSummary /             accessible, focus-managed list of field errors
 *     errorsToSummaryItems       linking to each field.
 *
 * SHARED-SCHEMA PATTERN: validate the UI with the *same* zod schema the backend
 * uses — import it from a shared contracts package rather than redeclaring rules
 * in the component. See the header of `useZodForm.ts` for the full pattern.
 */

export {
  useZodForm,
  default as useZodFormDefault,
  type UseZodFormOptions,
  type ZodResolverFactory,
  type ZodTypeLike,
  type ZodInput,
  type ZodOutput,
} from "./useZodForm";

export {
  MultiStepForm,
  useMultiStepForm,
  type MultiStepFormProps,
  type MultiStepFormApi,
  type UseMultiStepFormOptions,
  type WizardStep,
} from "./MultiStepForm";

export {
  useUnsavedChangesGuard,
  type UseUnsavedChangesGuardOptions,
  type UnsavedChangesController,
  type NavigationAttempt,
  type RouteBlocker,
} from "./useUnsavedChangesGuard";

export {
  ErrorSummary,
  summaryVariants,
  defaultNavigateToField,
  errorsToSummaryItems,
  type ErrorSummaryProps,
  type ErrorSummaryItem,
  type RhfLikeFieldError,
} from "./ErrorSummary";
