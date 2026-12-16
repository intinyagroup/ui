<script lang="ts" generics="TData extends RowData">
  import type { RowData } from "@tanstack/table-core";
  import type { coreFeatures } from "@intinyagroup/grid-core";
  import type {
    Header,
    HeaderGroup,
    Column,
    ColumnPinningState,
  } from "@tanstack/table-core";
  import { ArrowUp, ArrowDown, ArrowUpDown, GripVertical } from "lucide-svelte";
  import DataTableColumnMenu from "./DataTableColumnMenu.svelte";
  import DataTableFilter from "./DataTableFilter.svelte";
  import type { DataTableMeta } from "@intinyagroup/grid-core";

  let {
    headerGroups,
    selectable,
    selectAllChecked,
    onToggleSelectAll,
    onSort,
    onPin,
    onHide,
    onFilter,
    onColumnReorder,
    headerCell,
    floatingFilter = false,
    density = "spacious",
  }: {
    headerGroups: HeaderGroup<typeof coreFeatures, TData>[];
    selectable: boolean;
    selectAllChecked: boolean;
    onToggleSelectAll: () => void;
    onSort: (columnId: string, direction: "asc" | "desc" | null) => void;
    onPin: (columnId: string, side: "start" | "end" | null) => void;
    onHide: (columnId: string) => void;
    onFilter: (columnId: string, filterValue: unknown) => void;
    onColumnReorder: (fromId: string, toId: string) => void;
    headerCell?: import("svelte").Snippet<
      [{ columnId: string; header: string; canSort: boolean }]
    >;
    floatingFilter?: boolean;
    density?: "compact" | "spacious";
  } = $props();

  let dragColumnId = $state<string | null>(null);
  let dropTargetId = $state<string | null>(null);

  function columnAlign(
    columnDefOrMeta:
      DataTableMeta<TData> | { meta?: DataTableMeta<TData> } | undefined,
  ): DataTableMeta<TData>["align"] {
    if (!columnDefOrMeta) return undefined;
    if ("align" in columnDefOrMeta) return columnDefOrMeta.align;
    const meta = "meta" in columnDefOrMeta ? columnDefOrMeta.meta : undefined;
    return meta && typeof meta === "object" ? meta.align : undefined;
  }

  function handleDragStart(e: DragEvent, columnId: string) {
    dragColumnId = columnId;
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", columnId);
    }
  }

  function handleDragOver(e: DragEvent, columnId: string) {
    e.preventDefault();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = "move";
    }
    dropTargetId = columnId;
  }

  function handleDragLeave() {
    dropTargetId = null;
  }

  function handleDrop(e: DragEvent, columnId: string) {
    e.preventDefault();
    if (dragColumnId && dragColumnId !== columnId) {
      onColumnReorder(dragColumnId, columnId);
    }
    dragColumnId = null;
    dropTargetId = null;
  }

  function handleDragEnd() {
    dragColumnId = null;
    dropTargetId = null;
  }
</script>

<thead
  class="sticky top-0 z-20 bg-[var(--ui-secondary)]/80 text-left text-[11px] font-semibold text-[var(--ui-muted-foreground)] backdrop-blur-md"
>
  {#each headerGroups as headerGroup (headerGroup.id)}
    <tr>
      {#if selectable}
        <th class="w-12 px-4 py-3">
          <input
            type="checkbox"
            checked={selectAllChecked}
            onchange={onToggleSelectAll}
            class="size-4 rounded border-[var(--ui-input)] text-[var(--ui-primary)]"
            aria-label="Select all"
          />
        </th>
      {/if}
      {#each headerGroup.headers as header (header.id)}
        {@const column = header.column}
        {@const isPinnedLeft = column.getIsPinned() === "start"}
        {@const isPinnedRight = column.getIsPinned() === "end"}
        {@const canSort = column.getCanSort()}
        {@const currentSort = column.getIsSorted()}
        {@const meta = column.columnDef.meta as
          DataTableMeta<TData> | undefined}

        <th
          class="px-4 py-3 transition-all relative select-none
            {isPinnedLeft
            ? 'pinned-left bg-[var(--ui-card)] z-30 border-r border-[var(--ui-border)]'
            : ''}
            {isPinnedRight
            ? 'pinned-right bg-[var(--ui-card)] z-30 border-l border-[var(--ui-border)]'
            : ''}
            {canSort
            ? 'cursor-pointer hover:bg-[var(--ui-secondary)] hover:text-[var(--ui-foreground)]'
            : ''}
            {meta?.headerClassName ?? ''}
            {columnAlign(meta) === 'right' ? 'text-right' : ''}
            {dragColumnId === column.id ? 'opacity-40 scale-95' : ''}
            {dropTargetId === column.id
            ? 'bg-[var(--ui-primary)]/10 ring-2 ring-inset ring-[var(--ui-primary)]'
            : ''}
            {density === 'compact' ? 'py-2' : 'py-3'}"
          aria-sort={currentSort === "asc"
            ? "ascending"
            : currentSort === "desc"
              ? "descending"
              : undefined}
          onclick={(e) => {
            if (
              !canSort ||
              (e.target instanceof Element &&
                e.target.closest(
                  "button,input,a,select,textarea,[role=button],[data-resize]",
                ))
            )
              return;
            onSort(
              column.id,
              currentSort === "asc"
                ? "desc"
                : currentSort === "desc"
                  ? null
                  : "asc",
            );
          }}
          draggable="true"
          ondragstart={(e) => handleDragStart(e, column.id)}
          ondragover={(e) => handleDragOver(e, column.id)}
          ondragleave={handleDragLeave}
          ondrop={(e) => handleDrop(e, column.id)}
          ondragend={handleDragEnd}
        >
          {#if !header.isPlaceholder}
            <div
              class="flex items-center gap-2 {meta?.align === 'right'
                ? 'justify-end'
                : ''}"
            >
              {#if canSort}
                <GripVertical
                  class="size-3.5 opacity-30 cursor-grab active:cursor-grabbing shrink-0"
                />
              {/if}

              <span class="inline-flex items-center gap-1.5 min-w-0">
                {#if headerCell}
                  {@render headerCell({
                    columnId: column.id,
                    header:
                      typeof column.columnDef.header === "string"
                        ? column.columnDef.header
                        : column.id,
                    canSort: !!canSort,
                  })}
                {:else if typeof column.columnDef.header === "string"}
                  {column.columnDef.header}
                {/if}
                {#if canSort}
                  {#if currentSort === "asc"}
                    <ArrowUp class="size-3 text-[var(--ui-primary)] shrink-0" />
                  {:else if currentSort === "desc"}
                    <ArrowDown
                      class="size-3 text-[var(--ui-primary)] shrink-0"
                    />
                  {:else}
                    <ArrowUpDown class="size-3 opacity-20 shrink-0" />
                  {/if}
                {/if}
              </span>
              <div class="flex items-center gap-1 shrink-0">
                <DataTableFilter
                  {column}
                  onFilterChange={(val) => onFilter(column.id, val)}
                />
                <DataTableColumnMenu
                  {column}
                  onSort={(dir) => onSort(column.id, dir)}
                  onPin={(side) => onPin(column.id, side)}
                  onHide={() => onHide(column.id)}
                  onFilter={() => onFilter(column.id, undefined)}
                  isFiltered={column.getIsFiltered()}
                />
              </div>
            </div>
          {/if}
          <!-- Resize handle -->
          {#if column.getCanResize && column.getCanResize()}
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <div
              class="absolute -right-1 top-0 h-full w-2.5 cursor-col-resize select-none touch-none flex items-center justify-center group/resize z-20"
              data-resize=""
              onmousedown={header.getResizeHandler()}
              ontouchstart={header.getResizeHandler()}
            >
              <div
                class="h-4/5 w-0.5 rounded-full transition-colors group-hover/resize:bg-[var(--ui-primary)]/80 {column.getIsResizing?.()
                  ? 'bg-[var(--ui-primary)] w-1 shadow-xs'
                  : 'bg-transparent'}"
              ></div>
            </div>
          {/if}
        </th>
      {/each}
    </tr>
  {/each}

  {#if floatingFilter}
    <tr class="border-b border-[var(--ui-border)] bg-[var(--ui-card)]">
      {#if selectable}
        <th class="w-12 px-4 py-1.5"></th>
      {/if}
      {#each headerGroups[0]?.headers ?? [] as header (header.id + "-filter")}
        {@const column = header.column}
        {@const isPinnedLeft = column.getIsPinned() === "start"}
        {@const isPinnedRight = column.getIsPinned() === "end"}
        <th
          class="px-2 py-1.5 font-normal
            {isPinnedLeft
            ? 'pinned-left bg-[var(--ui-card)] z-30 border-r border-[var(--ui-border)]'
            : ''}
            {isPinnedRight
            ? 'pinned-right bg-[var(--ui-card)] z-30 border-l border-[var(--ui-border)]'
            : ''}"
        >
          {#if !header.isPlaceholder && column.getCanFilter()}
            <input
              type="text"
              placeholder="Filter..."
              value={(column.getFilterValue() as string) ?? ""}
              oninput={(e) =>
                onFilter(
                  column.id,
                  (e.currentTarget as HTMLInputElement).value || undefined,
                )}
              class="h-7 w-full rounded border border-[var(--ui-input)] bg-[var(--ui-background)] px-2 text-[11px] text-[var(--ui-foreground)] outline-none transition-colors placeholder:text-[var(--ui-muted-foreground)]/50 focus:border-[var(--ui-primary)]"
            />
          {/if}
        </th>
      {/each}
    </tr>
  {/if}
</thead>

<style>
  .pinned-left {
    position: sticky;
    left: 0;
    box-shadow: 2px 0 5px -2px rgba(0, 0, 0, 0.08);
  }
  .pinned-right {
    position: sticky;
    right: 0;
    box-shadow: -2px 0 5px -2px rgba(0, 0, 0, 0.08);
  }
</style>
