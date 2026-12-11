"use client";

import * as React from "react";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type RowSelectionState,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table";
import { Search } from "lucide-react";

import { DataState } from "@/components/data-state";
import { Pagination } from "@/components/data-table/pagination";
import { ViewOptions } from "@/components/data-table/view-options";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getDataState } from "@/lib/data-state";

/**
 * A dropdown filter on one column, e.g. status. Give that column `filterFn: "equalsString"` so "open"
 * never matches "reopened".
 */
export type FacetFilter = {
  columnId: string;
  label: string;
  options: { label: string; value: string }[];
};

type DataTableProps<TData> = {
  // TanStack's own docs type columns this way: each column has its own value type.
  columns: ColumnDef<TData, any>[]; // eslint-disable-line @typescript-eslint/no-explicit-any
  /**
   * Pass the query's data straight through; undefined while loading or after a failure. Must keep the
   * same reference between renders (query data does): a fresh array each render loops the table.
   */
  data: TData[] | undefined;
  isPending: boolean;
  isError: boolean;
  error?: unknown;
  /** false shows the signed-out state. Leave undefined on surfaces that need no session. */
  signedIn?: boolean;
  /** Plural noun used in every empty and failure message, e.g. "invoices". */
  resource: string;
  /** Column id the search box filters on. Omit for no search box. */
  searchColumn?: string;
  facets?: FacetFilter[];
  /** Stable row id, so selection survives a refetch. Defaults to the row index. */
  getRowId?: (row: TData) => string;
  /** Called with the selected rows the current filters show; hidden selections are never passed. */
  onRowSelectionChange?: (rows: TData[]) => void;
  pageSize?: number;
  /** Filters applied on first render, e.g. from the URL. */
  initialFilters?: ColumnFiltersState;
  onRetry?: () => void;
  onCreate?: () => void;
  onSignIn?: () => void;
};

const ALL = "__all";
const NO_ROWS: never[] = [];

/**
 * A sortable, filterable, paginated table that always renders exactly one data state. Its own filters
 * decide between "nothing yet" and "filtered out", so a filter that hides every row never reads as an
 * empty table, and a failed query never reads as either.
 */
export function DataTable<TData>({
  columns,
  data,
  isPending,
  isError,
  error,
  signedIn,
  resource,
  searchColumn,
  facets = [],
  getRowId,
  onRowSelectionChange,
  pageSize = 10,
  initialFilters = [],
  onRetry,
  onCreate,
  onSignIn,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(initialFilters);
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({});
  const toolbarRef = React.useRef<HTMLDivElement>(null);

  // The table needs an array even while loading; the state below still sees the real undefined. Every
  // empty array becomes one shared constant, so a caller writing `data ?? []` can't loop renders.
  const rows = data && data.length > 0 ? data : NO_ROWS;

  const table = useReactTable({
    data: rows,
    columns,
    getRowId,
    state: { sorting, columnFilters, columnVisibility, rowSelection },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize } },
  });

  // Only rows the user can see count as selected. A row selected and then hidden by a filter stays
  // ticked for when the filter clears, but a bulk action must never reach a row nobody can see.
  const selectedRows = table.getFilteredSelectedRowModel().rows;
  // Report when the selected ids change, not whenever TanStack hands back a new rows array.
  const selectedKey = JSON.stringify(selectedRows.map((r) => r.id));
  const notifySelection = React.useEffectEvent(() => {
    onRowSelectionChange?.(selectedRows.map((r) => r.original));
  });
  React.useEffect(() => notifySelection(), [selectedKey]);

  const state = getDataState({
    isPending,
    isError,
    rowCount: data === undefined ? undefined : table.getFilteredRowModel().rows.length,
    filtersActive: columnFilters.length > 0,
    signedIn,
  });

  // Filters stay usable while filtered out, so the user can loosen them as well as clear them.
  const toolbarDisabled = state === "loading" || state === "failed" || state === "signed-out";
  const searchCol = searchColumn ? table.getColumn(searchColumn) : undefined;

  return (
    <div className="space-y-4">
      <div ref={toolbarRef} className="flex flex-col gap-2 sm:flex-row sm:items-center">
        {searchCol && (
          <div className="relative sm:max-w-xs sm:flex-1">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground"
            />
            <Input
              aria-label={`Search ${resource}`}
              placeholder={`Search ${resource}`}
              className="pl-8"
              value={(searchCol.getFilterValue() as string | undefined) ?? ""}
              onChange={(e) => searchCol.setFilterValue(e.target.value || undefined)}
              disabled={toolbarDisabled}
            />
          </div>
        )}
        {facets.map((facet) => {
          const column = table.getColumn(facet.columnId);
          if (!column) return null;
          return (
            <Select
              key={facet.columnId}
              value={(column.getFilterValue() as string | undefined) ?? ALL}
              onValueChange={(v) => column.setFilterValue(v === ALL ? undefined : v)}
              disabled={toolbarDisabled}
            >
              <SelectTrigger aria-label={`Filter by ${facet.label.toLowerCase()}`} className="w-full sm:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Any {facet.label.toLowerCase()}</SelectItem>
                {facet.options.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          );
        })}
        <div className="sm:ml-auto">
          <ViewOptions table={table} disabled={toolbarDisabled} />
        </div>
      </div>

      <DataState
        state={state}
        resource={resource}
        error={error}
        onRetry={onRetry}
        onCreate={onCreate}
        onSignIn={onSignIn}
        onClearFilters={() => {
          table.resetColumnFilters();
          // The Clear button unmounts with the empty state; land focus on the first filter, not the page body.
          requestAnimationFrame(() => toolbarRef.current?.querySelector<HTMLElement>("input, button")?.focus());
        }}
      >
        <div className="space-y-4">
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((group) => (
                  <TableRow key={group.id}>
                    {group.headers.map((header) => (
                      <TableHead key={header.id} aria-sort={ariaSort(header.column)}>
                        {header.isPlaceholder
                          ? null
                          : flexRender(header.column.columnDef.header, header.getContext())}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id} data-state={row.getIsSelected() ? "selected" : undefined}>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Pagination table={table} />
        </div>
      </DataState>
    </div>
  );
}

function ariaSort(column: {
  getIsSorted: () => false | "asc" | "desc";
  getCanSort: () => boolean;
}): React.AriaAttributes["aria-sort"] {
  const sorted = column.getIsSorted();
  if (sorted === "asc") return "ascending";
  if (sorted === "desc") return "descending";
  return column.getCanSort() ? "none" : undefined;
}
