"use client";

import * as React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { cva, type VariantProps } from "class-variance-authority";
import { AlertCircle, Inbox } from "lucide-react";

import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------------------------------
 * Variant context
 * Lets <TabsTrigger> pick the matching active-indicator treatment without prop drilling.
 * -----------------------------------------------------------------------------------------------*/

type TabsVariant = "underline" | "pill" | "enclosed";
type TabsSize = "sm" | "md" | "lg";

interface TabsContextValue {
  variant: TabsVariant;
  size: TabsSize;
}

const TabsContext = React.createContext<TabsContextValue>({
  variant: "underline",
  size: "md",
});

/* -------------------------------------------------------------------------------------------------
 * Root
 * -----------------------------------------------------------------------------------------------*/

export interface TabsProps
  extends React.ComponentPropsWithoutRef<typeof TabsPrimitive.Root> {
  /** Visual treatment of the active indicator. @default \"underline\" */
  variant?: TabsVariant;
  /** Control density / target size. @default \"md\" */
  size?: TabsSize;
}

const Tabs = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Root>,
  TabsProps
>(({ className, variant = "underline", size = "md", ...props }, ref) => {
  const ctx = React.useMemo<TabsContextValue>(
    () => ({ variant, size }),
    [variant, size],
  );
  return (
    <TabsContext.Provider value={ctx}>
      <TabsPrimitive.Root
        ref={ref}
        className={cn("flex flex-col gap-4", className)}
        {...props}
      />
    </TabsContext.Provider>
  );
});
Tabs.displayName = TabsPrimitive.Root.displayName;

/* -------------------------------------------------------------------------------------------------
 * List
 * Scrollable on overflow; the inline-axis follows the Radix orientation.
 * -----------------------------------------------------------------------------------------------*/

const tabsListVariants = cva(
  "relative inline-flex items-center text-fg-muted data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch",
  {
    variants: {
      variant: {
        underline:
          "gap-1 overflow-x-auto border-b border-border data-[orientation=vertical]:border-b-0 data-[orientation=vertical]:border-r",
        pill: "gap-1 overflow-x-auto rounded-button bg-surface p-1",
        enclosed:
          "gap-1 overflow-x-auto border-b border-border data-[orientation=vertical]:border-b-0 data-[orientation=vertical]:border-r",
      },
    },
    defaultVariants: {
      variant: "underline",
    },
  },
);

export interface TabsListProps
  extends React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>,
    VariantProps<typeof tabsListVariants> {}

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  TabsListProps
>(({ className, variant, ...props }, ref) => {
  const ctx = React.useContext(TabsContext);
  const resolved = variant ?? ctx.variant;
  return (
    <TabsPrimitive.List
      ref={ref}
      className={cn(tabsListVariants({ variant: resolved }), className)}
      {...props}
    />
  );
});
TabsList.displayName = TabsPrimitive.List.displayName;

/* -------------------------------------------------------------------------------------------------
 * Trigger
 * Active indicator is rendered with token colors per variant. Full keyboard support
 * (arrows / home / end / typeahead) is provided by Radix Tabs.
 * Motion: token-driven transitions only; the generated prefers-reduced-motion media
 * query (and the explicit motion-reduce variant) disable it for reduced-motion users.
 * -----------------------------------------------------------------------------------------------*/

const tabsTriggerVariants = cva(
  cn(
    "relative inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-medium",
    "cursor-pointer select-none rounded-button outline-none",
    "transition-colors motion-reduce:transition-none",
    "text-fg-muted hover:text-fg",
    "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
    "disabled:pointer-events-none disabled:opacity-50",
    "data-[state=active]:text-fg",
  ),
  {
    variants: {
      variant: {
        // Bottom border indicator that overlaps the list's own border.
        underline: cn(
          "rounded-none border-b-2 border-transparent",
          "data-[state=active]:border-primary data-[state=active]:text-primary",
          "data-[orientation=vertical]:border-b-0 data-[orientation=vertical]:border-r-2",
          "data-[orientation=vertical]:-mr-px",
        ),
        // Filled pill indicator (active uses the bg token against the surface track).
        pill: cn(
          "data-[state=active]:bg-bg data-[state=active]:text-fg",
        ),
        // Folder-style enclosed tab that joins the content panel.
        enclosed: cn(
          "rounded-b-none border border-transparent -mb-px",
          "data-[state=active]:border-border data-[state=active]:border-b-bg",
          "data-[state=active]:bg-bg data-[state=active]:text-fg",
        ),
      },
      size: {
        // min-h keeps WCAG 2.2 target size >= 24px (md/lg reach the 44px touch target).
        sm: "min-h-9 px-3 text-xs",
        md: "min-h-11 px-4 text-sm",
        lg: "min-h-12 px-5 text-base",
      },
    },
    defaultVariants: {
      variant: "underline",
      size: "md",
    },
  },
);

export interface TabsTriggerProps
  extends React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>,
    VariantProps<typeof tabsTriggerVariants> {}

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  TabsTriggerProps
>(({ className, variant, size, ...props }, ref) => {
  const ctx = React.useContext(TabsContext);
  return (
    <TabsPrimitive.Trigger
      ref={ref}
      className={cn(
        tabsTriggerVariants({
          variant: variant ?? ctx.variant,
          size: size ?? ctx.size,
        }),
        className,
      )}
      {...props}
    />
  );
});
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

/* -------------------------------------------------------------------------------------------------
 * Content
 * Radix mounts/unmounts the active panel; we hide the inactive one. No off-system
 * animation plugin (animate-in/fade-in-0) is assumed.
 * -----------------------------------------------------------------------------------------------*/

export interface TabsContentProps
  extends React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content> {}

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  TabsContentProps
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      "text-fg outline-none",
      "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
      "data-[state=inactive]:hidden",
      className,
    )}
    {...props}
  />
));
TabsContent.displayName = TabsPrimitive.Content.displayName;

/* -------------------------------------------------------------------------------------------------
 * State helpers — loading (shape-matched skeleton), empty, and error.
 * These render inside <TabsContent> (or anywhere) so generated screens cover every state.
 * All user-facing copy is supplied via props for i18n.
 * -----------------------------------------------------------------------------------------------*/

export interface TabsListSkeletonProps
  extends React.HTMLAttributes<HTMLDivElement> {
  /** How many trigger placeholders to render. @default 3 */
  count?: number;
  /** Accessible status text announced while loading. */
  label?: string;
}

/** Shape-matched skeleton for the tab strip + a content block. */
const TabsSkeleton = React.forwardRef<HTMLDivElement, TabsListSkeletonProps>(
  ({ className, count = 3, label, ...props }, ref) => (
    <div
      ref={ref}
      role="status"
      aria-busy="true"
      aria-live="polite"
      className={cn("flex flex-col gap-4", className)}
      {...props}
    >
      <div className="inline-flex gap-1 border-b border-border pb-2">
        {Array.from({ length: Math.max(1, count) }).map((_, i) => (
          <div
            key={i}
            className="motion-safe:animate-pulse h-9 w-24 rounded-button bg-surface"
          />
        ))}
      </div>
      <div className="flex flex-col gap-3">
        <div className="motion-safe:animate-pulse h-4 w-3/4 rounded-input bg-surface" />
        <div className="motion-safe:animate-pulse h-4 w-full rounded-input bg-surface" />
        <div className="motion-safe:animate-pulse h-4 w-5/6 rounded-input bg-surface" />
      </div>
      {label ? <span className="sr-only">{label}</span> : null}
    </div>
  ),
);
TabsSkeleton.displayName = "TabsSkeleton";

export interface TabsEmptyStateProps
  extends React.HTMLAttributes<HTMLDivElement> {
  /** Short headline, e.g. \"No items yet\". */
  title: React.ReactNode;
  /** Supporting copy. */
  description?: React.ReactNode;
  /** Optional icon (defaults to an inbox glyph). Pass `null` to hide. */
  icon?: React.ReactNode;
  /** Optional primary action (e.g. a <Button>). */
  action?: React.ReactNode;
}

/** First-run / no-results message for a tab panel. */
const TabsEmptyState = React.forwardRef<HTMLDivElement, TabsEmptyStateProps>(
  ({ className, title, description, icon, action, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-card border border-dashed border-border bg-surface px-6 py-12 text-center",
        className,
      )}
      {...props}
    >
      {icon === null ? null : (
        <span className="text-fg-muted" aria-hidden="true">
          {icon ?? <Inbox className="size-8" strokeWidth={1.5} />}
        </span>
      )}
      <div className="flex flex-col gap-1">
        <p className="font-heading text-base font-semibold text-fg">{title}</p>
        {description ? (
          <p className="text-sm text-fg-muted">{description}</p>
        ) : null}
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  ),
);
TabsEmptyState.displayName = "TabsEmptyState";

export interface TabsErrorStateProps
  extends React.HTMLAttributes<HTMLDivElement> {
  /** Short headline, e.g. \"Couldn't load this tab\". */
  title: React.ReactNode;
  /** Supporting copy / guidance. */
  description?: React.ReactNode;
  /** Optional retry / recovery action (e.g. a <Button>). */
  action?: React.ReactNode;
}

/** Error message for a tab panel. Uses the danger token for the affordance. */
const TabsErrorState = React.forwardRef<HTMLDivElement, TabsErrorStateProps>(
  ({ className, title, description, action, ...props }, ref) => (
    <div
      ref={ref}
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-card border border-border bg-surface px-6 py-12 text-center",
        className,
      )}
      {...props}
    >
      <span className="text-danger" aria-hidden="true">
        <AlertCircle className="size-8" strokeWidth={1.5} />
      </span>
      <div className="flex flex-col gap-1">
        <p className="font-heading text-base font-semibold text-fg">{title}</p>
        {description ? (
          <p className="text-sm text-fg-muted">{description}</p>
        ) : null}
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  ),
);
TabsErrorState.displayName = "TabsErrorState";

export {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  TabsSkeleton,
  TabsEmptyState,
  TabsErrorState,
  tabsListVariants,
  tabsTriggerVariants,
};
