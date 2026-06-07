"use client";

import * as React from "react";
import * as ToastPrimitive from "@radix-ui/react-toast";
import { cva, type VariantProps } from "class-variance-authority";
import {
  CheckCircle2,
  Info,
  TriangleAlert,
  XCircle,
  X,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------------------------------
 * Provider / Viewport
 * `Provider` owns the swipe + auto-dismiss timing for everything beneath it. `Viewport` is the
 * fixed region toasts portal into. Radix wires the roles + `aria-atomic`, and derives `aria-live`
 * from each Toast.Root's `type` prop (we default Root to `type="background"` => `aria-live="polite"`
 * below, per spec). Here we only layer tokens + positioning on top.
 * -----------------------------------------------------------------------------------------------*/

const ToastProvider = ToastPrimitive.Provider;

const ToastViewport = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Viewport>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Viewport>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Viewport
    ref={ref}
    className={cn(
      // Stack bottom-right on wide containers, full-width top on small screens.
      "fixed top-0 z-50 flex max-h-screen w-full flex-col gap-2 p-4",
      "sm:bottom-0 sm:right-0 sm:top-auto sm:w-auto sm:max-w-sm sm:flex-col",
      "outline-none",
      className,
    )}
    {...props}
  />
));
ToastViewport.displayName = ToastPrimitive.Viewport.displayName;

/* -------------------------------------------------------------------------------------------------
 * Root variants
 * One accent per status, mapped to semantic tokens (success/danger/warning/primary) so dark mode
 * and theming flow through automatically — no hardcoded colors. The left border + tinted icon
 * carry the status; the surface stays neutral for legible body copy.
 * -----------------------------------------------------------------------------------------------*/

const toastVariants = cva(
  cn(
    "group pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden",
    "border border-border border-l-4 bg-surface p-4 pr-8 text-fg shadow-lg rounded-card",
    // Enter / swipe / exit motion, gated behind motion-safe for reduced-motion users.
    "data-[state=open]:animate-in data-[state=closed]:animate-out",
    "data-[swipe=move]:transition-none",
    "data-[swipe=cancel]:translate-x-0",
    "motion-safe:data-[state=open]:slide-in-from-top-full motion-safe:sm:data-[state=open]:slide-in-from-bottom-full",
    "motion-safe:data-[state=closed]:fade-out-0 motion-safe:data-[state=closed]:slide-out-to-right-full",
    "motion-safe:data-[swipe=end]:animate-out motion-safe:data-[swipe=end]:slide-out-to-right-full",
    "motion-safe:duration-(--motion-duration-base)",
  ),
  {
    variants: {
      variant: {
        info: "border-l-primary",
        success: "border-l-success",
        error: "border-l-danger",
        warning: "border-l-warning",
      },
    },
    defaultVariants: {
      variant: "info",
    },
  },
);

// Icon + its tint per variant. Centralised so the Root, fallback icon, and stories agree.
const variantIcons: Record<
  NonNullable<VariantProps<typeof toastVariants>["variant"]>,
  { Icon: LucideIcon; className: string }
> = {
  info: { Icon: Info, className: "text-primary" },
  success: { Icon: CheckCircle2, className: "text-success" },
  error: { Icon: XCircle, className: "text-danger" },
  warning: { Icon: TriangleAlert, className: "text-warning" },
};

/* -------------------------------------------------------------------------------------------------
 * Root
 * Renders the status icon, then a content column for Title/Description/Action provided as children.
 * `hideIcon` opts out; `icon` overrides the default lucide glyph. No raw text lives here — copy is
 * supplied by the consumer via the Title/Description children, keeping it i18n-ready.
 *
 * We default Radix's `type` to "background" so the announcement is `aria-live="polite"` (spec).
 * Consumers can pass `type="foreground"` for urgent errors to get `aria-live="assertive"`.
 * -----------------------------------------------------------------------------------------------*/

export interface ToastProps
  extends React.ComponentPropsWithoutRef<typeof ToastPrimitive.Root>,
    VariantProps<typeof toastVariants> {
  /** Replace the default status glyph. */
  icon?: React.ReactNode;
  /** Hide the leading status icon entirely. */
  hideIcon?: boolean;
}

const Toast = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Root>,
  ToastProps
>(
  (
    { className, variant, icon, hideIcon = false, type = "background", children, ...props },
    ref,
  ) => {
    const { Icon, className: iconClassName } = variantIcons[variant ?? "info"];
    return (
      <ToastPrimitive.Root
        ref={ref}
        type={type}
        className={cn(toastVariants({ variant }), className)}
        {...props}
      >
        {!hideIcon ? (
          <span className={cn("mt-0.5 shrink-0", iconClassName)} aria-hidden="true">
            {icon ?? <Icon className="size-5" />}
          </span>
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col gap-1">{children}</div>
      </ToastPrimitive.Root>
    );
  },
);
Toast.displayName = ToastPrimitive.Root.displayName;

/* -------------------------------------------------------------------------------------------------
 * Title / Description
 * Thin token-styled wrappers over the Radix primitives so the aria-labelledby / aria-describedby
 * wiring Radix manages stays intact.
 * -----------------------------------------------------------------------------------------------*/

const ToastTitle = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Title>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Title
    ref={ref}
    className={cn("font-heading text-sm font-semibold leading-none tracking-tight text-fg", className)}
    {...props}
  />
));
ToastTitle.displayName = ToastPrimitive.Title.displayName;

const ToastDescription = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Description>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Description
    ref={ref}
    className={cn("text-sm leading-snug text-fg-muted", className)}
    {...props}
  />
));
ToastDescription.displayName = ToastPrimitive.Description.displayName;

/* -------------------------------------------------------------------------------------------------
 * Action
 * Inline button that resolves the toast (e.g. "Undo"). `altText` is required by Radix so assistive
 * tech can offer an equivalent — surface it as a typed prop.
 * -----------------------------------------------------------------------------------------------*/

const ToastAction = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Action>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Action>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Action
    ref={ref}
    className={cn(
      "mt-1 inline-flex h-8 shrink-0 items-center justify-center self-start",
      "border border-border bg-bg px-3 text-xs font-medium text-fg rounded-button",
      "cursor-pointer transition-colors hover:bg-surface motion-safe:duration-(--motion-duration-fast)",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      "disabled:pointer-events-none disabled:opacity-50",
      className,
    )}
    {...props}
  />
));
ToastAction.displayName = ToastPrimitive.Action.displayName;

/* -------------------------------------------------------------------------------------------------
 * Close
 * Icon-only dismiss in the top-right. Carries an `aria-label` (i18n-ready via `label`) since it
 * has no text. Touch target is 24px square (WCAG 2.2 minimum) with a comfortable hit area.
 * -----------------------------------------------------------------------------------------------*/

export interface ToastCloseProps
  extends React.ComponentPropsWithoutRef<typeof ToastPrimitive.Close> {
  /** Accessible label for the icon-only close button. Pass a translated string for i18n. */
  label?: string;
}

const ToastClose = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Close>,
  ToastCloseProps
>(({ className, label = "Dismiss notification", ...props }, ref) => (
  <ToastPrimitive.Close
    ref={ref}
    aria-label={label}
    toast-close=""
    className={cn(
      "absolute right-1.5 top-1.5 inline-flex size-6 items-center justify-center",
      "text-fg-muted opacity-0 transition-opacity rounded-button",
      "cursor-pointer hover:text-fg group-hover:opacity-100 focus-visible:opacity-100",
      "motion-safe:duration-(--motion-duration-fast)",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      className,
    )}
    {...props}
  >
    <X className="size-4" aria-hidden="true" />
  </ToastPrimitive.Close>
));
ToastClose.displayName = ToastPrimitive.Close.displayName;

/* -------------------------------------------------------------------------------------------------
 * useToast hook
 * Headless imperative API over the declarative primitives. Holds a queue of toast descriptors in
 * state; `toast(...)` enqueues, `dismiss(id?)` flips one (or all) to closed, and Radix runs the
 * exit animation before the node is removed. Pair with <ToastContextProvider /> below.
 * -----------------------------------------------------------------------------------------------*/

export type ToastVariant = NonNullable<VariantProps<typeof toastVariants>["variant"]>;

export interface ToastActionDescriptor {
  /** Visible label rendered inside the action button. */
  label: React.ReactNode;
  /** Equivalent text exposed to assistive tech (required by Radix). */
  altText: string;
  onClick?: () => void;
}

export interface ToastOptions {
  title?: React.ReactNode;
  description?: React.ReactNode;
  variant?: ToastVariant;
  /** ms before auto-dismiss. Pass `Infinity` to require manual dismissal. */
  duration?: number;
  action?: ToastActionDescriptor;
  /** Override the leading icon. */
  icon?: React.ReactNode;
  /** Hide the leading status icon. */
  hideIcon?: boolean;
  /** Accessible label for the close button (i18n). */
  closeLabel?: string;
}

interface ToasterToast extends ToastOptions {
  id: string;
  open: boolean;
}

type ToastInput = ToastOptions | string;

interface ToastContextValue {
  toasts: ToasterToast[];
  toast: (options: ToastInput) => string;
  dismiss: (id?: string) => void;
  remove: (id: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

let idCounter = 0;
const nextId = () => `toast-${++idCounter}`;

export interface ToastContextProviderProps {
  children: React.ReactNode;
  /** Default auto-dismiss duration (ms) applied when a toast omits its own. */
  duration?: number;
  /** Forwarded to the Radix swipe gesture. */
  swipeDirection?: React.ComponentPropsWithoutRef<typeof ToastPrimitive.Provider>["swipeDirection"];
  /** Accessible region label announced by screen readers (i18n). */
  label?: string;
}

/**
 * Wrap the app once. Provides the imperative `useToast()` API and renders the viewport.
 */
function ToastContextProvider({
  children,
  duration = 5000,
  swipeDirection = "right",
  label = "Notifications",
}: ToastContextProviderProps) {
  const [toasts, setToasts] = React.useState<ToasterToast[]>([]);

  const remove = React.useCallback((id: string) => {
    setToasts((current) => current.filter((t) => t.id !== id));
  }, []);

  const dismiss = React.useCallback((id?: string) => {
    setToasts((current) =>
      current.map((t) => (id == null || t.id === id ? { ...t, open: false } : t)),
    );
  }, []);

  const toast = React.useCallback((options: ToastInput) => {
    const id = nextId();
    const normalized: ToastOptions =
      typeof options === "string" ? { title: options } : options;
    setToasts((current) => [...current, { ...normalized, id, open: true }]);
    return id;
  }, []);

  const value = React.useMemo<ToastContextValue>(
    () => ({ toasts, toast, dismiss, remove }),
    [toasts, toast, dismiss, remove],
  );

  return (
    <ToastContext.Provider value={value}>
      <ToastProvider duration={duration} swipeDirection={swipeDirection} label={label}>
        {children}
        {toasts.map(({ id, title, description, action, open, closeLabel, ...rest }) => (
          <Toast
            key={id}
            open={open}
            onOpenChange={(isOpen) => {
              // Radix fires this at the start of dismissal; flip to closed so the exit
              // animation plays, then unmount once Radix reports the element removed.
              if (!isOpen) {
                dismiss(id);
              }
            }}
            onAnimationEnd={() => {
              if (!open) {
                remove(id);
              }
            }}
            {...rest}
          >
            {title ? <ToastTitle>{title}</ToastTitle> : null}
            {description ? <ToastDescription>{description}</ToastDescription> : null}
            {action ? (
              <ToastAction altText={action.altText} onClick={action.onClick}>
                {action.label}
              </ToastAction>
            ) : null}
            <ToastClose label={closeLabel} />
          </Toast>
        ))}
        <ToastViewport />
      </ToastProvider>
    </ToastContext.Provider>
  );
}

/**
 * Imperative toast API. Must be called inside a `<ToastContextProvider>`.
 *
 * @example
 * const { toast } = useToast();
 * toast({ variant: "success", title: t("saved"), description: t("changesStored") });
 */
function useToast(): ToastContextValue {
  const context = React.useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a <ToastContextProvider>.");
  }
  return context;
}

export {
  ToastProvider,
  ToastViewport,
  Toast,
  ToastTitle,
  ToastDescription,
  ToastAction,
  ToastClose,
  ToastContextProvider,
  useToast,
  toastVariants,
};
