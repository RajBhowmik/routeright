"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronsUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Inbox,
  Minus,
  SearchX,
} from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * DataTable — the generic, typed table for the apps GODMode generates.
 *
 * One component covers the full lifecycle of a tabular surface:
 *  - a typed `columns` config (header, accessor, sortable, align, custom cell),
 *  - client-side sorting (uncontrolled or controlled) with a sensible default
 *    comparator and per-column overrides,
 *  - client-side pagination (uncontrolled or controlled),
 *  - optional row selection with a tri-state select-all and per-row gating,
 *  - keyboard-focusable / activatable rows,
 *  - shape-matched loading skeletons, first-run vs. no-results empty states,
 *    and an error slot,
 *  - a real `<caption>` for assistive tech,
 *  - a responsive collapse into stacked cards below its own `@sm` container
 *    width, so it adapts to the space it is given rather than the viewport.
 *
 * Tokens are law: every color / radius / type / motion value resolves to a
 * semantic token utility backed by the generated tailwind/theme.css +
 * src/styles/tokens.css, so dark mode (via [data-theme]) and per-product
 * theming work automatically. No raw hex, no arbitrary off-token values, no
 * one-off px — spacing uses the standard token-backed scale, motion is driven
 * by the --motion-* duration tokens and respects prefers-reduced-motion
 * (handled globally in tokens.css). All user-facing copy arrives via props for
 * i18n; there is no hardcoded English in the rendered output.
 */

/* -------------------------------------------------------------------------------------------------
 * Types
 * -----------------------------------------------------------------------------------------------*/

type Align = "start" | "center" | "end";
type SortDirection = "asc" | "desc";

/**
 * A single column definition for {@link DataTable}.
 *
 * @typeParam T - The row shape.
 */
export interface DataTableColumn<T> {
  /** Stable identifier for the column. Used for sort state + React keys. */
  id: string;
  /** Header content. String or node; node headers should stay short for the card layout. */
  header: React.ReactNode;
  /**
   * How to read the cell value. A key of `T` or a getter.
   * Used for default rendering and for the built-in comparator when `sortable`.
   */
  accessor?: keyof T | ((row: T) => unknown);
  /** Custom cell renderer. Falls back to the stringified accessor value. */
  cell?: (row: T, rowIndex: number) => React.ReactNode;
  /** Enable client-side sorting on this column. @default false */
  sortable?: boolean;
  /** Text/flex alignment for header + cells. @default "start" */
  align?: Align;
  /**
   * Custom comparator for sorting. Receives raw rows; return <0, 0, >0 for the
   * ascending order. Overrides the default accessor-based comparison.
   */
  sortFn?: (a: T, b: T) => number;
  /**
   * Short label used as the field name in the stacked card layout.
   * Defaults to `header` when it is a string.
   */
  cardLabel?: React.ReactNode;
  /** Hide this column in the stacked (mobile) card layout. @default false */
  hideOnCard?: boolean;
  /** Optional fixed-width / styling utility class (token-based), e.g. a `w-*` class. */
  className?: string;
}

export interface DataTableSortState {
  columnId: string;
  direction: SortDirection;
}

export interface DataTableEmptyContent {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

export interface DataTableErrorContent {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
}

/** All assistive-tech / chrome strings, supplied for i18n. */
export interface DataTableLabels {
  selectAllRows: string;
  selectRow: string;
  sortedAscending: string;
  sortedDescending: string;
  notSorted: string;
  loading: string;
  pagination: string;
  firstPage: string;
  previousPage: string;
  nextPage: string;
  lastPage: string;
  /** Template; `{from}` / `{to}` / `{total}` are interpolated. */
  pageSummary: string;
  /** Template; `{page}` / `{pageCount}` are interpolated. */
  pageStatus: string;
}

const DEFAULT_LABELS: DataTableLabels = {
  selectAllRows: "Select all rows",
  selectRow: "Select row",
  sortedAscending: "sorted ascending",
  sortedDescending: "sorted descending",
  notSorted: "not sorted",
  loading: "Loading data",
  pagination: "Table pagination",
  firstPage: "First page",
  previousPage: "Previous page",
  nextPage: "Next page",
  lastPage: "Last page",
  pageSummary: "{from}–{to} of {total}",
  pageStatus: "Page {page} of {pageCount}",
};

/* -------------------------------------------------------------------------------------------------
 * Variants — density drives cell padding + type scale via token-backed utilities only.
 * -----------------------------------------------------------------------------------------------*/

const tableVariants = cva("w-full caption-bottom border-collapse text-fg", {
  variants: {
    density: {
      compact: "text-xs",
      comfortable: "text-sm",
    },
  },
  defaultVariants: {
    density: "comfortable",
  },
});

/** Per-density cell padding (token spacing scale; no one-off px, no arbitrary values). */
const cellPad: Record<NonNullable<VariantProps<typeof tableVariants>["density"]>, string> = {
  compact: "px-3 py-2",
  comfortable: "px-4 py-3",
};

/* -------------------------------------------------------------------------------------------------
 * Props
 * -----------------------------------------------------------------------------------------------*/

export interface DataTableProps<T>
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "onSelect">,
    VariantProps<typeof tableVariants> {
  /** Column configuration. */
  columns: DataTableColumn<T>[];
  /** Row data. Ignored while `loading` or when `error` is set. */
  data: T[];
  /**
   * Stable row key. A key of `T` or a getter. Strongly recommended for selection
   * and to avoid index-key churn on sort. Falls back to the row index.
   */
  rowKey?: keyof T | ((row: T, index: number) => string | number);

  /** Accessible table description. Rendered as a real `<caption>`. */
  caption: React.ReactNode;
  /** Visually hide the caption while keeping it for assistive tech. @default false */
  hideCaption?: boolean;

  /* Sorting (client) */
  /** Initial sort. Component manages sort internally unless `sort` is provided (controlled). */
  defaultSort?: DataTableSortState | null;
  /** Controlled sort state. Pass together with `onSortChange`. */
  sort?: DataTableSortState | null;
  /** Fires on sort change in both controlled and uncontrolled modes. */
  onSortChange?: (sort: DataTableSortState | null) => void;

  /* Pagination (client) */
  /** Rows per page. Omit or pass `0` to disable pagination. @default 0 */
  pageSize?: number;
  /** Initial page index (0-based). @default 0 */
  defaultPageIndex?: number;
  /** Controlled page index (0-based). Pass together with `onPageChange`. */
  pageIndex?: number;
  /** Fires on page change. */
  onPageChange?: (pageIndex: number) => void;

  /* Selection (optional) */
  /** Enable row selection (adds a checkbox column + tri-state select-all). @default false */
  selectable?: boolean;
  /** Controlled set of selected row keys. */
  selectedKeys?: ReadonlySet<string | number>;
  /** Default selected row keys (uncontrolled). */
  defaultSelectedKeys?: Iterable<string | number>;
  /** Fires when the selection changes. */
  onSelectionChange?: (keys: Set<string | number>) => void;
  /** Per-row selectability gate. @default every row selectable */
  isRowSelectable?: (row: T) => boolean;

  /* Row interaction */
  /** Click / Enter / Space on a row. Makes rows keyboard-focusable when set. */
  onRowActivate?: (row: T, index: number) => void;

  /* States */
  /** Show the skeleton state. @default false */
  loading?: boolean;
  /** Skeleton row count while loading. @default pageSize || 5 */
  skeletonRows?: number;
  /** Error payload — when set, the error slot replaces the body. Prefer `errorState`. */
  error?: React.ReactNode;

  /* Slot content (all copy via props for i18n) */
  /** Empty-state copy for the first-run case (no data at all). */
  emptyState?: DataTableEmptyContent;
  /** Empty-state copy for the no-results case (filters/search yielded nothing). */
  noResultsState?: DataTableEmptyContent;
  /**
   * Signals that the empty body is a no-results case rather than first-run.
   * When true, `noResultsState` (then `emptyState`) is used.
   */
  isFiltered?: boolean;
  /** Error-state copy + optional retry action. Takes precedence over `error`. */
  errorState?: DataTableErrorContent;

  /* a11y labels (i18n) */
  /** Override any assistive-tech / pagination string. */
  labels?: Partial<DataTableLabels>;
}

/* -------------------------------------------------------------------------------------------------
 * Helpers
 * -----------------------------------------------------------------------------------------------*/

const alignText: Record<Align, string> = {
  start: "text-start",
  center: "text-center",
  end: "text-end",
};

const alignSkeleton: Record<Align, string> = {
  start: "",
  center: "mx-auto",
  end: "ml-auto",
};

function readAccessor<T>(row: T, accessor: DataTableColumn<T>["accessor"]): unknown {
  if (accessor == null) return undefined;
  if (typeof accessor === "function") return accessor(row);
  return row[accessor];
}

function defaultCompare(a: unknown, b: unknown): number {
  if (a == null && b == null) return 0;
  if (a == null) return -1;
  if (b == null) return 1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  return String(a).localeCompare(String(b), undefined, { numeric: true });
}

function interpolate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) =>
    k in vars ? String(vars[k]) : `{${k}}`,
  );
}

function cardLabelFor<T>(col: DataTableColumn<T>): React.ReactNode {
  if (col.cardLabel != null) return col.cardLabel;
  return typeof col.header === "string" ? col.header : null;
}

/* -------------------------------------------------------------------------------------------------
 * Inline checkbox — token-driven, no external dep, no arbitrary values, no hardcoded color.
 * The native <input> carries semantics + state; the check / dash glyphs are lucide icons
 * laid over it and colored with the semantic `text-primary-fg` token, shown/hidden purely
 * via peer state, so the mark inherits theme tokens and stays correct in dark mode.
 * Tri-state via the `indeterminate` prop (applied to the DOM node in an effect).
 * -----------------------------------------------------------------------------------------------*/

interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  indeterminate?: boolean;
}

const DataTableCheckbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, indeterminate = false, ...props }, forwardedRef) => {
    const innerRef = React.useRef<HTMLInputElement | null>(null);
    React.useEffect(() => {
      if (innerRef.current) innerRef.current.indeterminate = indeterminate;
    }, [indeterminate]);

    return (
      <span className="relative inline-flex size-5 shrink-0 align-middle">
        <input
          type="checkbox"
          ref={(node) => {
            innerRef.current = node;
            if (typeof forwardedRef === "function") forwardedRef(node);
            else if (forwardedRef) forwardedRef.current = node;
          }}
          className={cn(
            "peer size-5 shrink-0 cursor-pointer appearance-none rounded-input border border-border bg-surface",
            "transition-colors duration-(--motion-fast)",
            "checked:border-primary checked:bg-primary indeterminate:border-primary indeterminate:bg-primary",
            "hover:border-fg-muted checked:hover:border-primary",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
            "disabled:cursor-not-allowed disabled:opacity-50",
            className,
          )}
          {...props}
        />
        {/* Glyphs: token-colored, shown via peer state. pointer-events-none so the input owns clicks. */}
        <Check
          aria-hidden="true"
          strokeWidth={3}
          className={cn(
            "pointer-events-none absolute inset-0 m-auto size-3.5 text-primary-fg opacity-0",
            "peer-checked:opacity-100 peer-indeterminate:opacity-0",
          )}
        />
        <Minus
          aria-hidden="true"
          strokeWidth={3}
          className={cn(
            "pointer-events-none absolute inset-0 m-auto size-3.5 text-primary-fg opacity-0",
            "peer-indeterminate:opacity-100",
          )}
        />
      </span>
    );
  },
);
DataTableCheckbox.displayName = "DataTableCheckbox";

/* -------------------------------------------------------------------------------------------------
 * Pagination icon button — 44px touch target (size-11) for WCAG 2.2.
 * -----------------------------------------------------------------------------------------------*/

const PageButton = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }
>(({ className, label, children, ...props }, ref) => (
  <button
    ref={ref}
    type="button"
    aria-label={label}
    title={label}
    className={cn(
      "inline-flex size-11 items-center justify-center rounded-button border border-border bg-surface text-fg",
      "cursor-pointer transition-colors duration-(--motion-fast)",
      "hover:bg-bg hover:text-fg",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
      "disabled:pointer-events-none disabled:opacity-50",
      "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
      className,
    )}
    {...props}
  >
    {children}
  </button>
));
PageButton.displayName = "PageButton";

/* -------------------------------------------------------------------------------------------------
 * Shared message block for empty + error slots.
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
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
      <span className={cn(tone === "danger" ? "text-danger" : "text-fg-muted")} aria-hidden="true">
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
 * DataTable
 * -----------------------------------------------------------------------------------------------*/

function DataTableInner<T>(
  props: DataTableProps<T>,
  ref: React.ForwardedRef<HTMLDivElement>,
) {
  const {
    columns,
    data,
    rowKey,
    caption,
    hideCaption = false,
    density = "comfortable",
    defaultSort = null,
    sort: sortProp,
    onSortChange,
    pageSize = 0,
    defaultPageIndex = 0,
    pageIndex: pageIndexProp,
    onPageChange,
    selectable = false,
    selectedKeys: selectedKeysProp,
    defaultSelectedKeys,
    onSelectionChange,
    isRowSelectable,
    onRowActivate,
    loading = false,
    skeletonRows,
    error,
    emptyState,
    noResultsState,
    isFiltered = false,
    errorState,
    labels: labelsProp,
    className,
    ...rest
  } = props;

  const labels = React.useMemo<DataTableLabels>(
    () => ({ ...DEFAULT_LABELS, ...labelsProp }),
    [labelsProp],
  );

  const captionId = React.useId();
  const statusId = React.useId();
  const padClass = cellPad[density ?? "comfortable"];

  /* ----- key resolver ----- */
  const getKey = React.useCallback(
    (row: T, index: number): string | number => {
      if (typeof rowKey === "function") return rowKey(row, index);
      if (rowKey != null) {
        const v = row[rowKey];
        return typeof v === "number" ? v : String(v);
      }
      return index;
    },
    [rowKey],
  );

  /* ----- sort state (controlled / uncontrolled) ----- */
  const [sortUncontrolled, setSortUncontrolled] =
    React.useState<DataTableSortState | null>(defaultSort);
  const sortControlled = sortProp !== undefined;
  const sort = sortControlled ? sortProp! : sortUncontrolled;

  const setSort = React.useCallback(
    (next: DataTableSortState | null) => {
      if (!sortControlled) setSortUncontrolled(next);
      onSortChange?.(next);
    },
    [sortControlled, onSortChange],
  );

  // Tri-state cycle: unsorted -> asc -> desc -> unsorted.
  const toggleSort = React.useCallback(
    (col: DataTableColumn<T>) => {
      if (!col.sortable) return;
      setSort(
        sort?.columnId !== col.id
          ? { columnId: col.id, direction: "asc" }
          : sort.direction === "asc"
            ? { columnId: col.id, direction: "desc" }
            : null,
      );
    },
    [sort, setSort],
  );

  /* ----- sorted rows ----- */
  const sortedData = React.useMemo(() => {
    if (!sort) return data;
    const col = columns.find((c) => c.id === sort.columnId);
    if (!col || !col.sortable) return data;
    const dir = sort.direction === "asc" ? 1 : -1;
    const cmp =
      col.sortFn ??
      ((a: T, b: T) =>
        defaultCompare(readAccessor(a, col.accessor), readAccessor(b, col.accessor)));
    // copy to keep the input array stable
    return [...data].sort((a, b) => cmp(a, b) * dir);
  }, [data, sort, columns]);

  /* ----- pagination state (controlled / uncontrolled) ----- */
  const paginationOn = pageSize > 0;
  const pageCount = paginationOn
    ? Math.max(1, Math.ceil(sortedData.length / pageSize))
    : 1;

  const [pageUncontrolled, setPageUncontrolled] = React.useState(defaultPageIndex);
  const pageControlled = pageIndexProp !== undefined;
  const rawPage = pageControlled ? pageIndexProp! : pageUncontrolled;
  const pageIndex = Math.min(Math.max(0, rawPage), pageCount - 1);

  // Clamp the uncontrolled page when data shrinks (e.g. after filtering).
  React.useEffect(() => {
    if (!pageControlled && pageUncontrolled > pageCount - 1) {
      setPageUncontrolled(pageCount - 1);
    }
  }, [pageControlled, pageUncontrolled, pageCount]);

  const goToPage = React.useCallback(
    (next: number) => {
      const clamped = Math.min(Math.max(0, next), pageCount - 1);
      if (!pageControlled) setPageUncontrolled(clamped);
      onPageChange?.(clamped);
    },
    [pageControlled, pageCount, onPageChange],
  );

  const pageRows = React.useMemo(() => {
    if (!paginationOn) return sortedData;
    const start = pageIndex * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [paginationOn, sortedData, pageIndex, pageSize]);

  /* ----- selection state (controlled / uncontrolled) ----- */
  const [selUncontrolled, setSelUncontrolled] = React.useState<Set<string | number>>(
    () => new Set(defaultSelectedKeys ?? []),
  );
  const selControlled = selectedKeysProp !== undefined;
  const selectedKeys = selControlled
    ? (selectedKeysProp as ReadonlySet<string | number>)
    : selUncontrolled;

  const commitSelection = React.useCallback(
    (next: Set<string | number>) => {
      if (!selControlled) setSelUncontrolled(next);
      onSelectionChange?.(next);
    },
    [selControlled, onSelectionChange],
  );

  // Keys of the selectable rows currently on the page (stable index per page row).
  const selectableKeysOnPage = React.useMemo(() => {
    const keys: (string | number)[] = [];
    pageRows.forEach((row, i) => {
      if (!isRowSelectable || isRowSelectable(row)) keys.push(getKey(row, i));
    });
    return keys;
  }, [pageRows, isRowSelectable, getKey]);

  const allOnPageSelected =
    selectableKeysOnPage.length > 0 &&
    selectableKeysOnPage.every((k) => selectedKeys.has(k));
  const someOnPageSelected =
    !allOnPageSelected && selectableKeysOnPage.some((k) => selectedKeys.has(k));

  const toggleRow = React.useCallback(
    (key: string | number) => {
      const next = new Set(selectedKeys);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      commitSelection(next);
    },
    [selectedKeys, commitSelection],
  );

  const toggleAllOnPage = React.useCallback(() => {
    const next = new Set(selectedKeys);
    if (allOnPageSelected) selectableKeysOnPage.forEach((k) => next.delete(k));
    else selectableKeysOnPage.forEach((k) => next.add(k));
    commitSelection(next);
  }, [allOnPageSelected, selectableKeysOnPage, selectedKeys, commitSelection]);

  /* ----- derived layout numbers ----- */
  const colSpan = columns.length + (selectable ? 1 : 0);
  const cardColumns = columns.filter((c) => !c.hideOnCard);
  const resolvedSkeletonRows = Math.max(1, skeletonRows ?? (pageSize || 5));

  const from = sortedData.length === 0 ? 0 : pageIndex * pageSize + 1;
  const to = paginationOn
    ? Math.min(sortedData.length, (pageIndex + 1) * pageSize)
    : sortedData.length;

  const showBody = !loading && !error && pageRows.length > 0;
  const showEmpty = !loading && !error && pageRows.length === 0;

  // first-run prefers emptyState; no-results prefers noResultsState; each falls back to the other.
  const empty = isFiltered
    ? noResultsState ?? emptyState
    : emptyState ?? noResultsState;
  const emptyIcon =
    empty?.icon ??
    (isFiltered ? (
      <SearchX className="size-8" strokeWidth={1.5} />
    ) : (
      <Inbox className="size-8" strokeWidth={1.5} />
    ));

  const interactive = !!onRowActivate;

  /* ----- render: cell value ----- */
  const renderCell = React.useCallback(
    (col: DataTableColumn<T>, row: T, rowIndex: number): React.ReactNode => {
      if (col.cell) return col.cell(row, rowIndex);
      const v = readAccessor(row, col.accessor);
      return v == null ? null : String(v);
    },
    [],
  );

  /* ----- header cell ----- */
  const renderHeaderCell = (col: DataTableColumn<T>) => {
    const isSorted = sort?.columnId === col.id;
    const align = col.align ?? "start";
    const ariaSort: React.AriaAttributes["aria-sort"] = !col.sortable
      ? undefined
      : isSorted
        ? sort!.direction === "asc"
          ? "ascending"
          : "descending"
        : "none";
    const sortStateLabel = !col.sortable
      ? undefined
      : isSorted
        ? sort!.direction === "asc"
          ? labels.sortedAscending
          : labels.sortedDescending
        : labels.notSorted;

    return (
      <th
        key={col.id}
        scope="col"
        aria-sort={ariaSort}
        className={cn(
          "h-11 align-middle font-medium text-fg-muted",
          padClass,
          alignText[align],
          col.className,
        )}
      >
        {col.sortable ? (
          <button
            type="button"
            onClick={() => toggleSort(col)}
            className={cn(
              "group/sort inline-flex min-h-6 items-center gap-1 rounded-button font-medium",
              "cursor-pointer text-fg-muted transition-colors duration-(--motion-fast)",
              "hover:text-fg",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
              isSorted && "text-fg",
              align === "end" && "flex-row-reverse",
              align === "center" && "mx-auto",
            )}
          >
            <span>{col.header}</span>
            <span aria-hidden="true" className="shrink-0">
              {isSorted ? (
                sort!.direction === "asc" ? (
                  <ArrowUp className="size-4" />
                ) : (
                  <ArrowDown className="size-4" />
                )
              ) : (
                <ChevronsUpDown className="size-4 opacity-50 transition-opacity duration-(--motion-fast) group-hover/sort:opacity-100" />
              )}
            </span>
            <span className="sr-only">, {sortStateLabel}</span>
          </button>
        ) : (
          <span>{col.header}</span>
        )}
      </th>
    );
  };

  /* ----- shared row interaction props ----- */
  const rowInteractionProps = (row: T, rowIndex: number) =>
    interactive
      ? {
          tabIndex: 0,
          role: "button" as const,
          onClick: () => onRowActivate?.(row, rowIndex),
          onKeyDown: (e: React.KeyboardEvent) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onRowActivate?.(row, rowIndex);
            }
          },
        }
      : {};

  return (
    <div ref={ref} className={cn("flex w-full flex-col gap-4 @container", className)} {...rest}>
      {/* Live region for SR users: announces loading + the current result range. */}
      <span id={statusId} role="status" aria-live="polite" className="sr-only">
        {loading
          ? labels.loading
          : error
            ? null
            : interpolate(labels.pageSummary, { from, to, total: sortedData.length })}
      </span>

      {/* ============================= TABLE (>= @sm) ============================= */}
      <div className="hidden overflow-x-auto rounded-card border border-border bg-surface @sm:block">
        <table className={cn(tableVariants({ density }))} aria-describedby={statusId}>
          <caption
            id={captionId}
            className={cn(
              "px-4 py-3 text-start text-sm text-fg-muted",
              hideCaption && "sr-only",
            )}
          >
            {caption}
          </caption>

          <thead>
            <tr className="border-b border-border">
              {selectable ? (
                <th scope="col" className={cn("w-12 align-middle", padClass)}>
                  <DataTableCheckbox
                    aria-label={labels.selectAllRows}
                    checked={allOnPageSelected}
                    indeterminate={someOnPageSelected}
                    disabled={loading || !!error || selectableKeysOnPage.length === 0}
                    onChange={toggleAllOnPage}
                  />
                </th>
              ) : null}
              {columns.map(renderHeaderCell)}
            </tr>
          </thead>

          <tbody>
            {/* ---- loading: shape-matched skeleton rows ---- */}
            {loading
              ? Array.from({ length: resolvedSkeletonRows }).map((_, r) => (
                  <tr key={`sk-${r}`} className="border-b border-border last:border-0">
                    {selectable ? (
                      <td className={padClass}>
                        <div className="size-5 rounded-input bg-bg motion-safe:animate-pulse" />
                      </td>
                    ) : null}
                    {columns.map((col) => {
                      const align = col.align ?? "start";
                      return (
                        <td key={col.id} className={cn(padClass, alignText[align])}>
                          <div
                            className={cn(
                              "h-4 rounded-input bg-bg motion-safe:animate-pulse",
                              alignSkeleton[align],
                              r % 3 === 0 ? "w-3/4" : r % 3 === 1 ? "w-1/2" : "w-2/3",
                            )}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))
              : null}

            {/* ---- error slot ---- */}
            {!loading && error ? (
              <tr>
                <td colSpan={colSpan} className="p-0">
                  <div role="alert">
                    {errorState ? (
                      <MessageBlock
                        tone="danger"
                        icon={<AlertCircle className="size-8" strokeWidth={1.5} />}
                        title={errorState.title}
                        description={errorState.description}
                        action={errorState.action}
                      />
                    ) : (
                      error
                    )}
                  </div>
                </td>
              </tr>
            ) : null}

            {/* ---- empty slot (first-run vs no-results) ---- */}
            {showEmpty ? (
              <tr>
                <td colSpan={colSpan} className="p-0">
                  <MessageBlock
                    icon={emptyIcon}
                    title={empty?.title ?? ""}
                    description={empty?.description}
                    action={empty?.action}
                  />
                </td>
              </tr>
            ) : null}

            {/* ---- data rows ---- */}
            {showBody
              ? pageRows.map((row, rowIndex) => {
                  const key = getKey(row, rowIndex);
                  const selected = selectedKeys.has(key);
                  const rowSelectable = isRowSelectable ? isRowSelectable(row) : true;

                  return (
                    <tr
                      key={key}
                      data-state={selected ? "selected" : undefined}
                      aria-selected={selectable ? selected : undefined}
                      {...rowInteractionProps(row, rowIndex)}
                      className={cn(
                        "border-b border-border outline-none last:border-0",
                        "transition-colors duration-(--motion-fast)",
                        "data-[state=selected]:bg-primary/10",
                        interactive
                          ? "cursor-pointer hover:bg-bg focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                          : "hover:bg-bg",
                      )}
                    >
                      {selectable ? (
                        <td className={cn("w-12 align-middle", padClass)}>
                          <DataTableCheckbox
                            aria-label={labels.selectRow}
                            checked={selected}
                            disabled={!rowSelectable}
                            // stop row activation when toggling the checkbox
                            onClick={(e) => e.stopPropagation()}
                            onChange={() => toggleRow(key)}
                          />
                        </td>
                      ) : null}
                      {columns.map((col) => {
                        const align = col.align ?? "start";
                        return (
                          <td
                            key={col.id}
                            className={cn(
                              "align-middle text-fg",
                              padClass,
                              alignText[align],
                              col.className,
                            )}
                          >
                            {renderCell(col, row, rowIndex)}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              : null}
          </tbody>
        </table>
      </div>

      {/* ============================= CARDS (< @sm) ============================= */}
      <div className="flex flex-col gap-3 @sm:hidden">
        {/* caption mirror for the stacked layout */}
        <p className={cn("text-sm text-fg-muted", hideCaption && "sr-only")}>{caption}</p>

        {/* loading */}
        {loading
          ? Array.from({ length: resolvedSkeletonRows }).map((_, r) => (
              <div
                key={`skc-${r}`}
                className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4"
              >
                {cardColumns.map((col) => (
                  <div key={col.id} className="flex items-center justify-between gap-4">
                    <div className="h-3 w-20 rounded-input bg-bg motion-safe:animate-pulse" />
                    <div className="h-3 w-24 rounded-input bg-bg motion-safe:animate-pulse" />
                  </div>
                ))}
              </div>
            ))
          : null}

        {/* error */}
        {!loading && error ? (
          <div role="alert" className="rounded-card border border-border bg-surface">
            {errorState ? (
              <MessageBlock
                tone="danger"
                icon={<AlertCircle className="size-8" strokeWidth={1.5} />}
                title={errorState.title}
                description={errorState.description}
                action={errorState.action}
              />
            ) : (
              error
            )}
          </div>
        ) : null}

        {/* empty */}
        {showEmpty ? (
          <div className="rounded-card border border-dashed border-border bg-surface">
            <MessageBlock
              icon={emptyIcon}
              title={empty?.title ?? ""}
              description={empty?.description}
              action={empty?.action}
            />
          </div>
        ) : null}

        {/* data cards */}
        {showBody
          ? pageRows.map((row, rowIndex) => {
              const key = getKey(row, rowIndex);
              const selected = selectedKeys.has(key);
              const rowSelectable = isRowSelectable ? isRowSelectable(row) : true;

              return (
                <div
                  key={key}
                  data-state={selected ? "selected" : undefined}
                  aria-selected={selectable ? selected : undefined}
                  {...rowInteractionProps(row, rowIndex)}
                  className={cn(
                    "flex flex-col gap-3 rounded-card border border-border bg-surface p-4 outline-none",
                    "transition-colors duration-(--motion-fast)",
                    "data-[state=selected]:border-primary data-[state=selected]:bg-primary/10",
                    interactive &&
                      "cursor-pointer hover:bg-bg focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
                  )}
                >
                  {selectable ? (
                    <div className="flex items-center justify-end">
                      <DataTableCheckbox
                        aria-label={labels.selectRow}
                        checked={selected}
                        disabled={!rowSelectable}
                        onClick={(e) => e.stopPropagation()}
                        onChange={() => toggleRow(key)}
                      />
                    </div>
                  ) : null}
                  <dl className="flex flex-col gap-2">
                    {cardColumns.map((col) => (
                      <div key={col.id} className="flex items-start justify-between gap-4">
                        <dt className="text-xs font-medium text-fg-muted">{cardLabelFor(col)}</dt>
                        <dd
                          className={cn(
                            "min-w-0 text-sm text-fg",
                            col.align === "end" ? "text-end" : "text-start",
                          )}
                        >
                          {renderCell(col, row, rowIndex)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              );
            })
          : null}
      </div>

      {/* ============================= PAGINATION ============================= */}
      {paginationOn && !loading && !error && sortedData.length > 0 ? (
        <nav
          aria-label={labels.pagination}
          className="flex flex-col items-center justify-between gap-3 @sm:flex-row"
        >
          <p className="text-sm text-fg-muted" aria-hidden="true">
            {interpolate(labels.pageSummary, { from, to, total: sortedData.length })}
          </p>
          <div className="flex items-center gap-2">
            <PageButton
              label={labels.firstPage}
              onClick={() => goToPage(0)}
              disabled={pageIndex === 0}
            >
              <ChevronsLeft aria-hidden="true" />
            </PageButton>
            <PageButton
              label={labels.previousPage}
              onClick={() => goToPage(pageIndex - 1)}
              disabled={pageIndex === 0}
            >
              <ChevronLeft aria-hidden="true" />
            </PageButton>
            <span className="px-1 text-sm tabular-nums text-fg-muted" aria-hidden="true">
              {interpolate(labels.pageStatus, { page: pageIndex + 1, pageCount })}
            </span>
            <PageButton
              label={labels.nextPage}
              onClick={() => goToPage(pageIndex + 1)}
              disabled={pageIndex >= pageCount - 1}
            >
              <ChevronRight aria-hidden="true" />
            </PageButton>
            <PageButton
              label={labels.lastPage}
              onClick={() => goToPage(pageCount - 1)}
              disabled={pageIndex >= pageCount - 1}
            >
              <ChevronsRight aria-hidden="true" />
            </PageButton>
          </div>
        </nav>
      ) : null}
    </div>
  );
}

/**
 * Generic, typed data table with client sort, pagination, optional row selection,
 * keyboard-activatable rows, and shape-matched loading / empty (first-run vs.
 * no-results) / error states. Collapses into stacked cards below its own `@sm`
 * container breakpoint.
 *
 * @remarks Token-only styling; dark mode via `[data-theme]`. All copy is supplied via props.
 */
const DataTable = React.forwardRef(DataTableInner) as <T>(
  props: DataTableProps<T> & { ref?: React.ForwardedRef<HTMLDivElement> },
) => React.ReactElement;

// `forwardRef` erases the generic, so we cast above; attach displayName on the impl.
(DataTableInner as React.FunctionComponent).displayName = "DataTable";

export { DataTable, tableVariants };
