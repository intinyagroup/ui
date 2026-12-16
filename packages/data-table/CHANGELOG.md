# @intinyagroup/data-table

## 0.3.0

### Minor Changes

- f6b854f: Add DataTableColumnDef and getRowId for stable TanStack row identity. Passing selectedIds now controls selection. Update it through onSelectionChange or omit it for internal state. Export Selected requires all selected rows in the filtered data.

### Patch Changes

- Updated dependencies [f6b854f]
- Updated dependencies [2e483bf]
- Updated dependencies [44e82bc]
- Updated dependencies [2e483bf]
- Updated dependencies [f9549ce]
  - @intinyagroup/grid-core@0.3.0
  - @intinyagroup/ui@0.2.12

## 0.2.1

### Patch Changes

- Standardize package export conditions with default and import fallbacks, resolve Svelte 5 reactivity and import issues, and align tiptap dependencies.
- Updated dependencies [753000b]
- Updated dependencies
  - @intinyagroup/ui@0.2.7
  - @intinyagroup/grid-core@0.2.1

## 0.2.0

### Minor Changes

- BREAKING: migrate table packages to TanStack Table v9. Consumers must replace v8 row-model options with explicit v9 feature and row-model slots, use `table.store`/`table.state` instead of `table.getState()`, use logical column pinning names (`start`/`end`), and update `ColumnDef` generics. Controlled state now uses per-slice `on[State]Change` callbacks.

### Patch Changes

- Updated dependencies [2559106]
- Updated dependencies
  - @intinyagroup/ui@0.2.0
  - @intinyagroup/grid-core@0.2.0
