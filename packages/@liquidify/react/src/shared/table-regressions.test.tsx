import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { StrictMode } from "react"
import { expect, it, vi } from "vitest"
import { Table, type TableColumn } from "../components/table/table"

const consumerTableLabels = {
  selection: "Selection",
  selectAll: "Select all visible rows",
  columns: "Columns",
  actions: "Actions",
  showColumn: (label: string) => `Show ${label}`,
  moveColumn: (label: string, direction: string) => `Move ${label} ${direction}`,
  resizeColumn: (label: string) => `Width of ${label}`,
  columnWidthValueText: (width: string) =>
    ({ narrow: "Narrow", regular: "Regular", medium: "Medium", wide: "Wide", extraWide: "Extra wide" })[
      width as "narrow" | "regular" | "medium" | "wide" | "extraWide"
    ],
  selectRow: (label: string) => `Select ${label}`,
  expandRow: (label: string) => `Expand ${label}`,
  collapseRow: (label: string) => `Collapse ${label}`,
  moveRow: (label: string) => `Move ${label}`,
  dropRow: (label: string, position: string) => `Drop ${position} ${label}`,
  cancelMove: "Cancel move",
  moving: "Choose a destination for the selected rows.",
  dropSucceeded: "Drop completed.",
  dropRejected: "Drop could not be completed.",
}

type Row = { id: string; name: string; children?: readonly Row[] }
const rows: readonly Row[] = [
  { id: "a", name: "Ada" },
  { id: "b", name: "Bo" },
  { id: "c", name: "Cy" },
]
const columns: readonly TableColumn<Row>[] = [
  { id: "name", header: "Name", label: "Name", renderCell: (row) => row.name },
]
const base = {
  items: rows,
  columns,
  getRowId: (row: Row) => row.id,
  getRowLabel: (row: Row) => row.name,
  caption: "Results",
}

for (const selection of [["a"], ["a", "b"]]) {
  it(`cancels the entire move when a source disappears (${selection.join(",")})`, () => {
    const serialize = vi.fn((items: readonly Row[]) => [
      { type: "text/plain", data: items.map((row) => row.id).join(",") },
    ])
    const onDrop = vi.fn().mockResolvedValue(true)
    const dragDrop = { getDragItems: serialize, onDrop }
    const view = render(
      <Table
        labels={consumerTableLabels}
        {...base}
        selectionMode="multiple"
        defaultValue={selection}
        dragDrop={dragDrop}
      />,
    )
    fireEvent.click(screen.getByRole("button", { name: "Move Ada" }))
    view.rerender(
      <Table
        labels={consumerTableLabels}
        {...base}
        items={rows.slice(1)}
        selectionMode="multiple"
        defaultValue={selection}
        dragDrop={dragDrop}
      />,
    )
    expect(screen.queryByRole("button", { name: "Drop before Cy" })).toBeNull()
    expect(screen.queryByRole("button", { name: "Cancel move" })).toBeNull()
    expect(screen.getByRole("status")).toHaveTextContent("Drop could not be completed.")
    view.rerender(
      <Table
        labels={consumerTableLabels}
        {...base}
        selectionMode="multiple"
        defaultValue={selection}
        dragDrop={dragDrop}
      />,
    )
    expect(screen.queryByRole("button", { name: "Drop before Cy" })).toBeNull()
    expect(serialize).not.toHaveBeenCalled()
    expect(onDrop).not.toHaveBeenCalled()
  })
}

it("does not reinterpret a cancelled internal native drag as an external copy", async () => {
  const onDrop = vi.fn().mockReturnValue(true)
  const getDragItems = vi.fn((items: readonly Row[]) => [
    { type: "text/plain", data: items.map((row) => row.id).join(",") },
  ])
  const dragDrop = { getDragItems, onDrop }
  const transfer = { types: ["text/plain"], setData: vi.fn(), getData: () => "a", files: [] }
  const view = render(<Table labels={consumerTableLabels} {...base} dragDrop={dragDrop} />)
  const source = required(document.querySelector('tr[data-row-id="a"]'))
  fireEvent.dragStart(source, { dataTransfer: transfer })
  view.rerender(<Table labels={consumerTableLabels} {...base} items={rows.slice(1)} dragDrop={dragDrop} />)
  view.rerender(<Table labels={consumerTableLabels} {...base} dragDrop={dragDrop} />)
  const target = required(document.querySelector('tr[data-row-id="c"]'))
  fireEvent.drop(target, { dataTransfer: transfer })
  expect(onDrop).not.toHaveBeenCalled()
  expect(getDragItems).toHaveBeenCalledTimes(1)
  fireEvent.dragEnd(target, { dataTransfer: transfer })
  fireEvent.drop(target, { dataTransfer: transfer })
  await waitFor(() =>
    expect(onDrop).toHaveBeenCalledWith(expect.objectContaining({ sourceIds: [], operation: "copy" })),
  )
})

it("preserves a move across reorder and collapse, but not removal of a selected descendant", async () => {
  const onDrop = vi.fn().mockReturnValue(true)
  const child = { id: "d", name: "Draft" }
  const parent = { ...required(rows[0]), children: [child] }
  const props = {
    ...base,
    items: [parent, required(rows[1])],
    getChildren: (row: Row) => row.children,
    dragDrop: {
      getDragItems: (items: readonly Row[]) => [{ type: "text/plain", data: items.map((row) => row.id).join(",") }],
      onDrop,
    },
  }
  const view = render(<Table labels={consumerTableLabels} {...props} defaultExpandedRows={["a"]} />)
  fireEvent.click(screen.getByRole("button", { name: "Move Draft" }))
  fireEvent.click(screen.getByRole("button", { name: "Collapse Ada" }))
  view.rerender(
    <Table labels={consumerTableLabels} {...props} items={[required(rows[1]), parent]} defaultExpandedRows={["a"]} />,
  )
  fireEvent.click(screen.getByRole("button", { name: "Drop before Bo" }))
  await waitFor(() =>
    expect(onDrop).toHaveBeenCalledWith(expect.objectContaining({ sourceIds: ["d"], target: rows[1] })),
  )
})

it("lets an already submitted move settle after caller-owned source removal", async () => {
  let finish!: (accepted: boolean) => void
  const onDrop = vi.fn(
    () =>
      new Promise<boolean>((resolve) => {
        finish = resolve
      }),
  )
  const dragDrop = { getDragItems: () => [{ type: "text/plain", data: "a" }], onDrop }
  const view = render(<Table labels={consumerTableLabels} {...base} dragDrop={dragDrop} />)
  fireEvent.click(screen.getByRole("button", { name: "Move Ada" }))
  fireEvent.click(screen.getByRole("button", { name: "Drop before Bo" }))
  view.rerender(<Table labels={consumerTableLabels} {...base} items={rows.slice(1)} dragDrop={dragDrop} />)
  finish(true)
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Drop completed."))
  expect(onDrop).toHaveBeenCalledTimes(1)
})

it("cancels a move when a collapsed selected descendant is actually removed", () => {
  const parent = { id: "a", name: "Ada", children: [{ id: "d", name: "Draft" }] }
  const onDrop = vi.fn().mockReturnValue(true)
  const props = {
    ...base,
    items: [parent, required(rows[1])],
    getChildren: (row: Row) => row.children,
    dragDrop: { getDragItems: () => [{ type: "text/plain", data: "d" }], onDrop },
  }
  const view = render(<Table labels={consumerTableLabels} {...props} defaultExpandedRows={["a"]} />)
  fireEvent.click(screen.getByRole("button", { name: "Move Draft" }))
  fireEvent.click(screen.getByRole("button", { name: "Collapse Ada" }))
  view.rerender(
    <Table
      labels={consumerTableLabels}
      {...props}
      items={[{ ...parent, children: [] }, required(rows[1])]}
      defaultExpandedRows={["a"]}
    />,
  )
  expect(screen.queryByRole("button", { name: "Drop before Bo" })).toBeNull()
  expect(screen.getByRole("status")).toHaveTextContent("Drop could not be completed.")
  expect(onDrop).not.toHaveBeenCalled()
})

it("balances native drag-session cleanup under StrictMode replay and unmount", () => {
  const add = vi.spyOn(document, "addEventListener")
  const remove = vi.spyOn(document, "removeEventListener")
  try {
    const view = render(
      <StrictMode>
        <Table labels={consumerTableLabels} {...base} />
      </StrictMode>,
    )
    view.unmount()
    const acquired = add.mock.calls.filter(([name]) => name === "dragend").map(([, handler]) => handler)
    const released = remove.mock.calls.filter(([name]) => name === "dragend").map(([, handler]) => handler)
    expect(acquired.length).toBeGreaterThan(0)
    expect(released).toEqual(acquired)
  } finally {
    add.mockRestore()
    remove.mockRestore()
  }
})

function required<T>(value: T | null | undefined): T {
  if (value == null) throw new Error("Missing Table fixture value")
  return value
}

it("cancels an armed pointer move when its source is removed before dragging", () => {
  const onDrop = vi.fn()
  const dragDrop = { getDragItems: () => [{ type: "text/plain", data: "a" }], onDrop }
  const view = render(<Table labels={consumerTableLabels} {...base} dragDrop={dragDrop} />)
  const handle = screen.getByRole("button", { name: "Move Ada" })
  Object.defineProperties(handle, {
    setPointerCapture: { value: vi.fn() },
    hasPointerCapture: { value: () => true },
    releasePointerCapture: { value: vi.fn() },
  })
  fireEvent.pointerDown(handle, { pointerId: 1, button: 0, isPrimary: true })
  view.rerender(<Table labels={consumerTableLabels} {...base} items={rows.slice(1)} dragDrop={dragDrop} />)
  expect(screen.getByRole("status")).toHaveTextContent("Drop could not be completed.")
  expect(handle.releasePointerCapture).toHaveBeenCalled()
  expect(onDrop).not.toHaveBeenCalled()
})
