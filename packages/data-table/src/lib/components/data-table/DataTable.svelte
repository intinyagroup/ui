<script lang="ts" generics="TData extends RowData">
  import type { RowData } from "@tanstack/table-core";
  import { createVirtualizer } from "@tanstack/svelte-virtual";
  import { readable } from "svelte/store";
  import { onDestroy } from "svelte";
  import {
    Search,
    ChevronDown,
    Download,
    Plus,
    Copy,
    ClipboardPaste,
    FileSpreadsheet,
    FileText,
  } from "lucide-svelte";
  import {
    DropdownMenu as DropdownMenuRoot,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
  } from "@intinyagroup/ui/components/dropdown-menu";
  const DropdownMenu = {
    Root: DropdownMenuRoot,
    Trigger: DropdownMenuTrigger,
    Content: DropdownMenuContent,
    Item: DropdownMenuItem,
  };
  import type {
    ColumnDef,
    PaginationState,
    SortingState,
    RowSelectionState,
    ColumnPinningState,
    ColumnOrderState,
    ExpandedState,
    ColumnFiltersState,
    GroupingState,
  } from "@tanstack/table-core";
  import type { Snippet } from "svelte";
  import { untrack } from "svelte";
  import { Button } from "@intinyagroup/ui/components/button";
  import { Skeleton } from "@intinyagroup/ui/components/skeleton";
  import { cn } from "@intinyagroup/grid-core/utils";
  import {
    createCoreTableModel,
    coreFeatures,
    type ServerSideConfig,
    resolvePagination,
    getPageCount,
    DEFAULT_PAGE_SIZE_OPTIONS,
    getTableSettings,
    saveTableSettings,
    createKeyboardNavigation,
    createClipboard,
  } from "@intinyagroup/grid-core";
  import DataTableHeader from "./_components/DataTableHeader.svelte";
  import DataTableRow from "./_components/DataTableRow.svelte";
  import DataTablePagination from "./_components/DataTablePagination.svelte";
  import DataTableStatusBar from "./_components/DataTableStatusBar.svelte";
  import DataTableGroupBar from "./_components/DataTableGroupBar.svelte";

  type PaginationChangeDetail = { pageIndex: number; pageSize: number };
  type SortingChangeDetail = { id: string; desc: boolean }[];
  type FilterChangeDetail = { globalFilter: string };

  let {
    data,
    columns,
    title,
    description,
    searchable = true,
    searchPlaceholder = "Search...",
    debounceMs = 300,
    emptyMessage = "No rows found.",
    emptyDescription,
    pageSize = 10,
    pageSizeOptions = [...DEFAULT_PAGE_SIZE_OPTIONS],
    cell,
    rowClass,
    loading = false,
    selectable = false,
    selectedIds,
    getRowId,
    onSelectionChange,
    emptyAction,
    bulkActions,
    actions,
    exportable = true,
    densityToggle = true,
    columnToggle = true,
    columnReorder = true,
    floatingFilter = false,
    resizable = false,
    contextMenu = true,
    expandable = false,
    detail,
    mobileCardView = false,
    responsive = true,
    editableColumns = [],
    // Virtualization
    virtualized = false,
    virtualHeight = 500,
    // Status bar
    statusBar = false,
    statusActions,
    // Persistence
    tableId,
    persist = false,
    // Keyboard & clipboard
    keyboardNav = false,
    clipboard = false,
    // Grouping
    grouping = false,
    externalGrouping,
    serverSide = false,
    rowCount = 0,
    manualPagination,
    manualSorting,
    manualFiltering,
    // Callbacks
    onPaginationChange,
    onSortingChange,
    onFilterChange,
    onColumnFilterChange,
    onColumnReorder,
    onColumnPinningChange,
    onExpandedChange,
    onCellEdit,
    onExport,
    // Summaries
    showSummaries = false,
    summaries,
    // External state
    externalSorting,
    externalPagination,
    externalFilter,
    externalColumnPinning,
    externalColumnOrder,
    externalExpanded,
    externalColumnFilters,
    // Row pinning & quick filter chips & custom snippets
    pinnedRowIds = [],
    quickFilters = [],
    headerCell,
    customPagination,
  }: {
    data: TData[];
    columns: ColumnDef<typeof coreFeatures, TData, unknown>[];
    title?: string;
    description?: string;
    searchable?: boolean;
    searchPlaceholder?: string;
    emptyMessage?: string;
    emptyDescription?: string;
    pageSize?: number;
    pageSizeOptions?: number[];
    cell?: Snippet<[{ row: TData; columnId: string; value: unknown }]>;
    headerCell?: Snippet<
      [{ columnId: string; header: string; canSort: boolean }]
    >;
    customPagination?: Snippet<
      [
        {
          pagination: PaginationState;
          rowCount: number;
          onPageChange: (p: number) => void;
          onPageSizeChange: (s: number) => void;
        },
      ]
    >;
    pinnedRowIds?: string[];
    quickFilters?: { id: string; label: string; value: unknown }[];
    rowClass?: (row: TData) => string;
    loading?: boolean;
    selectable?: boolean;
    selectedIds?: string[];
    /** Supply stable IDs when data can reorder or cross server pages. */
    getRowId?: (row: TData, index: number) => string;
    onSelectionChange?: (ids: string[]) => void;
    actions?: Snippet;
    expandable?: boolean;
    editableColumns?: string[];
    emptyAction?: { label: string; href?: string; onclick?: () => void };
    bulkActions?: Snippet<[{ selectedIds: string[] }]>;
    debounceMs?: number;
    exportable?: boolean;
    densityToggle?: boolean;
    columnToggle?: boolean;
    columnReorder?: boolean;
    floatingFilter?: boolean;
    resizable?: boolean;
    contextMenu?: boolean;
    detail?: Snippet<[{ row: TData; rowIndex: number }]>;
    mobileCardView?: boolean;
    responsive?: boolean;
    virtualized?: boolean;
    virtualHeight?: number;
    statusBar?: boolean;
    statusActions?: Snippet;
    tableId?: string;
    persist?: boolean;
    keyboardNav?: boolean;
    clipboard?: boolean;
    grouping?: boolean;
    externalGrouping?: GroupingState;
    // Server-side
    serverSide?: boolean;
    rowCount?: number;
    manualPagination?: boolean;
    manualSorting?: boolean;
    manualFiltering?: boolean;
    // Callbacks
    onPaginationChange?: (detail: PaginationChangeDetail) => void;
    onSortingChange?: (detail: SortingChangeDetail) => void;
    onFilterChange?: (detail: FilterChangeDetail) => void;
    onColumnFilterChange?: (detail: {
      columnId: string;
      filterValue: unknown;
    }) => void;
    onColumnReorder?: (detail: { fromId: string; toId: string }) => void;
    onColumnPinningChange?: (detail: ColumnPinningState) => void;
    onExpandedChange?: (detail: ExpandedState) => void;
    onCellEdit?: (detail: {
      rowId: string;
      columnId: string;
      value: unknown;
    }) => void;
    onExport?: (format: "csv" | "xlsx", data: TData[]) => void;
    // Summaries
    showSummaries?: boolean;
    summaries?: Record<string, (values: unknown[]) => unknown>;
    // External state
    externalSorting?: SortingState;
    externalPagination?: PaginationState;
    externalFilter?: string;
    externalColumnPinning?: ColumnPinningState;
    externalColumnOrder?: ColumnOrderState;
    externalExpanded?: ExpandedState;
    externalColumnFilters?: ColumnFiltersState;
  } = $props();

  // Internal state
  // Svelte 5: intentional initial-value capture — internal state seeded from props at mount
  let sorting = $state<SortingState>(untrack(() => externalSorting ?? []));
  let pagination = $state<PaginationState>(
    untrack(() => externalPagination ?? { pageIndex: 0, pageSize: pageSize }),
  );
  let globalFilter = $state(untrack(() => externalFilter ?? ""));
  let lastPageSizeProp = $state(untrack(() => pageSize));
  let density = $state<"compact" | "spacious">("spacious");
  let columnVisibility = $state<Record<string, boolean>>({});
  let columnPinning = $state<ColumnPinningState>(
    untrack(() => externalColumnPinning ?? { start: [], end: [] }),
  );
  let columnOrder = $state<ColumnOrderState>(
    untrack(() => externalColumnOrder ?? []),
  );
  let expanded = $state<ExpandedState>(untrack(() => externalExpanded ?? {}));
  let columnFilters = $state<ColumnFiltersState>(
    untrack(() => externalColumnFilters ?? []),
  );
  let groupingState = $state<GroupingState>(
    untrack(() => externalGrouping ?? []),
  );
  let showColumnsDropdown = $state(false);
  let columnSizing = $state<Record<string, number>>({});
  let localSelection = $state<RowSelectionState>({});
  const rowSelection = $derived<RowSelectionState>(
    selectedIds === undefined
      ? localSelection
      : Object.fromEntries(selectedIds.map((id) => [id, true])),
  );
  function setSelection(next: RowSelectionState) {
    if (selectedIds === undefined) localSelection = next;
    onSelectionChange?.(Object.keys(next).filter((id) => next[id]));
  }
  let activeFilterColumnId = $state<string | null>(null);
  let scrollContainer = $state<HTMLElement | null>(null);
  let tableContainer = $state<HTMLElement | null>(null);
  let isMobileViewport = $state(false);

  // Responsive viewport detection
  $effect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mql = window.matchMedia("(max-width: 767px)");
    isMobileViewport = mql.matches;
    const handler = (e: MediaQueryListEvent) => {
      isMobileViewport = e.matches;
    };
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  });

  // Auto-enable compact density on mobile when responsive
  const effectiveDensity = $derived(
    responsive && isMobileViewport ? ("compact" as const) : density,
  );

  // Load persisted settings
  $effect(() => {
    if (persist && tableId && typeof window !== "undefined") {
      const saved = getTableSettings(tableId);
      if (saved) {
        if (saved.density) density = saved.density;
        if (saved.columnVisibility) columnVisibility = saved.columnVisibility;
        if (saved.columnPinning) columnPinning = saved.columnPinning;
        if (saved.columnOrder) columnOrder = saved.columnOrder;
        if (saved.columnSizing) {
          columnSizing = { ...saved.columnSizing };
        }
      }
    }
  });

  let showContextMenu = $state(false);
  let contextMenuPos = $state({ x: 0, y: 0 });

  // Save settings on change
  $effect(() => {
    if (persist && tableId && typeof window !== "undefined") {
      saveTableSettings(tableId, {
        density,
        columnVisibility,
        columnPinning,
        columnOrder,
        sorting,
        pageSize: pagination.pageSize,
        columnSizing,
      });
    }
  });

  // Sync external state
  $effect(() => {
    if (externalSorting) sorting = externalSorting;
  });
  $effect(() => {
    if (externalPagination) pagination = externalPagination;
  });
  $effect(() => {
    if (externalFilter !== undefined) globalFilter = externalFilter;
  });
  $effect(() => {
    if (externalColumnPinning) columnPinning = externalColumnPinning;
  });
  $effect(() => {
    if (externalColumnOrder) columnOrder = externalColumnOrder;
  });
  $effect(() => {
    if (externalExpanded) expanded = externalExpanded;
  });
  $effect(() => {
    if (externalColumnFilters) columnFilters = externalColumnFilters;
  });
  $effect(() => {
    if (externalGrouping) groupingState = externalGrouping;
  });

  const serverSideConfig = $derived<ServerSideConfig | undefined>(
    serverSide
      ? {
          rowCount,
          manualPagination: manualPagination ?? true,
          manualSorting: manualSorting ?? true,
          manualFiltering: manualFiltering ?? true,
        }
      : undefined,
  );
  const table = $derived.by(() =>
    createCoreTableModel({
      data,
      columns,
      getRowId,
      state: {
        sorting,
        pagination,
        globalFilter,
        rowSelection,
        columnVisibility,
        columnPinning,
        columnOrder,
        expanded,
        columnFilters,
        grouping: groupingState,
        columnSizing,
      },
      onSortingChange: (updater) =>
        applyStateUpdater(updater, sorting, (next) => (sorting = next)),
      onPaginationChange: (updater) =>
        applyStateUpdater(updater, pagination, (next) => (pagination = next)),
      onGlobalFilterChange: (updater) =>
        applyStateUpdater(
          updater,
          globalFilter,
          (next) => (globalFilter = next),
        ),
      onColumnFiltersChange: (updater) =>
        applyStateUpdater(
          updater,
          columnFilters,
          (next) => (columnFilters = next),
        ),
      onColumnVisibilityChange: (updater) =>
        applyStateUpdater(
          updater,
          columnVisibility,
          (next) => (columnVisibility = next),
        ),
      onRowSelectionChange: (updater) =>
        applyStateUpdater(updater, rowSelection, setSelection),
      onColumnPinningChange: (updater) =>
        applyStateUpdater(
          updater,
          columnPinning,
          (next) => (columnPinning = next),
        ),
      onColumnOrderChange: (updater) =>
        applyStateUpdater(updater, columnOrder, (next) => (columnOrder = next)),
      onGroupingChange: (updater) =>
        applyStateUpdater(
          updater,
          groupingState,
          (next) => (groupingState = next),
        ),
      onExpandedChange: (updater) =>
        applyStateUpdater(updater, expanded, (next) => (expanded = next)),
      onColumnSizingChange: (updater) =>
        applyStateUpdater(
          updater,
          columnSizing,
          (next) => (columnSizing = next),
        ),
      serverSide: serverSideConfig,
      enableResizing: resizable,
    }),
  );

  const headerGroups = $derived(table.getHeaderGroups());
  const rowModel = $derived(table.getRowModel());
  // Virtualizer for large datasets
  const virtualStore = $derived(
    virtualized && scrollContainer
      ? createVirtualizer({
          count: rowModel.rows.length,
          getScrollElement: () => scrollContainer,
          estimateSize: () => (effectiveDensity === "compact" ? 40 : 56),
          overscan: 10,
        })
      : readable(null),
  );

  const virtualizer = $derived($virtualStore);
  const filteredRowCount = $derived(
    serverSide ? rowCount : table.getFilteredRowModel().rows.length,
  );
  const pageCount = $derived(
    getPageCount(filteredRowCount, pagination.pageSize),
  );
  const selectedCount = $derived(Object.keys(rowSelection).length);

  let focusedCell = $state<{ rowId: string; columnId: string } | null>(null);
  function handleKeydown(event: KeyboardEvent) {
    if (event.target !== event.currentTarget) return;
    const keyboard = createKeyboardNavigation({
      table,
      onRowSelect: toggleRow,
      onSelectAll: toggleSelectAll,
    });
    keyboard.setFocusedCell(focusedCell);
    keyboard.handleKeydown(event);
    focusedCell = keyboard.focusedCell;
  }
  const clip = $derived(clipboard ? createClipboard({ table }) : null);
  async function handleCopy() {
    if (clip) await clip.copySelectedRows();
  }

  async function handlePaste() {
    if (clip) await clip.pasteFromClipboard();
  }

  const selectAllChecked = $derived(
    rowModel.rows.length > 0 &&
      rowModel.rows.every((row) => rowSelection[row.id] === true),
  );

  function toggleColumnVisibility(columnId: string, visible: boolean) {
    columnVisibility = { ...columnVisibility, [columnId]: visible };
  }

  function toggleSelectAll() {
    if (!selectable) return;
    const next = { ...rowSelection };
    for (const row of rowModel.rows) {
      if (selectAllChecked) delete next[row.id];
      else next[row.id] = true;
    }
    setSelection(next);
  }
  function toggleRow(id: string) {
    if (!selectable) return;
    const next = { ...rowSelection };
    if (next[id] === true) delete next[id];
    else next[id] = true;
    setSelection(next);
  }
  $effect(() => {
    if (pageSize !== lastPageSizeProp) {
      lastPageSizeProp = pageSize;
      pagination = resolvePagination(pagination, filteredRowCount, {
        pageIndex: 0,
        pageSize,
      });
    }
  });

  $effect(() => {
    if (!serverSide) {
      const next = resolvePagination(pagination, filteredRowCount);
      if (
        next.pageIndex !== pagination.pageIndex ||
        next.pageSize !== pagination.pageSize
      ) {
        pagination = next;
      }
    }
  });

  let searchTimer: ReturnType<typeof setTimeout> | undefined;
  onDestroy(() => clearTimeout(searchTimer));

  function setGlobalFilter(value: string) {
    globalFilter = value;
    if (searchTimer) clearTimeout(searchTimer);

    if (serverSide) {
      searchTimer = setTimeout(() => {
        onFilterChange?.({ globalFilter: value });
      }, debounceMs);
    } else {
      pagination = resolvePagination(pagination, filteredRowCount, {
        pageIndex: 0,
      });
    }
  }

  function applyStateUpdater<T>(
    updater: T | ((previous: T) => T),
    current: T,
    set: (next: T) => void,
  ) {
    set(
      typeof updater === "function"
        ? (updater as (previous: T) => T)(current)
        : updater,
    );
  }
  function handleSort(columnId: string, direction: "asc" | "desc" | null) {
    const nextSorting =
      direction === null ? [] : [{ id: columnId, desc: direction === "desc" }];
    sorting = nextSorting;
    if (serverSide) onSortingChange?.(nextSorting);
    else
      pagination = resolvePagination(pagination, filteredRowCount, {
        pageIndex: 0,
      });
  }

  function handlePin(columnId: string, side: "start" | "end" | null) {
    const next = {
      start: [...columnPinning.start],
      end: [...columnPinning.end],
    };
    next.start = next.start.filter((id) => id !== columnId);
    next.end = next.end.filter((id) => id !== columnId);
    if (side === "start") next.start.push(columnId);
    else if (side === "end") next.end.push(columnId);
    columnPinning = next;
    onColumnPinningChange?.(next);
  }

  function handleHide(columnId: string) {
    const col = table.getColumn(columnId);
    if (col) col.toggleVisibility(false);
  }

  function handleColumnReorder(fromId: string, toId: string) {
    const currentOrder =
      columnOrder.length > 0
        ? columnOrder
        : table.getAllLeafColumns().map((col) => col.id);
    const fromIdx = currentOrder.indexOf(fromId);
    const toIdx = currentOrder.indexOf(toId);
    if (fromIdx === -1 || toIdx === -1) return;
    const next = [...currentOrder];
    next.splice(fromIdx, 1);
    next.splice(toIdx, 0, fromId);
    columnOrder = next;
    onColumnReorder?.({ fromId, toId });
  }

  function handleColumnFilter(columnId: string, filterValue: unknown) {
    const col = table.getColumn(columnId);
    if (col) {
      col.setFilterValue(filterValue);
      onColumnFilterChange?.({ columnId, filterValue });
    }
  }

  function isExpanded(id: string) {
    return expanded === true || !!expanded[id];
  }
  function toggleExpand(rowId: string) {
    const next: Record<string, boolean> =
      expanded === true
        ? Object.fromEntries(rowModel.rows.map((r) => [r.id, true]))
        : { ...expanded };
    if (next[rowId]) delete next[rowId];
    else next[rowId] = true;
    expanded = next;
    onExpandedChange?.(next);
  }

  function goToPage(pageIndex: number) {
    const next = resolvePagination(pagination, filteredRowCount, { pageIndex });
    pagination = next;
    if (serverSide) onPaginationChange?.(next);
  }

  function setPageSize(value: string) {
    const next = resolvePagination(pagination, filteredRowCount, {
      pageIndex: 0,
      pageSize: Number(value),
    });
    pagination = next;
    if (serverSide) onPaginationChange?.(next);
  }

  const selectedRows = $derived(
    exportable && selectedCount
      ? table
          .getFilteredRowModel()
          .rows.filter((row) => rowSelection[row.id] === true)
      : [],
  );

  function exportToCSV(selectedOnly = false) {
    if (selectedOnly && selectedRows.length !== selectedCount) return;
    const rows = selectedOnly ? selectedRows : table.getFilteredRowModel().rows;
    if (!rows.length) return;
    const activeHeaders = table
      .getAllLeafColumns()
      .filter(
        (col) => col.getIsVisible() && typeof col.columnDef.header === "string",
      );
    const headerRow = activeHeaders
      .map((col) => `"${String(col.columnDef.header).replaceAll('"', '""')}"`)
      .join(",");
    const dataRows = rows.map((row) =>
      activeHeaders
        .map((col) => {
          const value = row.getValue(col.id);
          return `"${value !== undefined && value !== null ? String(value).replaceAll('"', '""') : ""}"`;
        })
        .join(","),
    );
    const csvContent = [headerRow, ...dataRows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `${title?.toLowerCase().replaceAll(" ", "_") || "export"}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onExport?.(
      "csv",
      rows.map((r) => r.original),
    );
  }

  function escapeCell(value: unknown) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  }

  function exportToExcel() {
    const rows = table.getFilteredRowModel().rows;
    if (!rows.length) return;
    const activeHeaders = table
      .getAllLeafColumns()
      .filter(
        (col) => col.getIsVisible() && typeof col.columnDef.header === "string",
      );
    const headerCells = activeHeaders
      .map(
        (col) =>
          `<th style="font-weight:bold;background:#f0f0f0;padding:6px 8px;border:1px solid #ccc;">${escapeCell(col.columnDef.header)}</th>`,
      )
      .join("");
    const dataRows = rows
      .map((row) => {
        const cells = activeHeaders
          .map((col) => {
            const value = row.getValue(col.id);
            return `<td style="padding:6px 8px;border:1px solid #ccc;">${escapeCell(value)}</td>`;
          })
          .join("");
        return `<tr>${cells}</tr>`;
      })
      .join("");
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
      <head><meta charset="UTF-8"></head>
      <body><table border="1" cellpadding="0" cellspacing="0">
        <thead><tr>${headerCells}</tr></thead>
        <tbody>${dataRows}</tbody>
      </table></body></html>`;
    const blob = new Blob([html], { type: "application/vnd.ms-excel" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `${title?.toLowerCase().replaceAll(" ", "_") || "export"}.xls`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onExport?.(
      "xlsx",
      rows.map((r) => r.original),
    );
  }
</script>

<div
  class="min-w-0 max-w-full overflow-hidden rounded-xl border border-[var(--ui-border)] bg-[var(--ui-card)] shadow-sm"
>
  <!-- Header -->
  {#if title || description || searchable}
    <div
      class="flex min-w-0 flex-col gap-4 border-b border-[var(--ui-border)] bg-[var(--ui-card)] p-5 sm:p-6 xl:flex-row xl:items-center xl:justify-between"
    >
      <div class="min-w-0 space-y-1">
        {#if title}
          <h3
            class="break-words text-lg font-bold tracking-tight text-[var(--ui-foreground)]"
          >
            {title}
          </h3>
        {/if}
        {#if description}
          <p class="break-words text-sm text-[var(--ui-muted-foreground)]">
            {description}
          </p>
        {/if}
      </div>

      <div class="flex flex-wrap items-center gap-3">
        {#if searchable}
          <label class="relative block min-w-0 max-w-full sm:w-64">
            <Search
              class="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[var(--ui-muted-foreground)]"
            />
            <input
              value={globalFilter}
              placeholder={searchPlaceholder}
              class="h-10 w-full rounded-lg border border-[var(--ui-input)] bg-[var(--ui-background)] pl-10 pr-4 text-sm text-[var(--ui-foreground)] outline-none transition-colors placeholder:text-[var(--ui-muted-foreground)]/60 focus:border-[var(--ui-primary)]/40 focus:ring-2 focus:ring-[var(--ui-ring)]/20"
              oninput={(e) =>
                setGlobalFilter((e.currentTarget as HTMLInputElement).value)}
            />
          </label>
        {/if}

        {#if columnToggle}
          <div class="relative">
            <Button
              variant="outline"
              size="sm"
              onclick={() => (showColumnsDropdown = !showColumnsDropdown)}
              class="flex h-10 items-center gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-card)] px-3 text-xs font-medium text-[var(--ui-muted-foreground)] transition-colors hover:bg-[var(--ui-secondary)] hover:text-[var(--ui-foreground)]"
            >
              Columns <ChevronDown class="size-3.5" />
            </Button>
            {#if showColumnsDropdown}
              <button
                type="button"
                class="fixed inset-0 z-40 bg-transparent"
                onclick={() => (showColumnsDropdown = false)}
                aria-label="Close"
              ></button>
              <div
                class="absolute right-0 z-50 mt-1.5 w-52 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-card)] p-2 shadow-lg"
              >
                {#each table.getAllLeafColumns() as column (column.id)}
                  {#if typeof column.columnDef.header === "string"}
                    <label
                      class="flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[var(--ui-muted-foreground)] hover:bg-[var(--ui-secondary)] hover:text-[var(--ui-foreground)]"
                    >
                      <input
                        type="checkbox"
                        checked={column.getIsVisible()}
                        onchange={(e) =>
                          toggleColumnVisibility(
                            column.id,
                            e.currentTarget.checked,
                          )}
                        class="size-3.5 rounded border-[var(--ui-input)] text-[var(--ui-primary)]"
                      />
                      <span>{column.columnDef.header}</span>
                    </label>
                  {/if}
                {/each}
              </div>
            {/if}
          </div>
        {/if}

        {#if densityToggle}
          <div
            class="flex items-center rounded-lg border border-[var(--ui-border)] bg-[var(--ui-card)] p-1"
          >
            <button
              type="button"
              onclick={() => (density = "compact")}
              class="rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors {effectiveDensity ===
              'compact'
                ? 'bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] shadow-sm'
                : 'text-[var(--ui-muted-foreground)] hover:bg-[var(--ui-secondary)] hover:text-[var(--ui-foreground)]'}"
              >Compact</button
            >
            <button
              type="button"
              onclick={() => (density = "spacious")}
              class="rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors {effectiveDensity ===
              'spacious'
                ? 'bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] shadow-sm'
                : 'text-[var(--ui-muted-foreground)] hover:bg-[var(--ui-secondary)] hover:text-[var(--ui-foreground)]'}"
              >Normal</button
            >
          </div>
        {/if}

        {#if exportable}
          <DropdownMenu.Root>
            <DropdownMenu.Trigger
              type="button"
              class="inline-flex h-8 items-center rounded-md border border-[var(--ui-border)] px-3 text-sm"
            >
              <Download class="size-3.5 mr-1.5" /> Export
            </DropdownMenu.Trigger>
            <DropdownMenu.Content class="w-40">
              <DropdownMenu.Item value="csv" onSelect={() => exportToCSV()}>
                <FileText class="size-4 mr-2" /> CSV
              </DropdownMenu.Item>
              <DropdownMenu.Item value="xlsx" onSelect={exportToExcel}>
                <FileSpreadsheet class="size-4 mr-2" /> Excel
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        {/if}

        {#if actions}
          {@render actions()}
        {/if}
      </div>
    </div>
  {/if}

  <!-- Quick Filter Chips Bar -->
  {#if quickFilters.length > 0}
    <div
      class="flex flex-wrap items-center gap-2 border-b border-[var(--ui-border)] bg-[var(--ui-card)]/50 px-5 py-2.5 sm:px-6"
    >
      <span class="text-xs font-semibold text-[var(--ui-muted-foreground)] mr-1"
        >Quick Filters:</span
      >
      {#each quickFilters as qf (qf.id)}
        {@const isActive = columnFilters.some(
          (f) => f.id === qf.id && f.value === qf.value,
        )}
        <button
          type="button"
          onclick={() =>
            handleColumnFilter(qf.id, isActive ? undefined : qf.value)}
          class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer {isActive
            ? 'bg-[var(--ui-primary)] text-[var(--ui-primary-foreground)] shadow-xs'
            : 'bg-[var(--ui-secondary)] text-[var(--ui-foreground)] hover:bg-[var(--ui-muted)] border border-[var(--ui-border)]'}"
        >
          {qf.label}
          {#if isActive}
            <span class="ml-0.5 text-[10px] font-bold">×</span>
          {/if}
        </button>
      {/each}
      {#if columnFilters.length > 0}
        <button
          type="button"
          onclick={() => {
            columnFilters = [];
          }}
          class="ml-auto text-xs font-medium text-[var(--ui-muted-foreground)] hover:text-[var(--ui-foreground)] transition-colors cursor-pointer"
        >
          Reset
        </button>
      {/if}
    </div>
  {/if}

  <!-- Bulk Actions Bar -->
  {#if selectedCount > 0}
    <div
      class="flex items-center gap-3 border-b border-[var(--ui-primary)]/20 bg-[var(--ui-primary)]/5 px-6 py-3 text-sm font-medium text-[var(--ui-primary)]"
    >
      <span>{selectedCount} selected</span>
      <div class="ml-auto flex items-center gap-2">
        {#if clipboard}
          <Button variant="ghost" size="sm" onclick={handleCopy}>
            <Copy class="size-3.5" /> Copy
          </Button>
          <Button variant="ghost" size="sm" onclick={handlePaste}>
            <ClipboardPaste class="size-3.5" /> Paste
          </Button>
        {/if}
        {#if exportable}
          <Button
            variant="outline"
            size="sm"
            class="gap-1.5 h-8 text-xs"
            disabled={selectedRows.length !== selectedCount}
            title={selectedRows.length !== selectedCount
              ? "Load all selected rows and clear filters to export"
              : undefined}
            onclick={() => exportToCSV(true)}
          >
            <Download class="size-3" /> Export Selected
          </Button>
        {/if}
        {#if bulkActions}
          {@render bulkActions({ selectedIds: Object.keys(rowSelection) })}
        {/if}
        <Button
          variant="ghost"
          size="sm"
          onclick={() => setSelection({})}
          class="text-xs h-8">Clear</Button
        >
      </div>
    </div>
  {/if}

  <!-- Grouping Bar -->
  {#if grouping}
    <div class="border-b border-[var(--ui-border)] px-5 py-2 sm:px-6">
      <DataTableGroupBar
        columns={table.getAllLeafColumns()}
        grouping={groupingState}
        onGroupingChange={(g) => {
          groupingState = g;
        }}
      />
    </div>
  {/if}

  <!-- Mobile Card View (< sm breakpoint when mobileCardView = true) -->
  {#if mobileCardView}
    <div
      class="block sm:hidden divide-y divide-[var(--ui-border)] bg-[var(--ui-card)]"
    >
      {#if loading}
        {#each [1, 2, 3] as idx (idx)}
          <div class="p-4 space-y-2">
            <Skeleton class="h-5 w-1/3" />
            <Skeleton class="h-4 w-full" />
            <Skeleton class="h-4 w-2/3" />
          </div>
        {/each}
      {:else if filteredRowCount === 0}
        <div class="p-8 text-center text-sm text-[var(--ui-muted-foreground)]">
          {emptyMessage}
        </div>
      {:else}
        {#each rowModel.rows as row (row.id)}
          <div
            class="p-4 space-y-2.5 transition-colors {rowSelection[row.id]
              ? 'bg-[var(--ui-primary)]/5'
              : ''}"
          >
            <div class="flex items-center justify-between">
              {#if selectable}
                <label class="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!rowSelection[row.id]}
                    onchange={() => toggleRow(row.id)}
                    class="size-4 rounded border-[var(--ui-input)] text-[var(--ui-primary)]"
                  />
                  <span
                    class="text-xs font-semibold text-[var(--ui-muted-foreground)]"
                    >Select</span
                  >
                </label>
              {/if}

              {#if expandable}
                <Button
                  variant="ghost"
                  size="sm"
                  class="ml-auto h-7 px-2 text-xs gap-1"
                  onclick={() => toggleExpand(row.id)}
                >
                  <ChevronDown
                    class="size-3.5 transition-transform {isExpanded(row.id)
                      ? 'rotate-180'
                      : ''}"
                  />
                  <span>{isExpanded(row.id) ? "Less" : "Details"}</span>
                </Button>
              {/if}
            </div>

            <div class="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              {#each row.getVisibleCells() as tableCell (tableCell.id)}
                {@const colHeader = tableCell.column.columnDef.header}
                <div class="flex flex-col">
                  <span
                    class="text-[10px] font-semibold text-[var(--ui-muted-foreground)] uppercase tracking-wider"
                  >
                    {typeof colHeader === "string"
                      ? colHeader
                      : tableCell.column.id}
                  </span>
                  <span
                    class="font-medium text-[var(--ui-foreground)] mt-0.5 truncate"
                  >
                    {#if cell}
                      {@render cell({
                        row: row.original,
                        columnId: tableCell.column.id,
                        value: tableCell.getValue(),
                      })}
                    {:else}
                      {tableCell.getValue() ?? "-"}
                    {/if}
                  </span>
                </div>
              {/each}
            </div>

            {#if expandable && isExpanded(row.id) && detail}
              <div
                class="mt-3 pt-3 border-t border-[var(--ui-border)]/70 bg-[var(--ui-secondary)]/20 p-3 rounded-lg"
              >
                {@render detail({ row: row.original, rowIndex: row.index })}
              </div>
            {/if}
          </div>
        {/each}
      {/if}
    </div>
  {/if}

  <!-- Desktop Table (hidden on mobile if mobileCardView is true) -->
  <div
    class="max-w-full overflow-x-auto {mobileCardView ? 'hidden sm:block' : ''}"
    bind:this={tableContainer}
    onkeydown={keyboardNav ? handleKeydown : undefined}
    oncontextmenu={(e) => {
      if (!contextMenu) return;
      e.preventDefault();
      contextMenuPos = { x: e.clientX, y: e.clientY };
      showContextMenu = true;
    }}
    tabindex={keyboardNav ? 0 : undefined}
    role="grid"
    aria-label={title || "Data table"}
  >
    {#if virtualized}
      <div
        bind:this={scrollContainer}
        class="overflow-auto"
        style="height: {virtualHeight}px;"
      >
        <table
          class="{responsive
            ? 'min-w-[600px] sm:min-w-full'
            : 'min-w-full'} text-sm tabular-nums"
          style="height: {virtualizer?.getTotalSize() ?? 0}px;"
        >
          <DataTableHeader
            {headerGroups}
            {selectable}
            {selectAllChecked}
            density={effectiveDensity}
            onToggleSelectAll={toggleSelectAll}
            onSort={handleSort}
            onPin={handlePin}
            onHide={handleHide}
            onFilter={handleColumnFilter}
            onColumnReorder={handleColumnReorder}
            {floatingFilter}
          />
          <tbody
            class="relative"
            style="height: {virtualizer?.getTotalSize() ?? 0}px;"
          >
            {#if loading}
              {#each [1, 2, 3, 4, 5] as idx (idx)}
                <tr>
                  <td
                    colspan={table.getAllLeafColumns().length +
                      (selectable ? 1 : 0) +
                      (expandable ? 1 : 0)}
                    class="px-6 py-3"
                  >
                    <Skeleton class="h-8 w-full" />
                  </td>
                </tr>
              {/each}
            {:else if filteredRowCount === 0}
              <tr>
                <td
                  colspan={table.getAllLeafColumns().length +
                    (selectable ? 1 : 0) +
                    (expandable ? 1 : 0)}
                  class="px-6 py-12 text-center"
                >
                  <div class="flex flex-col items-center gap-3">
                    <p class="text-sm font-medium text-[var(--ui-foreground)]">
                      {emptyMessage}
                    </p>
                    {#if emptyDescription}
                      <p class="text-sm text-[var(--ui-muted-foreground)]">
                        {emptyDescription}
                      </p>
                    {/if}
                    {#if emptyAction}
                      {#if emptyAction.href}
                        <a
                          href={emptyAction.href}
                          class="inline-flex items-center gap-2 rounded-lg bg-[var(--ui-primary)] px-4 py-2 text-sm font-medium text-[var(--ui-primary-foreground)] transition-colors hover:bg-[var(--ui-primary)]/90"
                        >
                          <Plus class="size-4" />
                          {emptyAction.label}
                        </a>
                      {:else}
                        <Button
                          onclick={emptyAction.onclick}
                          size="sm"
                          class="gap-2"
                        >
                          <Plus class="size-4" />
                          {emptyAction.label}
                        </Button>
                      {/if}
                    {/if}
                  </div>
                </td>
              </tr>
            {:else if virtualizer}
              {#each virtualizer.getVirtualItems() as virtualRow (virtualRow.key)}
                {@const row = rowModel.rows[virtualRow.index]}
                <tr
                  class="absolute w-full border-t border-[var(--ui-border)]/70 transition-colors hover:bg-[var(--ui-secondary)]/45 {selectable
                    ? 'cursor-pointer'
                    : ''} {rowSelection[row.id]
                    ? 'bg-[var(--ui-primary)]/5'
                    : ''}"
                  style="height: {virtualRow.size}px; transform: translateY({virtualRow.start}px);"
                  onclick={selectable ? () => toggleRow(row.id) : undefined}
                >
                  {#if selectable}
                    <td
                      class="w-12 px-4 align-middle {effectiveDensity ===
                      'compact'
                        ? 'py-2'
                        : 'py-4'}"
                    >
                      <input
                        type="checkbox"
                        checked={!!rowSelection[row.id]}
                        onchange={() => toggleRow(row.id)}
                        onclick={(e) => e.stopPropagation()}
                        class="size-4 rounded border-[var(--ui-input)] text-[var(--ui-primary)]"
                        aria-label="Select row"
                      />
                    </td>
                  {/if}
                  {#each row.getVisibleCells() as tableCell (tableCell.id)}
                    <td
                      class="px-4 align-middle text-sm font-medium text-[var(--ui-foreground)] {effectiveDensity ===
                      'compact'
                        ? 'py-2'
                        : 'py-4'}"
                    >
                      {tableCell.getValue() ?? "-"}
                    </td>
                  {/each}
                </tr>
              {/each}
            {/if}
          </tbody>
          {#if showSummaries && summaries}
            <tfoot
              class="border-t border-[var(--ui-border)] bg-[var(--ui-muted)]"
            >
              <tr>
                {#each table.getAllLeafColumns() as column (column.id)}
                  {#if column.getIsVisible()}
                    <td
                      class="px-4 py-2.5 text-xs font-medium text-[var(--ui-muted-foreground)]"
                    >
                      {summaries[column.id]?.(
                        table
                          .getFilteredRowModel()
                          .rows.map((row) => row.getValue(column.id)),
                      ) ?? ""}
                    </td>
                  {/if}
                {/each}
              </tr>
            </tfoot>
          {/if}
        </table>
      </div>
    {:else}
      <table
        class="{responsive
          ? 'min-w-[600px] sm:min-w-full'
          : 'min-w-full'} text-sm tabular-nums"
      >
        <DataTableHeader
          {headerGroups}
          {selectable}
          {selectAllChecked}
          density={effectiveDensity}
          onToggleSelectAll={toggleSelectAll}
          onSort={handleSort}
          onPin={handlePin}
          onHide={handleHide}
          onFilter={handleColumnFilter}
          onColumnReorder={handleColumnReorder}
          {headerCell}
          {floatingFilter}
        />
        <tbody>
          {#each rowModel.rows.filter( (r) => pinnedRowIds.includes(r.id) ) as row, idx (row.id)}
            <DataTableRow
              {row}
              {selectable}
              isSelected={!!rowSelection[row.id]}
              onToggleSelect={toggleRow}
              {cell}
              density={effectiveDensity}
              expanded={isExpanded(row.id)}
              onExpandToggle={toggleExpand}
              {detail}
              canExpand={expandable}
              {editableColumns}
              rowClass={rowClass?.(row.original)}
              onCellEdit={(rowId, columnId, value) =>
                onCellEdit?.({ rowId, columnId, value })}
              columnCount={table.getAllLeafColumns().length}
              isPinned={true}
              pinnedOffset={idx * (effectiveDensity === "compact" ? 36 : 48)}
              {focusedCell}
            />
          {/each}
          {#each rowModel.rows.filter((r) => !pinnedRowIds.includes(r.id)) as row (row.id)}
            <DataTableRow
              {row}
              {selectable}
              isSelected={!!rowSelection[row.id]}
              onToggleSelect={toggleRow}
              {cell}
              density={effectiveDensity}
              expanded={isExpanded(row.id)}
              onExpandToggle={toggleExpand}
              {detail}
              canExpand={expandable}
              {editableColumns}
              rowClass={rowClass?.(row.original)}
              onCellEdit={(rowId, columnId, value) =>
                onCellEdit?.({ rowId, columnId, value })}
              columnCount={table.getAllLeafColumns().length}
              {focusedCell}
            />
          {/each}

          {#if loading}
            {#each [1, 2, 3, 4, 5] as idx (idx)}
              <tr>
                <td
                  colspan={table.getAllLeafColumns().length +
                    (selectable ? 1 : 0) +
                    (expandable ? 1 : 0)}
                  class="px-6 py-3"
                >
                  <Skeleton class="h-8 w-full" />
                </td>
              </tr>
            {/each}
          {:else if filteredRowCount === 0}
            <tr>
              <td
                colspan={table.getAllLeafColumns().length +
                  (selectable ? 1 : 0) +
                  (expandable ? 1 : 0)}
                class="px-6 py-12 text-center"
              >
                <div class="flex flex-col items-center gap-3">
                  <p class="text-sm font-medium text-[var(--ui-foreground)]">
                    {emptyMessage}
                  </p>
                  {#if emptyDescription}
                    <p class="text-sm text-[var(--ui-muted-foreground)]">
                      {emptyDescription}
                    </p>
                  {/if}
                  {#if emptyAction}
                    {#if emptyAction.href}
                      <a
                        href={emptyAction.href}
                        class="inline-flex items-center gap-2 rounded-lg bg-[var(--ui-primary)] px-4 py-2 text-sm font-medium text-[var(--ui-primary-foreground)] transition-colors hover:bg-[var(--ui-primary)]/90"
                      >
                        <Plus class="size-4" />
                        {emptyAction.label}
                      </a>
                    {:else}
                      <Button
                        onclick={emptyAction.onclick}
                        size="sm"
                        class="gap-2"
                      >
                        <Plus class="size-4" />
                        {emptyAction.label}
                      </Button>
                    {/if}
                  {/if}
                </div>
              </td>
            </tr>
          {/if}
        </tbody>
        {#if showSummaries && summaries}
          <tfoot
            class="border-t border-[var(--ui-border)] bg-[var(--ui-muted)]"
          >
            <tr>
              {#each table.getAllLeafColumns() as column (column.id)}
                {#if column.getIsVisible()}
                  <td
                    class="px-4 py-2.5 text-xs font-medium text-[var(--ui-muted-foreground)]"
                  >
                    {summaries[column.id]?.(
                      table
                        .getFilteredRowModel()
                        .rows.map((row) => row.getValue(column.id)),
                    ) ?? ""}
                  </td>
                {/if}
              {/each}
            </tr>
          </tfoot>
        {/if}
      </table>
    {/if}
  </div>

  {#if showContextMenu && contextMenu}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <div
      class="fixed inset-0 z-50 bg-transparent"
      onclick={() => (showContextMenu = false)}
    ></div>
    <div
      class="fixed z-50 min-w-[160px] rounded-lg border border-[var(--ui-border)] bg-[var(--ui-popover)] p-1 text-xs text-[var(--ui-popover-foreground)] shadow-lg animate-in fade-in-50"
      style="left: {contextMenuPos.x}px; top: {contextMenuPos.y}px;"
    >
      <button
        type="button"
        onclick={async () => {
          await handleCopy();
          showContextMenu = false;
        }}
        class="flex w-full items-center px-2.5 py-1.5 rounded-sm hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-foreground)] cursor-pointer"
      >
        Copy Selection (Ctrl+C)
      </button>
      {#if exportable}
        <button
          type="button"
          onclick={() => {
            exportToCSV();
            showContextMenu = false;
          }}
          class="flex w-full items-center px-2.5 py-1.5 rounded-sm hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-foreground)] cursor-pointer"
        >
          Export CSV
        </button>
        <button
          type="button"
          onclick={() => {
            exportToExcel();
            showContextMenu = false;
          }}
          class="flex w-full items-center px-2.5 py-1.5 rounded-sm hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-foreground)] cursor-pointer"
        >
          Export Excel (.xls)
        </button>
      {/if}
      <div class="my-1 h-px bg-[var(--ui-border)]"></div>
      <button
        type="button"
        onclick={() => {
          setSelection({});
          showContextMenu = false;
        }}
        class="flex w-full items-center px-2.5 py-1.5 rounded-sm hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-foreground)] cursor-pointer text-[var(--ui-muted-foreground)]"
      >
        Clear Selection
      </button>
    </div>
  {/if}

  <!-- Status Bar -->
  {#if statusBar}
    <DataTableStatusBar
      rowCount={filteredRowCount}
      {selectedCount}
      {sorting}
      {columnFilters}
      {tableId}
      actions={statusActions}
    />
  {/if}

  <!-- Pagination -->
  {#if customPagination}
    {@render customPagination({
      pagination,
      rowCount: filteredRowCount,
      onPageChange: goToPage,
      onPageSizeChange: (s) => setPageSize(String(s)),
    })}
  {:else}
    <DataTablePagination
      {pagination}
      rowCount={filteredRowCount}
      {pageSizeOptions}
      onPageChange={goToPage}
      onPageSizeChange={(size) => setPageSize(String(size))}
    />
  {/if}
</div>
