"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { AlertCircle, CheckCircle2 } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * FormField — the canonical label + control + message wrapper for every form in
 * the apps GODMode generates.
 *
 * It owns the *plumbing* a single field needs and nothing else:
 *  - a `<label>` correctly associated with the control (via a generated or
 *    supplied `id`),
 *  - an optional required asterisk that is announced to assistive tech,
 *  - helper text, error text, and success text, with error > success > helper
 *    precedence,
 *  - automatic `aria-describedby` wiring so the visible message(s) are read out,
 *  - `aria-invalid` / `aria-errormessage` on the control when invalid,
 *  - a shape-matched loading skeleton.
 *
 * It is control-agnostic: pass any input via `children` (a single element that
 * accepts the forwarded a11y props) or via the `render` prop (which receives the
 * resolved field props as an argument). This keeps FormField composable with
 * Input, Textarea, Select, the Radix-backed controls, or a bare `<input>`.
 *
 * react-hook-form: pass the field's error straight through. `error` accepts a
 * plain string *or* RHF's `{ message }` object (its `FieldError` shape), so
 * `error={errors.email}` and `error="Required"` both work without coupling this
 * file to the library.
 *
 * Tokens are law: spacing, color, radius, type, and motion all resolve to
 * semantic token utilities, so dark mode (via [data-theme]) and per-product
 * theming work automatically. No raw hex, no arbitrary values, no one-off px.
 */

/* -------------------------------------------------------------------------------------------------
 * Types
 * -----------------------------------------------------------------------------------------------*/

/** Minimal structural match for react-hook-form's `FieldError` (and similar). */
export interface FieldErrorLike {
  message?: string;
}

/** An error may arrive as a ready-to-render string or an RHF-style object. */
export type FormFieldError = string | FieldErrorLike | null | false;

/**
 * The a11y/state props FormField resolves for the control. These are injected
 * onto a `children` element automatically, or handed to the `render` callback.
 */
export interface FormFieldControlProps {
  /** Stable id shared by the label's `htmlFor` and the control. */
  id: string;
  /** Space-joined ids of every visible message, or `undefined` when none. */
  "aria-describedby"?: string;
  /** `true` only while the field is in its error state. */
  "aria-invalid"?: boolean;
  /** Points at the error node so SR users hear the specific message. */
  "aria-errormessage"?: string;
  /** Mirrors the field's `required` flag to native validation + a11y. */
  required?: boolean;
  /** Mirrors the field's disabled state to the control. */
  disabled?: boolean;
}

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/

const fieldVariants = cva("flex w-full min-w-0 font-sans text-fg", {
  variants: {
    orientation: {
      // Stacked label-over-control; the default for the overwhelming majority of forms.
      vertical: "flex-col gap-1.5",
      // Side-by-side label/control that collapses to stacked on narrow containers.
      // Container-query friendly: it only goes horizontal once there is room.
      // A 3-col grid gives a ~1/3 label · 2/3 control split with no arbitrary values;
      // the control column spans the remaining 2 tracks via `@md:col-span-2` below.
      horizontal:
        "flex-col gap-1.5 @md:grid @md:grid-cols-3 @md:items-start @md:gap-x-4 @md:gap-y-1.5",
    },
    size: {
      sm: "text-xs",
      md: "text-sm",
      lg: "text-base",
    },
  },
  defaultVariants: {
    orientation: "vertical",
    size: "md",
  },
});

const labelVariants = cva(
  cn(
    "inline-flex items-center gap-1 font-medium text-fg",
    // Faded affordance when the control it labels is disabled.
    "[[data-disabled='true']_&]:opacity-60",
  ),
  {
    variants: {
      size: {
        sm: "text-xs",
        md: "text-sm",
        lg: "text-sm",
      },
    },
    defaultVariants: { size: "md" },
  },
);

const messageVariants = cva("flex items-start gap-1.5 leading-snug", {
  variants: {
    tone: {
      muted: "text-fg-muted",
      danger: "text-danger",
      success: "text-success",
    },
    size: {
      sm: "text-xs",
      md: "text-xs",
      lg: "text-sm",
    },
  },
  defaultVariants: { tone: "muted", size: "md" },
});

/* -------------------------------------------------------------------------------------------------
 * Helpers
 * -----------------------------------------------------------------------------------------------*/

/** Collapse a `FormFieldError` down to a renderable string, or `null`. */
function resolveErrorMessage(error: FormFieldError | undefined): string | null {
  if (!error) return null;
  if (typeof error === "string") return error.trim() ? error : null;
  const message = error.message;
  return typeof message === "string" && message.trim() ? message : null;
}

/** Join only the defined ids; return `undefined` so the attr is omitted when empty. */
function joinIds(...ids: Array<string | false | null | undefined>): string | undefined {
  const present = ids.filter((id): id is string => Boolean(id));
  return present.length ? present.join(" ") : undefined;
}

/* -------------------------------------------------------------------------------------------------
 * Component
 * -----------------------------------------------------------------------------------------------*/

type FormFieldOwnProps = VariantProps<typeof fieldVariants> & {
  /** Visible label text. Required for accessibility; pass translated copy for i18n. */
  label: React.ReactNode;
  /**
   * Visually hide the label while keeping it available to assistive tech.
   * The control still gets a programmatic name. Use sparingly.
   */
  hideLabel?: boolean;
  /** Persistent guidance shown below the control (hidden once an error is shown). */
  helper?: React.ReactNode;
  /**
   * Error to display. Accepts a string or an RHF-style `{ message }` object.
   * When present (and non-empty) it takes precedence over success and helper,
   * and flips the control into its invalid state.
   */
  error?: FormFieldError;
  /** Confirmation message; shown only when there is no error. */
  success?: React.ReactNode;
  /** Marks the field required: renders an asterisk and sets `required` on the control. */
  required?: boolean;
  /** Disable the field: dims the label and forwards `disabled` to the control. */
  disabled?: boolean;
  /**
   * Render a shape-matched skeleton instead of the control while data loads.
   * Label and message slots reserve their space to avoid layout shift.
   */
  loading?: boolean;
  /**
   * Explicit id for the control. When omitted, a stable id is generated with
   * `React.useId()` and shared between the label and the control.
   */
  htmlFor?: string;
  /** Accessible text appended to the asterisk (e.g. a translated "required"). @default "required" */
  requiredLabel?: string;
  /**
   * Render-prop form of the control. Receives the resolved a11y/state props to
   * spread onto your input. Mutually exclusive with `children`; if both are
   * provided, `render` wins.
   */
  render?: (props: FormFieldControlProps) => React.ReactNode;
  /**
   * The control element. A single React element is cloned with the resolved
   * a11y/state props merged in (consumer-supplied props always win). Anything
   * else (text, fragments, multiple nodes) is rendered untouched — wire ids
   * yourself or prefer `render` in that case.
   */
  children?: React.ReactNode;
  /** Extra classes for the field root. */
  className?: string;
};

export interface FormFieldProps
  extends FormFieldOwnProps,
    Omit<
      React.HTMLAttributes<HTMLDivElement>,
      keyof FormFieldOwnProps | "children"
    > {}

const FormField = React.forwardRef<HTMLDivElement, FormFieldProps>(
  (
    {
      label,
      hideLabel = false,
      helper,
      error,
      success,
      required = false,
      disabled = false,
      loading = false,
      htmlFor,
      requiredLabel = "required",
      orientation,
      size,
      render,
      children,
      className,
      id: _idProp,
      ...rest
    },
    ref,
  ) => {
    // One stable seed per field instance; derive every related id from it so SSR
    // and client markup agree and ids never collide across fields.
    const reactId = React.useId();
    const fieldId = htmlFor ?? `${reactId}-field`;
    const helperId = `${reactId}-helper`;
    const errorId = `${reactId}-error`;
    const successId = `${reactId}-success`;

    const errorMessage = resolveErrorMessage(error);
    const hasError = errorMessage !== null;
    // Success is suppressed while an error is present — never show both.
    const hasSuccess = !hasError && success != null && success !== "";
    // Helper yields to error so we don't double up guidance + error.
    const showHelper = !hasError && helper != null && helper !== "";

    const describedBy = joinIds(
      showHelper && helperId,
      hasSuccess && successId,
      hasError && errorId,
    );

    const controlProps: FormFieldControlProps = {
      id: fieldId,
      "aria-describedby": describedBy,
      "aria-invalid": hasError || undefined,
      "aria-errormessage": hasError ? errorId : undefined,
      required: required || undefined,
      disabled: disabled || undefined,
    };

    // Decide how to render the control: render-prop > clonable element > as-is.
    let control: React.ReactNode;
    if (loading) {
      control = null; // skeleton replaces the control entirely while loading
    } else if (render) {
      control = render(controlProps);
    } else if (React.isValidElement(children)) {
      const childProps = children.props as Record<string, unknown>;
      // Consumer-supplied values win; FormField only fills what isn't set.
      control = React.cloneElement(children, {
        id: childProps.id ?? controlProps.id,
        "aria-describedby":
          joinIds(
            childProps["aria-describedby"] as string | undefined,
            controlProps["aria-describedby"],
          ),
        "aria-invalid": childProps["aria-invalid"] ?? controlProps["aria-invalid"],
        "aria-errormessage":
          childProps["aria-errormessage"] ?? controlProps["aria-errormessage"],
        required: childProps.required ?? controlProps.required,
        disabled: childProps.disabled ?? controlProps.disabled,
      } as Record<string, unknown>);
    } else {
      // Non-element children (raw text / multiple nodes): render verbatim.
      control = children;
    }

    const messageSize = size ?? "md";

    return (
      <div
        ref={ref}
        // `data-disabled` lets descendant utilities (e.g. the label) react to
        // the disabled state without prop drilling.
        data-disabled={disabled || undefined}
        className={cn(fieldVariants({ orientation, size }), className)}
        {...rest}
      >
        {/* Label — `htmlFor` ties it to the control even when visually hidden. */}
        <label
          htmlFor={fieldId}
          className={cn(labelVariants({ size }), hideLabel && "sr-only")}
        >
          <span>{label}</span>
          {required ? (
            <span className="text-danger" aria-hidden="true">
              *
            </span>
          ) : null}
          {/* The asterisk is decorative; announce required-ness to SR users instead. */}
          {required ? <span className="sr-only">{`(${requiredLabel})`}</span> : null}
        </label>

        {/* Control column: in horizontal orientation the control + messages span
            the remaining 2 grid tracks, so they stay aligned under the control. */}
        <div className="flex min-w-0 flex-col gap-1.5 @md:col-span-2">
          {loading ? (
            <FieldSkeleton size={size ?? "md"} />
          ) : (
            control
          )}

          {/* Helper — persistent guidance; hidden once an error appears. */}
          {showHelper ? (
            <p id={helperId} className={cn(messageVariants({ tone: "muted", size: messageSize }))}>
              {helper}
            </p>
          ) : null}

          {/* Success — confirmation; mutually exclusive with error. role=status
              announces it politely without stealing focus. */}
          {hasSuccess ? (
            <p
              id={successId}
              role="status"
              className={cn(messageVariants({ tone: "success", size: messageSize }))}
            >
              <CheckCircle2
                aria-hidden="true"
                className={cn("mt-px shrink-0", messageSize === "lg" ? "size-4" : "size-3.5")}
              />
              <span>{success}</span>
            </p>
          ) : null}

          {/* Error — assertive so SR users hear it as soon as validation fails. */}
          {hasError ? (
            <p
              id={errorId}
              role="alert"
              aria-live="assertive"
              className={cn(messageVariants({ tone: "danger", size: messageSize }))}
            >
              <AlertCircle
                aria-hidden="true"
                className={cn("mt-px shrink-0", messageSize === "lg" ? "size-4" : "size-3.5")}
              />
              <span>{errorMessage}</span>
            </p>
          ) : null}
        </div>
      </div>
    );
  },
);

FormField.displayName = "FormField";

/* -------------------------------------------------------------------------------------------------
 * Skeleton
 * Shape-matched placeholder sized to the control heights used across the library
 * (sm/md/lg map to the same h-9/h-10/h-11 rhythm as Input/Button). Pulse respects
 * reduced-motion via motion-reduce.
 * -----------------------------------------------------------------------------------------------*/

const skeletonHeights: Record<NonNullable<FormFieldProps["size"]>, string> = {
  sm: "h-9",
  md: "h-10",
  lg: "h-11",
};

function FieldSkeleton({
  size,
}: {
  size: NonNullable<FormFieldProps["size"]>;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "w-full rounded-input bg-fg/10",
        "animate-pulse motion-reduce:animate-none",
        skeletonHeights[size],
      )}
    />
  );
}

export { FormField, fieldVariants, FieldSkeleton };