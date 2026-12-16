import { it, expect, vi } from "vitest";
import { render, fireEvent, within } from "@testing-library/svelte";
import { DataTable, type DataTableColumnDef } from "../index.js";

type Item = { id: string; name: string };
const columns: DataTableColumnDef<Item>[] = [
  { accessorKey: "name", header: "Name" },
];
const data = [
  { id: "a", name: "Alpha" },
  { id: "b", name: "Beta" },
];
const getRowId = (r: Item) => r.id;
it("retains stable selection on server pages and toggles only the visible IDs", async () => {
  const onSelectionChange = vi.fn();
  const view = render(DataTable<Item>, {
    columns,
    data,
    getRowId,
    selectable: true,
    onSelectionChange,
    serverSide: true,
    rowCount: 4,
    keyboardNav: true,
  });
  const grid = within(view.getByRole("grid"));
  await fireEvent.click(grid.getByLabelText("Select all"));
  expect(onSelectionChange).toHaveBeenLastCalledWith(["a", "b"]);
  await view.rerender({
    data: [
      { id: "c", name: "Gamma" },
      { id: "d", name: "Delta" },
    ],
  });
  expect(grid.getByLabelText("Select all")).not.toBeChecked();
  await fireEvent.click(grid.getAllByLabelText("Select row")[0]);
  expect(onSelectionChange).toHaveBeenLastCalledWith(["a", "b", "c"]);
  await fireEvent.click(grid.getByLabelText("Select all"));
  await fireEvent.click(grid.getByLabelText("Select all"));
  expect(onSelectionChange).toHaveBeenLastCalledWith(["a", "b"]);
});
it("respects controlled selection including pinned rows", async () => {
  const onSelectionChange = vi.fn();
  const view = render(DataTable<Item>, {
    columns,
    data,
    getRowId,
    selectable: true,
    pinnedRowIds: ["a"],
    selectedIds: ["a"],
    onSelectionChange,
  });
  const grid = within(view.getByRole("grid"));
  const rows = grid.getAllByLabelText("Select row");
  expect(rows[0]).toBeChecked();
  expect(rows[1]).not.toBeChecked();
  await fireEvent.click(rows[1]);
  expect(onSelectionChange).toHaveBeenCalledWith(["a", "b"]);
  await view.rerender({ selectedIds: ["b"] });
  expect(rows[0]).not.toBeChecked();
  expect(rows[1]).toBeChecked();
});

it("exports exactly the selected rows and blocks a partial export", async () => {
  const onExport = vi.fn();
  const click = vi
    .spyOn(HTMLAnchorElement.prototype, "click")
    .mockImplementation(() => {});
  try {
    const view = render(DataTable<Item>, {
      columns,
      data,
      getRowId,
      selectable: true,
      selectedIds: ["b"],
      onExport,
    });
    const button = view.getByRole("button", { name: "Export Selected" });
    await fireEvent.click(button);
    expect(onExport).toHaveBeenCalledWith("csv", [data[1]]);
    await view.rerender({ selectedIds: ["b", "c"] });
    expect(button).toBeDisabled();
  } finally {
    click.mockRestore();
  }
});

it("keeps sorting unchanged while opening the column menu", async () => {
  const onSortingChange = vi.fn();
  const view = render(DataTable<Item>, {
    columns,
    data,
    serverSide: true,
    rowCount: 2,
    onSortingChange,
  });
  const grid = within(view.getByRole("grid"));
  await fireEvent.click(
    grid.getByRole("button", { name: "Column menu for Name" }),
  );
  expect(onSortingChange).not.toHaveBeenCalled();
  await fireEvent.click(grid.getByText("Name"));
  expect(onSortingChange).toHaveBeenCalledWith([{ id: "name", desc: false }]);
});
