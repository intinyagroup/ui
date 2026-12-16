<script lang="ts" generics="TData extends RowData">
  import type { Column, RowData } from "@tanstack/table-core";
  import { coreFeatures } from "@intinyagroup/grid-core";
  import {
    DropdownMenu as DropdownMenuRoot,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
  } from "@intinyagroup/ui/components/dropdown-menu";
  const DropdownMenu = {
    Root: DropdownMenuRoot,
    Trigger: DropdownMenuTrigger,
    Content: DropdownMenuContent,
    Item: DropdownMenuItem,
    Label: DropdownMenuLabel,
    Separator: DropdownMenuSeparator,
  };
  import {
    ArrowUp,
    ArrowDown,
    ArrowUpDown,
    Pin,
    PinOff,
    EyeOff,
    ArrowLeftFromLine,
    ArrowRightFromLine,
    Filter,
    Expand,
    Shrink,
  } from "lucide-svelte";

  let {
    column,
    onSort,
    onPin,
    onHide,
    onFilter,
    isFiltered = false,
    isExpanded = false,
    canExpand = false,
    onExpand,
  }: {
    column: Column<typeof coreFeatures, TData, unknown>;
    onSort: (direction: "asc" | "desc" | null) => void;
    onPin: (side: "start" | "end" | null) => void;
    onHide: () => void;
    onFilter: () => void;
    isFiltered?: boolean;
    isExpanded?: boolean;
    canExpand?: boolean;
    onExpand?: () => void;
  } = $props();

  const canSort = $derived(column.getCanSort());
  const canPin = $derived(column.getCanPin());
  const currentSort = $derived(column.getIsSorted());
  const isPinned = $derived(column.getIsPinned());
  const canHide = $derived(column.getCanHide());
  const headerLabel = $derived(
    typeof column.columnDef.header === "string"
      ? column.columnDef.header
      : column.id,
  );
</script>

<DropdownMenu.Root>
  <DropdownMenu.Trigger
    type="button"
    class="flex items-center justify-center size-7 rounded-md text-[var(--ui-muted-foreground)] hover:bg-[var(--ui-secondary)] hover:text-[var(--ui-foreground)] transition-colors cursor-pointer"
    aria-label={`Column menu for ${headerLabel}`}
  >
    <svg class="size-3.5" viewBox="0 0 16 16" fill="currentColor">
      <circle cx="8" cy="3" r="1.5" />
      <circle cx="8" cy="8" r="1.5" />
      <circle cx="8" cy="13" r="1.5" />
    </svg>
  </DropdownMenu.Trigger>

  <DropdownMenu.Content class="w-52">
    {#if canSort}
      <DropdownMenu.Label
        class="text-[0.65rem] uppercase tracking-wider text-[var(--ui-muted-foreground)]"
        >Sort</DropdownMenu.Label
      >
      <DropdownMenu.Item value="asc" onSelect={() => onSort("asc")}>
        <ArrowUp class="size-4 mr-2" />
        Sort ascending
        {#if currentSort === "asc"}
          <span class="ml-auto text-[var(--ui-primary)] text-xs">✓</span>
        {/if}
      </DropdownMenu.Item>
      <DropdownMenu.Item value="desc" onSelect={() => onSort("desc")}>
        <ArrowDown class="size-4 mr-2" />
        Sort descending
        {#if currentSort === "desc"}
          <span class="ml-auto text-[var(--ui-primary)] text-xs">✓</span>
        {/if}
      </DropdownMenu.Item>
      <DropdownMenu.Item value="unsort" onSelect={() => onSort(null)}>
        <ArrowUpDown class="size-4 mr-2" />
        Clear sort
      </DropdownMenu.Item>
    {/if}

    {#if canSort}
      <DropdownMenu.Separator />
    {/if}

    {#if canPin}
      <DropdownMenu.Label
        class="text-[0.65rem] uppercase tracking-wider text-[var(--ui-muted-foreground)]"
        >Pin</DropdownMenu.Label
      >
      <DropdownMenu.Item
        value="start"
        onSelect={() => onPin(isPinned === "start" ? null : "start")}
      >
        <ArrowLeftFromLine class="size-4 mr-2" />
        Pin start
        {#if isPinned === "start"}
          <span class="ml-auto text-[var(--ui-primary)] text-xs">✓</span>
        {/if}
      </DropdownMenu.Item>
      <DropdownMenu.Item
        value="end"
        onSelect={() => onPin(isPinned === "end" ? null : "end")}
      >
        <ArrowRightFromLine class="size-4 mr-2" />
        Pin end
        {#if isPinned === "end"}
          <span class="ml-auto text-[var(--ui-primary)] text-xs">✓</span>
        {/if}
      </DropdownMenu.Item>
      <DropdownMenu.Item value="unpin" onSelect={() => onPin(null)}>
        <PinOff class="size-4 mr-2" />
        Unpin
      </DropdownMenu.Item>
    {/if}

    {#if isFiltered}
      <DropdownMenu.Item value="filter" onSelect={onFilter}>
        <Filter class="size-4 mr-2" />
        Clear filter
      </DropdownMenu.Item>
    {/if}

    {#if canExpand}
      <DropdownMenu.Item value="expand" onSelect={onExpand}>
        {#if isExpanded}
          <Shrink class="size-4 mr-2" />
          Collapse
        {:else}
          <Expand class="size-4 mr-2" />
          Expand
        {/if}
      </DropdownMenu.Item>
    {/if}

    <DropdownMenu.Separator />

    {#if canHide}
      <DropdownMenu.Item value="hide" onSelect={onHide}>
        <EyeOff class="size-4 mr-2" />
        Hide column
      </DropdownMenu.Item>
    {/if}
  </DropdownMenu.Content>
</DropdownMenu.Root>
