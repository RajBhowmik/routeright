"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";

import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------------------------------
 * AppShell — the authenticated application frame for screens in generated apps.
 *
 * Anatomy:
 *   ┌───────────────────────────────────────────────────────────┐
 *   │ [skip-link → main]                                          │
 *   │ ┌──────────┐ ┌──────────────────────────────────────────┐  │
 *   │ │          │ │ TopNav: [menu] title … actions  user-menu │  │  ← <header> landmark
 *   │ │ Sidebar  │ ├──────────────────────────────────────────┤  │
 *   │ │ <nav>    │ │                                          │  │
 *   │ │  nav     │ │   main (@container content area)         │  │  ← <main id="…">
 *   │ │  items   │ │                                          │  │
 *   │ │  footer  │ │                                          │  │
 *   │ └──────────┘ └──────────────────────────────────────────┘  │
 *   └───────────────────────────────────────────────────────────┘
 *
 * Responsive:
 *   - ≥ md: a persistent, collapsible Sidebar sits beside the content. The collapse toggle
 *     shrinks it to an icon rail (width driven by a token-spacing class, never one-off px).
 *   - < md: the Sidebar is hidden and instead opens as a Radix Dialog drawer from the left.
 *     Radix gives us the focus trap, ESC-to-close, scroll lock, and aria wiring for free.
 *
 * Tokens are law: every color/radius/type value resolves to a semantic utility backed by the
 * generated tailwind/theme.css + src/styles/tokens.css, so dark mode (via [data-theme]) and
 * per-product theming "just work". No raw hex, no arbitrary values, no one-off px. Motion is
 * driven by the --motion-* duration tokens and respects prefers-reduced-motion. All user-facing
 * copy arrives via props for i18n.
 *
 * Content area is @container so children adapt to the (sidebar-narrowed) main width, not just
 * the viewport.
 * -----------------------------------------------------------------------------------------------*/

/* ── Nav model ───────────────────────────────────────────────────────────── */

export interface AppShellNavItem {
  /** Stable key for React lists and active matching. */
  key: string;
  /** Visible label. Supply a translated string for i18n. */
  label: React.ReactNode;
  /** Optional leading icon (lucide-react node). Decorative; hidden from a11y tree. */
  icon?: React.ReactNode;
  /** Destination href. Rendered as an <a> unless `onSelect`/`asChild` is used. */
  href?: string;
  /** Click handler (e.g. for client-side routing). Receives the item. */
  onSelect?: (item: AppShellNavItem) => void;
  /**
   * Render the link via Radix `Slot` instead of an `<a>`, so router `<Link>` components
   * can be passed as the single child while keeping nav-item styling and active state.
   * The shell still renders the icon/label/badge content into the slotted element, so the
   * collapsed-rail behaviour (sr-only label, centred icon, tooltip) is preserved.
   */
  asChild?: boolean;
  /** Child element used when `asChild` is true (e.g. a framework Link). */
  children?: React.ReactNode;
  /** Optional trailing content such as a count badge. Pass a node. */
  badge?: React.ReactNode;
  /** Disable the item (non-interactive, dimmed, removed from tab order). */
  disabled?: boolean;
}

/** A labelled group of nav items, rendered with an optional section heading. */
export interface AppShellNavSection {
  /** Stable key for the section. */
  key: string;
  /** Optional section heading (hidden in the collapsed rail, kept for screen readers). */
  label?: React.ReactNode;
  items: AppShellNavItem[];
}

/* ── Variants ─────────────────────────────────────────────────────────────── */

const sidebarVariants = cva(
  // Persistent (≥ md) sidebar column. Width animates between expanded and collapsed rail.
  // Hidden below md — the drawer takes over there.
  [
    "hidden md:flex md:shrink-0 md:flex-col",
    "border-r border-border bg-surface",
    "transition-[width] duration-[--motion-base] [transition-timing-function:var(--ease-standard)]",
    "motion-reduce:transition-none",
  ].join(" "),
  {
    variants: {
      collapsed: {
        // Named width scale steps (Tailwind spacing tokens), never one-off px.
        false: "md:w-64",
        true: "md:w-16",
      },
    },
    defaultVariants: {
      collapsed: false,
    },
  },
);

const navItemVariants = cva(
  [
    "group/navitem relative flex items-center gap-3 rounded-button",
    // min-h-11 keeps the WCAG 2.2 touch target (44px) on every item.
    "min-h-11 px-3 text-sm font-medium",
    "cursor-pointer transition-colors duration-[--motion-fast] [transition-timing-function:var(--ease-standard)]",
    "motion-reduce:transition-none",
    "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
    "[&_svg]:size-5 [&_svg]:shrink-0",
  ].join(" "),
  {
    variants: {
      active: {
        true: "bg-primary/10 text-primary",
        false: "text-fg-muted hover:bg-fg/5 hover:text-fg active:bg-fg/10",
      },
      disabled: {
        true: "pointer-events-none opacity-50",
        false: "",
      },
    },
    defaultVariants: {
      active: false,
      disabled: false,
    },
  },
);

/* ── Props ───────────────────────────────────────────────────────────────── */

export interface AppShellProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  /**
   * Navigation, either as flat items or labelled sections. Sections render headings that hide
   * in the collapsed rail (kept for assistive tech). Required — the shell exists to host nav.
   */
  nav: AppShellNavItem[] | AppShellNavSection[];
  /** Key of the currently active nav item. Drives `aria-current="page"` and active styling. */
  activeKey?: string;
  /**
   * Brand/logo region at the top of the sidebar. In the collapsed rail the brand mark stays
   * visible; any element you tag with `data-brand-label` (e.g. a wordmark) is hidden there
   * (kept for assistive tech).
   */
  brand?: React.ReactNode;
  /** Optional content pinned to the bottom of the sidebar (e.g. plan badge, help link). */
  sidebarFooter?: React.ReactNode;

  /** TopNav title slot — typically the current page name. Rendered inside the `<header>`. */
  title?: React.ReactNode;
  /** TopNav right-aligned actions slot (search, notifications, primary action). */
  actions?: React.ReactNode;
  /** TopNav user-menu slot — pass an avatar button / dropdown trigger. */
  userMenu?: React.ReactNode;

  /** Main content. Rendered inside the `<main>` landmark, in an @container wrapper. */
  children?: React.ReactNode;

  /** Controlled collapsed state of the desktop sidebar. */
  collapsed?: boolean;
  /** Default collapsed state when uncontrolled. @default false */
  defaultCollapsed?: boolean;
  /** Called when the user toggles the desktop sidebar collapse. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Hide the desktop collapse toggle entirely (sidebar stays expanded). @default true */
  collapsible?: boolean;

  /** Controlled open state of the mobile drawer. */
  mobileOpen?: boolean;
  /** Called when the mobile drawer open state changes. */
  onMobileOpenChange?: (open: boolean) => void;

  /**
   * Loading state — swaps the TopNav title/actions and the sidebar nav for shape-matched
   * skeletons while the app boots. The content area renders its own loading UI. @default false
   */
  loading?: boolean;

  /* i18n-ready accessible strings — every user-facing label is overridable. */
  /** Accessible name for the whole application region (the shell root). @default "Application" */
  appLabel?: string;
  /** Accessible name for the primary navigation. @default "Primary" */
  navLabel?: string;
  /** Skip-link text. @default "Skip to main content" */
  skipToContentLabel?: string;
  /** aria-label for the mobile menu (open drawer) button. @default "Open navigation menu" */
  openMenuLabel?: string;
  /** aria-label for the drawer close button. @default "Close navigation menu" */
  closeMenuLabel?: string;
  /** aria-label for the desktop collapse toggle when expanded. @default "Collapse sidebar" */
  collapseLabel?: string;
  /** aria-label for the desktop collapse toggle when collapsed. @default "Expand sidebar" */
  expandLabel?: string;
  /** Accessible title for the mobile drawer dialog. @default navLabel */
  drawerTitle?: string;
  /** Visually-hidden status text announced while `loading`. @default "Loading" */
  loadingLabel?: string;
}

/* ── Helpers ─────────────────────────────────────────────────────────────── */

function isSectioned(
  nav: AppShellNavItem[] | AppShellNavSection[],
): nav is AppShellNavSection[] {
  return nav.length > 0 && (nav[0] as AppShellNavSection).items !== undefined;
}

function toSections(
  nav: AppShellNavItem[] | AppShellNavSection[],
): AppShellNavSection[] {
  if (isSectioned(nav)) return nav;
  return [{ key: "__root", items: nav as AppShellNavItem[] }];
}

/* ── Nav item ────────────────────────────────────────────────────────────── */

interface NavItemProps {
  item: AppShellNavItem;
  active: boolean;
  /** When true (collapsed rail) the label is visually hidden but kept for AT and tooltip. */
  iconOnly: boolean;
  onNavigate?: () => void;
}

const NavItem = React.forwardRef<HTMLElement, NavItemProps>(
  ({ item, active, iconOnly, onNavigate }, ref) => {
    const handleSelect = (event: React.MouseEvent) => {
      if (item.disabled) {
        event.preventDefault();
        return;
      }
      item.onSelect?.(item);
      onNavigate?.();
    };

    const content = (
      <>
        {item.icon != null ? (
          <span className="contents" aria-hidden="true">
            {item.icon}
          </span>
        ) : null}
        {/* Label collapses to sr-only in the icon rail; title attr gives a native tooltip. */}
        <span className={cn("min-w-0 flex-1 truncate", iconOnly && "sr-only")}>
          {item.label}
        </span>
        {item.badge != null && !iconOnly ? (
          <span className="ml-auto shrink-0 text-xs text-fg-muted">{item.badge}</span>
        ) : null}
      </>
    );

    const className = cn(
      navItemVariants({ active, disabled: !!item.disabled }),
      iconOnly && "justify-center px-0",
    );

    const sharedProps = {
      className,
      "aria-current": active ? ("page" as const) : undefined,
      "aria-disabled": item.disabled || undefined,
      // Remove disabled items from the tab order across every render path
      // (Slot/link/button), so keyboard users can't focus or activate them.
      tabIndex: item.disabled ? -1 : undefined,
      title: iconOnly && typeof item.label === "string" ? item.label : undefined,
      onClick: handleSelect,
    };

    // Polymorphic: framework <Link> via Slot, plain <a>, or a <button> fallback.
    // The slotted child still receives the icon/label/badge content, so collapsed-rail
    // styling and the active state stay identical to the <a>/<button> paths.
    if (item.asChild) {
      return (
        <Slot ref={ref as React.Ref<HTMLElement>} {...sharedProps}>
          {React.isValidElement(item.children)
            ? React.cloneElement(item.children, undefined, content)
            : item.children}
        </Slot>
      );
    }
    if (item.href) {
      return (
        <a
          ref={ref as React.Ref<HTMLAnchorElement>}
          href={item.disabled ? undefined : item.href}
          {...sharedProps}
        >
          {content}
        </a>
      );
    }
    return (
      <button
        ref={ref as React.Ref<HTMLButtonElement>}
        type="button"
        disabled={item.disabled}
        {...sharedProps}
      >
        {content}
      </button>
    );
  },
);
NavItem.displayName = "AppShellNavItem";

/* ── Nav (shared between desktop sidebar and mobile drawer) ──────────────── */

function AppShellNav({
  sections,
  activeKey,
  iconOnly,
  onNavigate,
}: {
  sections: AppShellNavSection[];
  activeKey?: string;
  iconOnly: boolean;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-3">
      {sections.map((section) => (
        <div key={section.key} className="flex flex-col gap-1">
          {section.label != null ? (
            <p
              className={cn(
                "px-3 text-xs font-semibold uppercase tracking-wide text-fg-muted",
                // Heading is meaningless in the icon rail; hide visually, keep for AT.
                iconOnly && "sr-only",
              )}
            >
              {section.label}
            </p>
          ) : null}
          {section.items.map((item) => (
            <NavItem
              key={item.key}
              item={item}
              active={item.key === activeKey}
              iconOnly={iconOnly}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

/* ── Nav skeleton (shape-matched to the resolved nav) ────────────────────── */

function NavSkeleton({
  rows = 6,
  iconOnly,
  label,
}: {
  rows?: number;
  iconOnly: boolean;
  label: string;
}) {
  return (
    <div
      className="flex flex-1 flex-col gap-1 overflow-hidden p-3"
      role="status"
      aria-label={label}
      aria-busy="true"
    >
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex min-h-11 items-center gap-3 px-3">
          <div className="size-5 shrink-0 rounded-input bg-bg motion-safe:animate-pulse" />
          {!iconOnly ? (
            <div
              className={cn(
                "h-4 rounded-input bg-bg motion-safe:animate-pulse",
                i % 3 === 0 ? "w-24" : i % 3 === 1 ? "w-32" : "w-20",
              )}
            />
          ) : null}
        </div>
      ))}
    </div>
  );
}

/* ── Brand row ───────────────────────────────────────────────────────────── */

function BrandRow({
  brand,
  iconOnly,
  trailing,
}: {
  brand?: React.ReactNode;
  iconOnly: boolean;
  trailing?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex min-h-16 shrink-0 items-center gap-2 border-b border-border px-3",
        iconOnly && "justify-center",
      )}
    >
      {brand != null ? (
        <div
          className={cn(
            "flex min-w-0 items-center gap-2",
            // In the rail, hide any wordmark element the consumer tagged.
            iconOnly && "[&_[data-brand-label]]:sr-only",
          )}
        >
          {brand}
        </div>
      ) : null}
      {trailing != null && !iconOnly ? (
        <div className="ml-auto shrink-0">{trailing}</div>
      ) : null}
    </div>
  );
}

/* ── TopNav ──────────────────────────────────────────────────────────────── */

function TopNav({
  title,
  actions,
  userMenu,
  loading,
  loadingLabel,
  openMenuLabel,
  onOpenMobile,
}: {
  title?: React.ReactNode;
  actions?: React.ReactNode;
  userMenu?: React.ReactNode;
  loading: boolean;
  loadingLabel: string;
  openMenuLabel: string;
  onOpenMobile: () => void;
}) {
  return (
    <header className="sticky top-0 z-20 flex min-h-16 shrink-0 items-center gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-surface/80">
      {/* Mobile drawer trigger — only below md, where the persistent sidebar is hidden. */}
      <button
        type="button"
        onClick={onOpenMobile}
        aria-label={openMenuLabel}
        className={cn(
          "inline-flex size-11 shrink-0 items-center justify-center rounded-button md:hidden",
          "text-fg-muted transition-colors duration-[--motion-fast] [transition-timing-function:var(--ease-standard)] motion-reduce:transition-none",
          "cursor-pointer hover:bg-fg/5 hover:text-fg active:bg-fg/10",
          "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
        )}
      >
        <Menu className="size-5" aria-hidden="true" />
      </button>

      {/* Title slot */}
      <div className="flex min-w-0 flex-1 items-center">
        {loading ? (
          <div
            className="h-6 w-40 max-w-full rounded-input bg-bg motion-safe:animate-pulse"
            role="status"
            aria-label={loadingLabel}
            aria-busy="true"
          />
        ) : typeof title === "string" ? (
          <h1 className="min-w-0 truncate font-heading text-lg font-semibold tracking-tight text-fg">
            {title}
          </h1>
        ) : (
          <div className="min-w-0">{title}</div>
        )}
      </div>

      {/* Actions slot */}
      {loading ? (
        <div className="flex shrink-0 items-center gap-2" aria-hidden="true">
          <div className="size-11 rounded-button bg-bg motion-safe:animate-pulse" />
          <div className="size-11 rounded-full bg-bg motion-safe:animate-pulse" />
        </div>
      ) : (
        <>
          {actions != null ? (
            <div className="flex shrink-0 items-center gap-2">{actions}</div>
          ) : null}
          {userMenu != null ? (
            <div className="shrink-0">{userMenu}</div>
          ) : null}
        </>
      )}
    </header>
  );
}

/* ── AppShell ────────────────────────────────────────────────────────────── */

const AppShell = React.forwardRef<HTMLDivElement, AppShellProps>(
  (
    {
      className,
      nav,
      activeKey,
      brand,
      sidebarFooter,
      title,
      actions,
      userMenu,
      children,
      collapsed: collapsedProp,
      defaultCollapsed = false,
      onCollapsedChange,
      collapsible = true,
      mobileOpen: mobileOpenProp,
      onMobileOpenChange,
      loading = false,
      appLabel = "Application",
      navLabel = "Primary",
      skipToContentLabel = "Skip to main content",
      openMenuLabel = "Open navigation menu",
      closeMenuLabel = "Close navigation menu",
      collapseLabel = "Collapse sidebar",
      expandLabel = "Expand sidebar",
      drawerTitle,
      loadingLabel = "Loading",
      ...props
    },
    ref,
  ) => {
    // React 18's useId() yields colon-bearing values (":r0:"). Those are legal HTML ids and
    // work for native fragment navigation, but they throw when fed to document.querySelector
    // ("#:r0:" is an invalid selector), which smooth-scroll and router-hash helpers use.
    // Strip the colons so the skip-link target is a CSS-selector-safe id everywhere.
    const rawId = React.useId();
    const mainId = `main-${rawId.replace(/:/g, "")}`;
    const sections = React.useMemo(() => toSections(nav), [nav]);

    // Controlled / uncontrolled collapse.
    const [collapsedState, setCollapsedState] = React.useState(defaultCollapsed);
    const isCollapsedControlled = collapsedProp !== undefined;
    const collapsed = isCollapsedControlled ? collapsedProp : collapsedState;
    const setCollapsed = (next: boolean) => {
      if (!isCollapsedControlled) setCollapsedState(next);
      onCollapsedChange?.(next);
    };

    // Controlled / uncontrolled mobile drawer.
    const [mobileOpenState, setMobileOpenState] = React.useState(false);
    const isMobileControlled = mobileOpenProp !== undefined;
    const mobileOpen = isMobileControlled ? mobileOpenProp : mobileOpenState;
    const setMobileOpen = (next: boolean) => {
      if (!isMobileControlled) setMobileOpenState(next);
      onMobileOpenChange?.(next);
    };

    const iconOnly = collapsed; // desktop rail mode
    const resolvedDrawerTitle = drawerTitle ?? navLabel;

    return (
      <div
        ref={ref}
        // The shell root is the labelled "application region" (see appLabel).
        aria-label={appLabel}
        className={cn("flex min-h-dvh w-full bg-bg text-fg", className)}
        {...props}
      >
        {/* Skip link — first focusable element; jumps straight to <main>. */}
        <a
          href={`#${mainId}`}
          className={cn(
            "sr-only z-50 rounded-button bg-primary px-4 py-2 text-sm font-medium text-primary-fg shadow-sm",
            "focus-visible:not-sr-only focus-visible:fixed focus-visible:left-4 focus-visible:top-4",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
          )}
        >
          {skipToContentLabel}
        </a>

        {/* ── Desktop Sidebar (≥ md) ─────────────────────────────────────── */}
        <aside className={cn(sidebarVariants({ collapsed }))}>
          <BrandRow
            brand={brand}
            iconOnly={iconOnly}
            trailing={
              collapsible ? (
                <button
                  type="button"
                  onClick={() => setCollapsed(!collapsed)}
                  aria-label={collapsed ? expandLabel : collapseLabel}
                  aria-expanded={!collapsed}
                  className={cn(
                    "inline-flex size-9 items-center justify-center rounded-button",
                    "text-fg-muted transition-colors duration-[--motion-fast] [transition-timing-function:var(--ease-standard)] motion-reduce:transition-none",
                    "cursor-pointer hover:bg-fg/5 hover:text-fg active:bg-fg/10",
                    "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
                  )}
                >
                  <PanelLeftClose className="size-5" aria-hidden="true" />
                </button>
              ) : null
            }
          />

          <nav aria-label={navLabel} className="flex flex-1 flex-col overflow-hidden">
            {loading ? (
              <NavSkeleton iconOnly={iconOnly} label={loadingLabel} />
            ) : (
              <AppShellNav sections={sections} activeKey={activeKey} iconOnly={iconOnly} />
            )}
          </nav>

          {/* Collapsed rail keeps an expand affordance at the foot since the header toggle hides. */}
          {collapsible && collapsed ? (
            <div className="flex shrink-0 justify-center border-t border-border p-3">
              <button
                type="button"
                onClick={() => setCollapsed(false)}
                aria-label={expandLabel}
                aria-expanded={false}
                className={cn(
                  "inline-flex size-9 items-center justify-center rounded-button",
                  "text-fg-muted transition-colors duration-[--motion-fast] [transition-timing-function:var(--ease-standard)] motion-reduce:transition-none",
                  "cursor-pointer hover:bg-fg/5 hover:text-fg active:bg-fg/10",
                  "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
                )}
              >
                <PanelLeftOpen className="size-5" aria-hidden="true" />
              </button>
            </div>
          ) : sidebarFooter != null && !collapsed && !loading ? (
            <div className="shrink-0 border-t border-border p-3">{sidebarFooter}</div>
          ) : null}
        </aside>

        {/* ── Mobile Drawer (< md) — Radix Dialog ────────────────────────── */}
        <DialogPrimitive.Root open={mobileOpen} onOpenChange={setMobileOpen}>
          <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay
              className={cn(
                "fixed inset-0 z-40 bg-fg/50 backdrop-blur-sm md:hidden",
                "data-[state=open]:animate-in data-[state=closed]:animate-out",
                "motion-safe:data-[state=closed]:fade-out-0 motion-safe:data-[state=open]:fade-in-0",
                "motion-safe:duration-[--motion-fast]",
              )}
            />
            <DialogPrimitive.Content
              aria-label={resolvedDrawerTitle}
              className={cn(
                "fixed inset-y-0 left-0 z-50 flex w-4/5 max-w-xs flex-col md:hidden",
                "border-r border-border bg-surface shadow-lg focus:outline-none",
                "data-[state=open]:animate-in data-[state=closed]:animate-out",
                "motion-safe:data-[state=closed]:slide-out-to-left motion-safe:data-[state=open]:slide-in-from-left",
                "motion-safe:duration-[--motion-base]",
              )}
            >
              {/* Radix requires an accessible title; keep it visually hidden. */}
              <DialogPrimitive.Title className="sr-only">
                {resolvedDrawerTitle}
              </DialogPrimitive.Title>

              <div className="flex min-h-16 shrink-0 items-center gap-2 border-b border-border px-3">
                <div className="flex min-w-0 flex-1 items-center gap-2">{brand}</div>
                <DialogPrimitive.Close
                  aria-label={closeMenuLabel}
                  className={cn(
                    "inline-flex size-11 shrink-0 items-center justify-center rounded-button",
                    "text-fg-muted transition-colors duration-[--motion-fast] [transition-timing-function:var(--ease-standard)] motion-reduce:transition-none",
                    "cursor-pointer hover:bg-fg/5 hover:text-fg active:bg-fg/10",
                    "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
                  )}
                >
                  <X className="size-5" aria-hidden="true" />
                </DialogPrimitive.Close>
              </div>

              <nav aria-label={navLabel} className="flex flex-1 flex-col overflow-hidden">
                {loading ? (
                  <NavSkeleton iconOnly={false} label={loadingLabel} />
                ) : (
                  <AppShellNav
                    sections={sections}
                    activeKey={activeKey}
                    iconOnly={false}
                    // Selecting an item in the drawer should dismiss it.
                    onNavigate={() => setMobileOpen(false)}
                  />
                )}
              </nav>

              {sidebarFooter != null && !loading ? (
                <div className="shrink-0 border-t border-border p-3">{sidebarFooter}</div>
              ) : null}
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        </DialogPrimitive.Root>

        {/* ── Right column: TopNav + main ────────────────────────────────── */}
        <div className="flex min-w-0 flex-1 flex-col">
          <TopNav
            title={title}
            actions={actions}
            userMenu={userMenu}
            loading={loading}
            loadingLabel={loadingLabel}
            openMenuLabel={openMenuLabel}
            onOpenMobile={() => setMobileOpen(true)}
          />

          {/* Content area is its own @container so children respond to main width. */}
          <main
            id={mainId}
            tabIndex={-1}
            className="@container/main min-w-0 flex-1 overflow-y-auto p-4 outline-none focus-visible:outline-none md:p-6"
          >
            {children}
          </main>
        </div>
      </div>
    );
  },
);

AppShell.displayName = "AppShell";

export { AppShell, sidebarVariants, navItemVariants };
