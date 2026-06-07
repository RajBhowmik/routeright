"use client";

/**
 * useZodForm — a thin, opinionated wrapper over react-hook-form +
 * @hookform/resolvers/zod for the apps GODMode generates.
 *
 * Why this exists
 * ---------------
 * Every generated form should validate against the *same* zod schema that the
 * backend uses, so the client and server never disagree about what "valid"
 * means. This hook removes the boilerplate of wiring the zod resolver and gives
 * back a normal `UseFormReturn`, so anything you can do with react-hook-form you
 * can still do here — `register`, `control`, `handleSubmit`, `formState`, etc.
 *
 * ┌──────────────────────────────────────────────────────────────────────────┐
 * │ SHARED-SCHEMA PATTERN (read before using)                                  │
 * │                                                                            │
 * │ The single source of truth for a form's shape is a zod schema that lives   │
 * │ in a package both the API and the UI import — e.g.:                        │
 * │                                                                            │
 * │   // packages/contracts/src/user.ts  (imported by server AND client)       │
 * │   import { z } from "zod";                                                 │
 * │   export const createUserSchema = z.object({                               │
 * │     email: z.string().email(),                                             │
 * │     displayName: z.string().min(2).max(64),                                │
 * │   });                                                                      │
 * │   export type CreateUserInput = z.input<typeof createUserSchema>;          │
 * │   export type CreateUser = z.output<typeof createUserSchema>;              │
 * │                                                                            │
 * │ The backend validates the request body with `createUserSchema.parse(...)`. │
 * │ The UI validates the form with the SAME schema via this hook:              │
 * │                                                                            │
 * │   const form = useZodForm(createUserSchema, {                              │
 * │     defaultValues: { email: "", displayName: "" },                         │
 * │   });                                                                      │
 * │                                                                            │
 * │ Because both sides import one schema, a field rename, a new constraint, or │
 * │ a tightened regex propagates to client + server in one change. Never       │
 * │ hand-redeclare a form's rules in the component — import the contract.      │
 * │                                                                            │
 * │ Localized messages: zod error messages are user-facing copy. Keep them     │
 * │ translatable by attaching messages via params (`z.string().min(2, {        │
 * │ message: t("name.tooShort") })`) in the contract, or by formatting at the  │
 * │ edge with a zod error map. Do NOT hardcode display strings in components.  │
 * └──────────────────────────────────────────────────────────────────────────┘
 *
 * Dependency injection
 * --------------------
 * The zod resolver is injected, not hardcoded to a version. By default we lazily
 * `require` the resolver from `@hookform/resolvers/zod`, but you may pass your
 * own `resolverFactory` (e.g. a pinned version, a wrapped resolver that adds
 * server-side errors, or a test double). This keeps the hook decoupled from any
 * single resolver build and trivially testable.
 */

import * as React from "react";
import {
  useForm,
  type FieldValues,
  type UseFormProps,
  type UseFormReturn,
  type Resolver,
} from "react-hook-form";

/**
 * Minimal structural type for a zod schema. We intentionally avoid importing
 * `zod`'s types directly so this hook can be emitted into apps that pin a
 * different zod major without a type clash — anything with `_input`/`_output`
 * (every `ZodType`) satisfies this.
 */
export interface ZodTypeLike<Output = unknown, Input = Output> {
  _input: Input;
  _output: Output;
  // `parse`/`safeParse` exist on every schema; declared loosely on purpose.
  safeParse: (data: unknown) => { success: boolean };
}

/** The schema's *input* type (what the form fields hold before transforms). */
export type ZodInput<S> = S extends ZodTypeLike<unknown, infer I> ? I : never;
/** The schema's *output* type (what you get after parse/transform). */
export type ZodOutput<S> = S extends ZodTypeLike<infer O, unknown> ? O : never;

/**
 * Factory that turns a schema into a react-hook-form `Resolver`. Matches the
 * signature of `@hookform/resolvers/zod`'s `zodResolver`, but is injectable.
 */
export type ZodResolverFactory = <S extends ZodTypeLike>(
  schema: S,
  // Resolver-specific options are passed straight through (e.g. `{ async }`).
  schemaOptions?: unknown,
  resolverOptions?: unknown,
) => Resolver<any>;

export interface UseZodFormOptions<
  TFieldValues extends FieldValues,
  TContext = unknown,
> extends Omit<UseFormProps<TFieldValues, TContext>, "resolver"> {
  /**
   * Override the resolver factory. Defaults to `zodResolver` lazily loaded from
   * `@hookform/resolvers/zod`. Inject a custom factory for tests, a pinned
   * version, or to merge server errors into client validation.
   */
  resolverFactory?: ZodResolverFactory;
  /** Options forwarded to the resolver factory's 2nd arg (e.g. zod parse opts). */
  schemaOptions?: unknown;
  /** Options forwarded to the resolver factory's 3rd arg (e.g. `{ mode, raw }`). */
  resolverOptions?: unknown;
}

/**
 * Resolve the resolver factory: prefer an injected one, otherwise lazily pull
 * `zodResolver` from `@hookform/resolvers/zod`. The lazy require keeps the
 * dependency optional at module-eval time — apps that inject their own factory
 * don't pay for the import, and bundlers can tree-shake accordingly.
 */
function resolveResolverFactory(
  injected?: ZodResolverFactory,
): ZodResolverFactory {
  if (injected) return injected;
  try {
    // Indirected require so static bundlers don't hard-fail when the optional
    // peer dep isn't installed in a given generated app.
    const mod = require("@hookform/resolvers/zod") as {
      zodResolver: ZodResolverFactory;
    };
    return mod.zodResolver;
  } catch {
    throw new Error(
      "[useZodForm] No resolver available. Install `@hookform/resolvers` " +
        "(and `zod`), or pass `resolverFactory` explicitly.",
    );
  }
}

/**
 * Create a fully-typed react-hook-form instance validated by a zod schema.
 *
 * The form's value type is inferred from the schema's *input* type, so default
 * values and field registrations line up with what the user types before any
 * zod transform runs.
 *
 * @param schema  A zod schema — ideally the shared contract imported by the API.
 * @param options Standard `useForm` options (minus `resolver`) plus injection
 *                hooks (`resolverFactory`, `schemaOptions`, `resolverOptions`).
 * @returns The standard `UseFormReturn` — use it exactly like react-hook-form.
 */
export function useZodForm<
  Schema extends ZodTypeLike,
  TFieldValues extends FieldValues = ZodInput<Schema> & FieldValues,
  TContext = unknown,
>(
  schema: Schema,
  options: UseZodFormOptions<TFieldValues, TContext> = {},
): UseFormReturn<TFieldValues, TContext> {
  const {
    resolverFactory,
    schemaOptions,
    resolverOptions,
    ...formOptions
  } = options;

  // Memoize the resolver so re-renders don't rebuild it; only recompute when the
  // schema identity or its injected inputs change.
  const resolver = React.useMemo(() => {
    const factory = resolveResolverFactory(resolverFactory);
    return factory(schema, schemaOptions, resolverOptions) as Resolver<
      TFieldValues,
      TContext
    >;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schema, resolverFactory, schemaOptions, resolverOptions]);

  return useForm<TFieldValues, TContext>({
    // A sensible default: validate on blur, then keep fields live after first
    // error so users get immediate feedback as they fix things. Overridable.
    mode: "onTouched",
    reValidateMode: "onChange",
    ...formOptions,
    resolver,
  });
}

export default useZodForm;
