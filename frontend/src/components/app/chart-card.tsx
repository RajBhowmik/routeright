"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { AlertCircle, BarChart3, Table2, X } from "lucide-react";

import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------------------------------
 * ChartCard — the standard surface for a single chart/visualization in generated apps.
 *
 * Anatomy (top → bottom):
 *   [ <h_> title + (optional) actions slot ]
 *   [ description                          ]
 *   [ responsive chart region  (figure)    ]   ← chart children, given a fixed aspect/height
 *   [ data-table fallback (toggle reveals) ]   ← accessible <table> alternative to the visual
 *   [ footer slot                          ]
 *
 * Why a data-table fallback: charts are notoriously hard for assistive tech and for users who
 * need exact numbers. ChartCard pairs every visual with an opt-in `<table>` of the same data,
 * toggled by a labelled disclosure button (aria-expanded / aria-controls). The chart canvas
 * itself is wrapped in a `<figure>` and carries the accessible name so SR users hear what it is.
 *
 * Tokens are law: every color/radius/type value resolves to a semantic utility backed by the
 * generated tailwind/theme.css + src/styles/tokens.css, so dark mode (via [data-theme]) and
 * per-product theming "just work". No raw hex, no arbitrary values, no one-off px. Motion is
 * driven by the --motion-* duration tokens and respects prefers-reduced-motion (globally in
 * tokens.css). All user-facing copy arrives via props/children for i18n.
 *
 * Responsive: container-query driven (@container) so it adapts to its own width, not the viewport.
 * The header collapses to a stacked layout and the chart region's aspect ratio relaxes on narrow
 * containers. Drop it in a sidebar-narrowed grid cell and it still behaves.
 * -----------------------------------------------------------------------------------------------*/

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/

const chartCardVariants = cva(
  // Base: the card surface, border, radius, and internal vertical rhythm.
  "flex w-full flex-col rounded-card border border-border bg-surface text-fg @container",
  {
    variants: {
      /** Inner padding rhythm of the whole card. */
      padding: {
        none: "p-0",
        sm: "gap-3 p-4",
        md: "gap-4 p-5",
        lg: "gap-5 p-6",
      },
      /** Optional emphasis on the surface (e.g. a primary KPI tile). */
      tone: {
        default: "",
        muted: "bg-bg",
      },
    },
    defaultVariants: {
      padding: "md",
      tone: "default",
    },
  },
);

/**
 * Aspect ratio of the chart region. Charts read better wide; on narrow containers a square-ish
 * ratio keeps them legible. We relax to a taller ratio below the `@md` container width.
 */
const chartRegionVariants = cva(
  "relative w-full min-w-0 overflow-hidden",
  {
    variants: {
      aspect: {
        video: "aspect-[4/3] @md:aspect-video",
        square: "aspect-square @md:aspect-[4/3]",
        wide: "aspect-[3/2] @md:aspect-[21/9]",
        // Caller controls height entirely (e.g. fixed-height sparkline rows). No intrinsic ratio.
        auto: "",
      },
    },
    defaultVariants: {
      aspect: "video",
    },
  },
);

/* -------------------------------------------------------------------------------------------------
 * Labels (i18n) — every user-facing string the component renders itself comes from here.
 * -----------------------------------------------------------------------------------------------*/

export interface ChartCardLabels {
  /** Disclosure button label when the table is hidden. */
  showTable: string;
  /** Disclosure button label when the table is visible. */
  hideTable: string;
  /** Accessible status announced while loading. */
  loading: string;
  /** Caption applied to the fallback `<table>` when none is supplied via `table.caption`. */
  dataTableCaption: string;
}

const DEFAULT_LABELS: ChartCardLabels = {
  showTable: "Show data table",
  hideTable: "Hide data table",
  loading: "Loading chart",
  dataTableCaption: "Data table view of the chart",
};

/* -------------------------------------------------------------------------------------------------
 * Data-table fallback model
 * Either pass a ready-made node via `table.render`, or a simple { columns, rows } model and let
 * ChartCard render a token-styled, accessible <table> for you.
 * -----------------------------------------------------------------------------------------------*/

export interface ChartCardTableColumn {
  /** Stable id, used for React keys. */
  id: string;
  /** Header content. */
  header: React.ReactNode;
  /** Text alignment for the column header + cells. @default "start" */
  align?: "start" | "end" | "center";
  /** Treat values in this column as numeric (right-aligns + uses tabular figures). */
  numeric?: boolean;
}

export interface ChartCardTableModel {
  /** Column definitions for the generated fallback table. */
  columns: ChartCardTableColumn[];
  /** Row cells, parallel to `columns`. */
  rows: React.ReactNode[][];
  /** `<caption>` for the table. Falls back to `labels.dataTableCaption`. */
  caption?: React.ReactNode;
}

export interface ChartCardTable {
  /**
   * Fully custom fallback. When set, takes precedence over `columns`/`rows`. You own the markup;
   * render a real `<table>` (or your `<DataTable>`) so the fallback stays accessible.
   */
  render?: React.ReactNode;
  /** Declarative model used to render a built-in, token-styled `<table>`. */
  columns?: ChartCardTableColumn[];
  rows?: React.ReactNode[][];
  /** `<caption>` for the built-in table. */
  caption?: React.ReactNode;
}

/* -------------------------------------------------------------------------------------------------
 * State content (loading / empty / error) — copy via props for i18n.
 * -----------------------------------------------------------------------------------------------*/

export interface ChartCardEmptyContent {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

export interface ChartCardErrorContent {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
}

/* -------------------------------------------------------------------------------------------------
 * Props
 * -----------------------------------------------------------------------------------------------*/

export interface ChartCardProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "title">,
    VariantProps<typeof chartCardVariants> {
  /**
   * Card title. Rendered as a heading (`<h3>` by default — see `headingLevel`). Required; the
   * heading anchors the card in the document outline and the a11y tree.
   */
  title: React.ReactNode;
  /**
   * Heading level for the title, so the card slots correctly into the page outline.
   * @default 3
   */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Optional supporting copy rendered under the title. */
  description?: React.ReactNode;
  /**
   * Accessible name for the chart `<figure>`. Charts can't describe themselves, so give the
   * visualization a concise label, e.g. "Monthly revenue, Jan–Jun 2026". Falls back to `title`
   * when omitted, but an explicit, fuller description is strongly encouraged.
   */
  chartLabel?: string;

  /** The chart itself (Recharts/visx/etc.). Sized by the responsive chart region. */
  children?: React.ReactNode;

  /** Aspect ratio of the chart region. @default "video" */
  aspect?: VariantProps<typeof chartRegionVariants>["aspect"];

  /** Right-aligned header actions (e.g. a range `<Select>`, menu, or export `<Button>`). */
  actions?: React.ReactNode;
  /** Footer slot — legend, source note, "last updated", etc. Spans the full width. */
  footer?: React.ReactNode;

  /* Data-table fallback */
  /**
   * Accessible `<table>` alternative to the visual. Provide either a custom `render` node or a
   * declarative `{ columns, rows }` model. When omitted, the disclosure toggle is not rendered.
   */
  table?: ChartCardTable;
  /** Render the disclosure toggle even with no `table`. @default false */
  forceToggle?: boolean;
  /** Show the data table on first render (uncontrolled). @default false */
  defaultTableOpen?: boolean;
  /** Controlled open state for the data table. Pair with `onTableOpenChange`. */
  tableOpen?: boolean;
  /** Fires when the data-table disclosure toggles (controlled + uncontrolled). */
  onTableOpenChange?: (open: boolean) => void;

  /* States */
  /** Show the shape-matched skeleton in the chart region. @default false */
  loading?: boolean;
  /** First-run / no-data empty state. Replaces the chart region when set and not loading. */
  emptyState?: ChartCardEmptyContent;
  /** Error state. Takes precedence over data + empty when set and not loading. */
  errorState?: ChartCardErrorContent;

  /** Override any of the component's own user-facing strings (i18n). */
  labels?: Partial<ChartCardLabels>;
}

/* -------------------------------------------------------------------------------------------------
 * State message block (mirrors the pattern used across the app components)
 * -----------------------------------------------------------------------------------------------*/

function MessageBlock({
  icon,
  title,
  description,
  action,
  tone = "muted",
}: {
  icon: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  tone?: "muted" | "danger";
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 py-10 text-center">
      <span
        className={cn(tone === "danger" ? "text-danger" : "text-fg-muted")}
        aria-hidden="true"
      >
        {icon}
      </span>
      <div className="flex flex-col gap-1">
        <p className="font-heading text-base font-semibold text-fg">{title}</p>
        {description ? <p className="text-sm text-fg-muted">{description}</p> : null}
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Built-in fallback table (token-styled, accessible). Only used when `table.render` is absent.
 * -----------------------------------------------------------------------------------------------*/

const cellAlign = {
  start: "text-start",
  center: "text-center",
  end: "text-end",
} as const;

function FallbackTable({
  model,
  caption,
}: {
  model: { columns: ChartCardTableColumn[]; rows: React.ReactNode[][] };
  caption: React.ReactNode;
}) {
  return (
    <div className="overflow-x-auto rounded-card border border-border">
      <table className="w-full caption-bottom border-collapse text-sm text-fg">
        <caption className="px-3 py-2 text-start text-xs text-fg-muted">
          {caption}
        </caption>
        <thead>
          <tr className="border-b border-border">
            {model.columns.map((col) => (
              <th
                key={col.id}
                scope="col"
                className={cn(
                  "h-10 px-3 align-middle font-medium text-fg-muted",
                  cellAlign[col.numeric ? "end" : col.align ?? "start"],
                )}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {model.rows.map((row, r) => (
            <tr key={r} className="border-b border-border last:border-0">
              {model.columns.map((col, c) => (
                <td
                  key={col.id}
                  className={cn(
                    "px-3 py-2 align-middle",
                    cellAlign[col.numeric ? "end" : col.align ?? "start"],
                    col.numeric && "tabular-nums font-mono",
                  )}
                >
                  {row[c]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Chart-region skeleton — shape-matched: faux axis + bars, no spinner.
 * -----------------------------------------------------------------------------------------------*/

function ChartSkeleton() {
  // Deterministic bar heights so the skeleton reads as a chart, not random noise.
  const bars = ["h-1/3", "h-2/3", "h-1/2", "h-3/4", "h-2/5", "h-4/5", "h-1/2"];
  return (
    <div className="absolute inset-0 flex flex-col gap-3 p-1" aria-hidden="true">
      {/* plot area with baseline */}
      <div className="flex flex-1 items-end gap-2 border-b border-l border-border pb-px pl-px">
        {bars.map((h, i) => (
          <div
            key={i}
            className={cn(
              "flex-1 rounded-input rounded-b-none bg-bg motion-safe:animate-pulse",
              h,
            )}
          />
        ))}
      </div>
      {/* x-axis tick labels */}
      <div className="flex items-center justify-between gap-2 pl-1">
        {bars.map((_, i) => (
          <div
            key={i}
            className="h-3 w-8 rounded-input bg-bg motion-safe:animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * ChartCard
 * -----------------------------------------------------------------------------------------------*/

const ChartCard = React.forwardRef<HTMLElement, ChartCardProps>(
  (
    {
      className,
      title,
      headingLevel = 3,
      description,
      chartLabel,
      children,
      aspect = "video",
      actions,
      footer,
      table,
      forceToggle = false,
      defaultTableOpen = false,
      tableOpen: tableOpenProp,
      onTableOpenChange,
      loading = false,
      emptyState,
      errorState,
      labels: labelsProp,
      padding,
      tone,
      ...rest
    },
    ref,
  ) => {
    const labels = React.useMemo<ChartCardLabels>(
      () => ({ ...DEFAULT_LABELS, ...labelsProp }),
      [labelsProp],
    );

    const headingId = React.useId();
    const descriptionId = React.useId();
    const figureId = React.useId();
    const tableId = React.useId();
    const statusId = React.useId();

    const hasDescription = description != null && description !== false;

    /* ----- disclosure state (controlled / uncontrolled) ----- */
    const [openUncontrolled, setOpenUncontrolled] = React.useState(defaultTableOpen);
    const openControlled = tableOpenProp !== undefined;
    const tableOpen = openControlled ? tableOpenProp! : openUncontrolled;

    const setOpen = React.useCallback(
      (next: boolean) => {
        if (!openControlled) setOpenUncontrolled(next);
        onTableOpenChange?.(next);
      },
      [openControlled, onTableOpenChange],
    );

    /* ----- resolve the fallback table ----- */
    const hasModel =
      !!table?.render ||
      (!!table?.columns && table.columns.length > 0 && Array.isArray(table.rows));
    const showToggle = (hasModel || forceToggle) && !loading && !errorState;

    // The heading element. Static map keeps the level out of the markup string.
    const HeadingTag = `h${headingLevel}` as "h2" | "h3" | "h4" | "h5" | "h6";

    const figureName = chartLabel ?? (typeof title === "string" ? title : undefined);

    const showError = !loading && !!errorState;
    const showEmpty = !loading && !showError && !!emptyState;
    const showChart = !loading && !showError && !showEmpty;

    return (
      <section
        ref={ref}
        aria-labelledby={headingId}
        aria-describedby={hasDescription ? descriptionId : undefined}
        className={cn(chartCardVariants({ padding, tone }), className)}
        {...rest}
      >
        {/* ============================= HEADER ============================= */}
        <div className="flex flex-col gap-3 @sm:flex-row @sm:items-start @sm:justify-between @sm:gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <HeadingTag
              id={headingId}
              className="font-heading text-base font-semibold tracking-tight text-fg text-balance @md:text-lg"
            >
              {title}
            </HeadingTag>
            {hasDescription ? (
              <p
                id={descriptionId}
                className="max-w-prose text-sm text-fg-muted text-pretty"
              >
                {description}
              </p>
            ) : null}
          </div>

          {/* Actions + the data-table disclosure toggle. */}
          {actions != null && actions !== false ? (
            <div className="flex shrink-0 flex-wrap items-center gap-2 @sm:justify-end">
              {actions}
            </div>
          ) : null}
        </div>

        {/* Live region: announces loading / errors to assistive tech without a visual flash. */}
        <span id={statusId} role="status" aria-live="polite" className="sr-only">
          {loading ? labels.loading : null}
        </span>

        {/* ============================= CHART REGION ============================= */}
        {/* The visual lives in a <figure> carrying the accessible name. While loading/empty/error,
            the region keeps its footprint so the card doesn't jump. */}
        <figure
          id={figureId}
          className={cn(chartRegionVariants({ aspect }), "m-0")}
          aria-label={figureName}
          aria-busy={loading || undefined}
          aria-describedby={statusId}
        >
          {loading ? <ChartSkeleton /> : null}

          {showError ? (
            <div className="absolute inset-0" role="alert">
              <MessageBlock
                tone="danger"
                icon={<AlertCircle className="size-8" strokeWidth={1.5} />}
                title={errorState!.title}
                description={errorState!.description}
                action={errorState!.action}
              />
            </div>
          ) : null}

          {showEmpty ? (
            <div className="absolute inset-0">
              <MessageBlock
                icon={
                  emptyState!.icon ?? (
                    <BarChart3 className="size-8" strokeWidth={1.5} />
                  )
                }
                title={emptyState!.title}
                description={emptyState!.description}
                action={emptyState!.action}
              />
            </div>
          ) : null}

          {/* The chart fills the region. We keep it mounted for "auto" aspect (caller-sized). */}
          {showChart ? (
            aspect === "auto" ? (
              <div className="w-full">{children}</div>
            ) : (
              <div className="absolute inset-0">{children}</div>
            )
          ) : null}
        </figure>

        {/* ============================= DATA-TABLE FALLBACK ============================= */}
        {showToggle ? (
          <div className="flex flex-col gap-3">
            <div className="flex">
              <button
                type="button"
                aria-expanded={tableOpen}
                aria-controls={tableId}
                onClick={() => setOpen(!tableOpen)}
                className={cn(
                  "inline-flex min-h-9 items-center gap-2 self-start rounded-button px-2 py-1 text-sm font-medium",
                  "cursor-pointer text-fg-muted",
                  "transition-colors [transition-duration:var(--motion-fast)]",
                  "hover:bg-fg/5 hover:text-fg",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
                )}
              >
                {tableOpen ? (
                  <X className="size-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Table2 className="size-4 shrink-0" aria-hidden="true" />
                )}
                <span>{tableOpen ? labels.hideTable : labels.showTable}</span>
              </button>
            </div>

            {/* Region toggled by the disclosure. Kept in the DOM only when open so the table
                doesn't bloat the a11y tree while collapsed; the button still references it. */}
            <div id={tableId} hidden={!tableOpen}>
              {tableOpen ? (
                table?.render ? (
                  table.render
                ) : hasModel ? (
                  <FallbackTable
                    model={{
                      columns: table!.columns!,
                      rows: table!.rows ?? [],
                    }}
                    caption={table?.caption ?? labels.dataTableCaption}
                  />
                ) : null
              ) : null}
            </div>
          </div>
        ) : null}

        {/* ============================= FOOTER ============================= */}
        {footer != null && footer !== false ? (
          <div className="min-w-0 border-t border-border pt-3 text-sm text-fg-muted">
            {footer}
          </div>
        ) : null}
      </section>
    );
  },
);

ChartCard.displayName = "ChartCard";

export { ChartCard, chartCardVariants, chartRegionVariants };