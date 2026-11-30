import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { createRef, useState } from "react"
import { renderToString } from "react-dom/server"
import { expect, it, vi } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Table, type TableColumn, type TableDragDropOptions } from "./table"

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

type Item = { id: string; name: string; count: number; children?: Item[] }
const items: Item[] = [
  { id: "a", name: "Ada", count: 2 },
  { id: "b", name: "Bo", count: 1 },
  { id: "c", name: "Cy", count: 3 },
]
const columns: TableColumn<Item>[] = [
  {
    id: "name",
    header: "Name",
    label: "Name",
    renderCell: (item: Item) => item.name,
    sortable: true,
    width: { min: "regular", ideal: "medium", max: "wide" },
  },
  { id: "count", header: "Count", label: "Count", renderCell: (item: Item) => item.count, sortable: true },
]
const base = { items, columns, getRowId: (item: Item) => item.id, getRowLabel: (item: Item) => item.name }
it("preserves native semantics, captions, attributes and table refs", () => {
  const ref = createRef<HTMLTableElement>()
  const { rerender, container } = render(
    <Table<Item> ref={ref} caption="Results" lang="en">
      <thead>
        <tr>
          <th scope="col">Name</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Ada</th>
        </tr>
      </tbody>
    </Table>,
  )
  expect(screen.getByRole("table", { name: "Results" })).toBe(ref.current)
  expect(ref.current).toHaveAttribute("lang", "en")
  expect(screen.getByRole("rowheader")).toHaveTextContent("Ada")
  expect(screen.getByRole("region", { name: "Results" })).toContainElement(ref.current)
  rerender(
    <Table>
      <caption id="native">Native</caption>
      <tbody>
        <tr>
          <td>Value</td>
        </tr>
      </tbody>
    </Table>,
  )
  expect(screen.getByRole("region", { name: "Native" })).toHaveAttribute("aria-labelledby", "native")
  rerender(<Table<Item> labels={consumerTableLabels} {...base} />)
  expect(container.querySelector('[role="region"]')).toBeNull()
  rerender(<Table<Item> labels={consumerTableLabels} {...base} aria-label="Named" />)
  expect(screen.getByRole("region", { name: "Named" })).toBeInTheDocument()
})
it("preserves complex cell content and renders without browser state on the server", () => {
  const codeColumns = [{ id: "code", label: "Code", header: "Code", renderCell: () => <code>@liquidify/react</code> }]
  const { container } = render(<Table<Item> labels={consumerTableLabels} {...base} columns={codeColumns} />)
  expect(container.querySelector("code")).toHaveTextContent("@liquidify/react")
  expect(renderToString(<Table<Item> labels={consumerTableLabels} {...base} caption="SSR" />)).toContain("SSR")
})
it("supports controlled and uncontrolled single selection without mutating controlled values", () => {
  const changed = vi.fn()
  const { rerender } = render(
    <Table<Item>
      labels={consumerTableLabels}
      {...base}
      selectionMode={"single" as const}
      defaultValue="a"
      onChange={changed}
    />,
  )
  fireEvent.click(screen.getByRole("radio", { name: "Select Bo" }))
  expect(changed).toHaveBeenLastCalledWith("b")
  expect(screen.getByRole("radio", { name: "Select Bo" })).toBeChecked()
  rerender(
    <Table<Item>
      labels={consumerTableLabels}
      {...base}
      key="controlled"
      selectionMode={"single" as const}
      value="a"
      onChange={changed}
    />,
  )
  fireEvent.click(screen.getByRole("radio", { name: "Select Bo" }))
  expect(changed).toHaveBeenLastCalledWith("b")
  expect(screen.getByRole("radio", { name: "Select Ada" })).toBeChecked()
})
it("selects visible eligible rows and preserves disabled selection", () => {
  const changed = vi.fn()
  render(
    <Table<Item>
      labels={consumerTableLabels}
      {...base}
      selectionMode={"multiple" as const}
      defaultValue={["b"]}
      isRowSelectable={(item: Item) => item.id !== "b"}
      onChange={changed}
    />,
  )
  expect(screen.getByRole("checkbox", { name: "Select Bo" })).toBeDisabled()
  fireEvent.click(screen.getByRole("checkbox", { name: "Select Ada" }))
  expect(screen.getByRole("checkbox", { name: "Select all visible rows" })).toBePartiallyChecked()
  fireEvent.click(screen.getByRole("checkbox", { name: "Select all visible rows" }))
  expect(changed).toHaveBeenLastCalledWith(["b", "a", "c"])
  fireEvent.click(screen.getByRole("checkbox", { name: "Select all visible rows" }))
  expect(changed).toHaveBeenLastCalledWith(["b"])
})
it("cycles descriptors and multi-sort while leaving caller item order unchanged", () => {
  const changed = vi.fn()
  render(<Table<Item> labels={consumerTableLabels} {...base} onSortOrderChange={changed} />)
  fireEvent.click(screen.getByRole("button", { name: "Name" }))
  expect(changed).toHaveBeenLastCalledWith([{ columnId: "name", direction: "ascending" }])
  fireEvent.click(screen.getByRole("button", { name: "Count" }), { shiftKey: true })
  expect(changed).toHaveBeenLastCalledWith([
    { columnId: "name", direction: "ascending" },
    { columnId: "count", direction: "ascending" },
  ])
  fireEvent.click(screen.getByRole("button", { name: "Name" }))
  expect(changed).toHaveBeenLastCalledWith([{ columnId: "name", direction: "descending" }])
  fireEvent.click(screen.getByRole("button", { name: "Name" }))
  expect(changed).toHaveBeenLastCalledWith([])
  expect(screen.getAllByRole("row")[1]).toHaveTextContent("Ada")
})
it("keeps expansion independent from selection and restores descendants", () => {
  const tree = [{ ...required(items[0]), children: [required(items[1])] }, required(items[2])]
  render(
    <Table<Item>
      labels={consumerTableLabels}
      {...base}
      items={tree}
      getChildren={(item: Item) => item.children}
      selectionMode={"multiple" as const}
      defaultValue={["b"]}
    />,
  )
  expect(screen.queryByRole("checkbox", { name: "Select Bo" })).toBeNull()
  fireEvent.click(screen.getByRole("button", { name: "Expand Ada" }))
  expect(screen.getByRole("checkbox", { name: "Select Bo" })).toBeChecked()
  fireEvent.click(screen.getByRole("button", { name: "Collapse Ada" }))
  fireEvent.click(screen.getByRole("button", { name: "Expand Ada" }))
  expect(screen.getByRole("checkbox", { name: "Select Bo" })).toBeChecked()
})
it("reorders, hides and token-resizes columns without hiding the final column", () => {
  const changed = vi.fn()
  render(<Table<Item> labels={consumerTableLabels} {...base} customizable onColumnCustomizationChange={changed} />)
  fireEvent.click(screen.getByText("Columns"))
  fireEvent.click(screen.getByRole("button", { name: "Move Name later" }))
  expect(screen.getAllByRole("columnheader")[0]).toHaveTextContent("Count")
  fireEvent.click(screen.getByRole("checkbox", { name: "Show Count" }))
  expect(screen.getAllByRole("columnheader")).toHaveLength(1)
  expect(screen.getByRole("checkbox", { name: "Show Name" })).toBeDisabled()
  fireEvent.change(screen.getByRole("slider", { name: "Width of Name" }), { target: { value: "3" } })
  expect(screen.getByRole("columnheader")).toHaveAttribute("data-width", "wide")
  expect(changed.mock.lastCall?.[0].widths.name).toBe("wide")
  fireEvent.click(screen.getByRole("checkbox", { name: "Show Count" }))
  fireEvent.click(screen.getByRole("button", { name: "Move Name earlier" }))
  expect(screen.getAllByRole("columnheader")[0]).toHaveTextContent("Name")
})
it("honors fixed widths, customization locks and controlled column state", () => {
  const fixed: TableColumn<Item>[] = [
    { ...required(columns[0]), width: "narrow", disabledCustomization: ["visibility", "reorder", "resize"] },
    required(columns[1]),
  ]
  render(
    <Table<Item>
      labels={consumerTableLabels}
      {...base}
      columns={fixed}
      customizable
      columnCustomization={{ order: ["count", "name"], hidden: [], widths: {} }}
    />,
  )
  fireEvent.click(screen.getByText("Columns"))
  expect(screen.queryByRole("slider")).toBeNull()
  expect(screen.getByRole("checkbox", { name: "Show Name" })).toBeDisabled()
  expect(screen.getByRole("button", { name: "Move Count later" })).toBeDisabled()
  expect(screen.getAllByRole("columnheader")[1]).toHaveAttribute("data-width", "narrow")
})
it("offers accessible drag alternatives, rejects self/descendant drops and announces success", async () => {
  const onDrop = vi.fn().mockResolvedValue(true)
  const dragDrop: TableDragDropOptions<Item> = {
    getDragItems: (values: readonly Item[]) => [
      { type: "text/plain", data: values.map((item: Item) => item.id).join(",") },
    ],
    acceptedTypes: ["text/plain"],
    onDrop,
  }
  render(
    <Table<Item>
      labels={consumerTableLabels}
      {...base}
      items={[{ ...required(items[0]), children: [required(items[1])] }, required(items[2])]}
      getChildren={(item: Item) => item.children}
      defaultExpandedRows={["a"]}
      dragDrop={dragDrop}
    />,
  )
  fireEvent.click(screen.getByRole("button", { name: "Move Ada" }))
  expect(screen.getByRole("button", { name: "Drop on Ada" })).toBeDisabled()
  expect(screen.getByRole("button", { name: "Drop on Bo" })).toBeDisabled()
  fireEvent.click(screen.getByRole("button", { name: "Drop after Cy" }))
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Drop completed."))
  expect(onDrop).toHaveBeenCalledWith(
    expect.objectContaining({ sourceIds: ["a"], target: items[2], position: "after", operation: "move" }),
  )
})
it("reports drop rejection and cancellation without changing source items", async () => {
  const onDrop = vi.fn().mockRejectedValue(new Error("No"))
  render(
    <Table<Item>
      labels={consumerTableLabels}
      {...base}
      dragDrop={{ getDragItems: () => [{ type: "text/plain", data: "a" }], onDrop }}
    />,
  )
  fireEvent.click(screen.getByRole("button", { name: "Move Ada" }))
  fireEvent.click(screen.getByRole("button", { name: "Cancel move" }))
  expect(screen.queryByRole("button", { name: "Drop on Bo" })).toBeNull()
  fireEvent.click(screen.getByRole("button", { name: "Move Ada" }))
  fireEvent.click(screen.getByRole("button", { name: "Drop on Bo" }))
  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Drop could not be completed."))
  expect(screen.getAllByRole("row")[1]).toHaveTextContent("Ada")
})
it("validates transferred types and caller target policy", async () => {
  const onDrop = vi.fn()
  render(
    <Table<Item>
      labels={consumerTableLabels}
      {...base}
      dragDrop={{
        getDragItems: () => [{ type: "text/html", data: "x" }],
        acceptedTypes: ["text/plain"],
        canDrop: (item: Item | null) => item?.id !== "c",
        onDrop,
      }}
    />,
  )
  fireEvent.click(screen.getByRole("button", { name: "Move Ada" }))
  expect(screen.getByRole("button", { name: "Drop on Cy" })).toBeDisabled()
  fireEvent.click(screen.getByRole("button", { name: "Drop on Bo" }))
  expect(screen.getByRole("status")).toHaveTextContent("Drop could not be completed.")
  expect(onDrop).not.toHaveBeenCalled()
})
it("captures external text and files while the native drop event is valid", async () => {
  const onDrop = vi.fn().mockReturnValue(true),
    file = new File(["x"], "data.txt")
  render(<Table<Item> labels={consumerTableLabels} {...base} dragDrop={{ acceptedTypes: ["Files"], onDrop }} />)
  const row = required(screen.getAllByRole("row")[1])
  fireEvent.dragOver(row, { dataTransfer: { types: ["Files"] } })
  fireEvent.drop(row, { dataTransfer: { types: ["Files", "text/plain"], getData: () => "external", files: [file] } })
  await waitFor(() =>
    expect(onDrop).toHaveBeenCalledWith(
      expect.objectContaining({ files: [file], operation: "copy", items: [{ type: "text/plain", data: "external" }] }),
    ),
  )
})
it("preserves native row callbacks and serializes internal drag payloads", async () => {
  const onDrop = vi.fn().mockReturnValue(true),
    setData = vi.fn(),
    onDragStart = vi.fn()
  render(
    <Table<Item>
      labels={consumerTableLabels}
      {...base}
      getRowProps={() => ({ onDragStart })}
      dragDrop={{
        getDragItems: (values: readonly Item[]) => [{ type: "text/plain", data: required(values[0]).id }],
        onDrop,
      }}
    />,
  )
  const transfer = { types: ["text/plain"], setData, getData: () => "a", files: [] }
  fireEvent.dragStart(required(screen.getAllByRole("row")[1]), { dataTransfer: transfer })
  expect(onDragStart).toHaveBeenCalled()
  expect(setData).toHaveBeenCalledWith("text/plain", "a")
  fireEvent.drop(required(screen.getAllByRole("row")[2]), { dataTransfer: transfer })
  await waitFor(() => expect(onDrop).toHaveBeenCalledWith(expect.objectContaining({ sourceIds: ["a"] })))
  fireEvent.dragEnd(required(screen.getAllByRole("row")[1]), { dataTransfer: transfer })
})
it("renders compact content, actions and caller labels without changing cell values", () => {
  render(
    <Table<Item>
      {...base}
      compactPresentation={"firstColumn" as const}
      renderCompactRow={(item: Item) => `Compact ${item.name}`}
      renderRowActions={(item: Item) => <a href={`#${item.id}`}>Open {item.name}</a>}
      selectionMode={"single" as const}
      labels={{ ...consumerTableLabels, ...{ selectRow: (label: string) => `Elegir ${label}` } }}
    />,
  )
  expect(screen.getByRole("radio", { name: "Elegir Ada" })).toBeInTheDocument()
  expect(screen.getByText("Compact Ada")).toBeInTheDocument()
  expect(screen.getByRole("link", { name: "Open Ada" })).toHaveAttribute("href", "#a")
})
it("rejects duplicate row and column IDs before producing ambiguous state", () => {
  expect(() =>
    renderToString(
      <Table<Item> labels={consumerTableLabels} {...base} items={[required(items[0]), required(items[0])]} />,
    ),
  ).toThrow("duplicate or cyclic")
  expect(() =>
    renderToString(
      <Table<Item> labels={consumerTableLabels} {...base} columns={[required(columns[0]), required(columns[0])]} />,
    ),
  ).toThrow("column IDs")
})
it("range-selects eligible rows once from the selection anchor", () => {
  const changed = vi.fn()
  render(<Table<Item> labels={consumerTableLabels} {...base} selectionMode={"multiple" as const} onChange={changed} />)
  fireEvent.click(screen.getByRole("checkbox", { name: "Select Ada" }))
  changed.mockClear()
  fireEvent.click(screen.getByRole("checkbox", { name: "Select Cy" }), { shiftKey: true })
  expect(changed).toHaveBeenCalledTimes(1)
  expect(changed).toHaveBeenLastCalledWith(["a", "b", "c"])
})
it("uses touch pointer capture for transfers and Escape for move cancellation", async () => {
  const onDrop = vi.fn().mockResolvedValue(true)
  render(
    <Table<Item>
      labels={consumerTableLabels}
      {...base}
      dragDrop={{ getDragItems: () => [{ type: "text/plain", data: "a" }], onDrop }}
    />,
  )
  const handle = screen.getByRole("button", { name: "Move Ada" })
  const target = required(screen.getAllByRole("row")[2])
  Object.defineProperties(handle, {
    setPointerCapture: { value: vi.fn() },
    hasPointerCapture: { value: () => true },
    releasePointerCapture: { value: vi.fn() },
  })
  const hit = vi.fn().mockReturnValue(target)
  Object.defineProperty(document, "elementFromPoint", { configurable: true, value: hit })
  fireEvent.pointerDown(handle, { pointerType: "touch", pointerId: 2, button: 0 })
  fireEvent.pointerMove(handle, { pointerType: "touch", pointerId: 2, clientX: 10, clientY: 20 })
  fireEvent.pointerUp(handle, { pointerType: "touch", pointerId: 2, clientX: 10, clientY: 20 })
  await waitFor(() =>
    expect(onDrop).toHaveBeenCalledWith(expect.objectContaining({ target: items[1], sourceIds: ["a"] })),
  )
  fireEvent.click(handle)
  fireEvent.click(handle)
  fireEvent.keyDown(handle, { key: "Escape" })
  expect(screen.queryByRole("button", { name: "Drop on Bo" })).toBeNull()
})
it("clamps controlled resize tokens to constraints and rejects reversed constraints", () => {
  render(
    <Table<Item>
      labels={consumerTableLabels}
      {...base}
      columnCustomization={{ order: [], hidden: [], widths: { name: "extraWide" as const } }}
    />,
  )
  expect(screen.getAllByRole("columnheader")[0]).toHaveAttribute("data-width", "wide")
  expect(() =>
    renderToString(
      <Table<Item>
        labels={consumerTableLabels}
        {...base}
        columns={[{ ...required(columns[0]), width: { min: "wide", ideal: "regular", max: "narrow" } as const }]}
      />,
    ),
  ).toThrow("minimum column width")
})
it.each([
  [10, "before"],
  [50, "on"],
  [90, "after"],
] as const)("maps pointer height %s to %s and displays a target indicator", async (clientY, position) => {
  const onDrop = vi.fn().mockResolvedValue(true)
  render(
    <Table<Item>
      labels={consumerTableLabels}
      {...base}
      dragDrop={{ getDragItems: () => [{ type: "text/plain", data: "a" }], onDrop }}
    />,
  )
  const handle = screen.getByRole("button", { name: "Move Ada" }),
    target = required(screen.getAllByRole("row")[2])
  Object.defineProperties(handle, {
    setPointerCapture: { value: vi.fn() },
    hasPointerCapture: { value: () => true },
    releasePointerCapture: { value: vi.fn() },
  })
  vi.spyOn(target, "getBoundingClientRect").mockReturnValue({ top: 0, height: 100 } as DOMRect)
  Object.defineProperty(document, "elementFromPoint", { configurable: true, value: () => target })
  fireEvent.pointerDown(handle, { pointerType: "pen", pointerId: 1, button: 0 })
  fireEvent.pointerMove(handle, { pointerType: "pen", pointerId: 1, clientY })
  expect(target).toHaveAttribute("data-drop-position", position)
  fireEvent.pointerUp(handle, { pointerType: "pen", pointerId: 1, clientY })
  await waitFor(() => expect(onDrop).toHaveBeenCalledWith(expect.objectContaining({ position })))
  expect(target).not.toHaveAttribute("data-drop-position")
})
it("cancels off-table and cancelled touch transfers without reopening choices", () => {
  const onDrop = vi.fn()
  render(<Table<Item> labels={consumerTableLabels} {...base} dragDrop={{ getDragItems: () => [], onDrop }} />)
  const handle = screen.getByRole("button", { name: "Move Ada" })
  Object.defineProperties(handle, { setPointerCapture: { value: vi.fn() }, hasPointerCapture: { value: () => false } })
  Object.defineProperty(document, "elementFromPoint", { configurable: true, value: () => null })
  fireEvent.pointerDown(handle, { pointerType: "touch", pointerId: 1, button: 0 })
  fireEvent.pointerMove(handle, { pointerType: "touch", pointerId: 1 })
  fireEvent.pointerUp(handle, { pointerType: "touch", pointerId: 1 })
  fireEvent.click(handle)
  expect(screen.queryByRole("button", { name: "Drop on Bo" })).toBeNull()
  expect(screen.getByRole("status")).toHaveTextContent("Drop could not be completed.")
  fireEvent.pointerDown(handle, { pointerType: "touch", pointerId: 2, button: 0 })
  fireEvent.pointerCancel(handle, { pointerId: 2 })
  expect(screen.queryByRole("button", { name: "Drop on Bo" })).toBeNull()
  expect(onDrop).not.toHaveBeenCalled()
})
it("deselects an individual row without clearing other selected IDs", () => {
  const changed = vi.fn()
  render(
    <Table<Item>
      labels={consumerTableLabels}
      {...base}
      selectionMode={"multiple" as const}
      defaultValue={["a", "b"]}
      onChange={changed}
    />,
  )
  fireEvent.click(screen.getByRole("checkbox", { name: "Select Ada" }))
  expect(changed).toHaveBeenLastCalledWith(["b"])
})
it("rejects a stale reorder request after its column becomes locked", () => {
  let locked = false
  const dynamic: TableColumn<Item> = {
    ...required(columns[0]),
    get disabledCustomization() {
      return locked ? (["reorder"] as const) : []
    },
  }
  const changed = vi.fn()
  render(
    <Table<Item>
      labels={consumerTableLabels}
      {...base}
      columns={[dynamic, required(columns[1])]}
      customizable
      onColumnCustomizationChange={changed}
    />,
  )
  fireEvent.click(screen.getByText("Columns"))
  const action = screen.getByRole("button", { name: "Move Name later" })
  expect(action).toBeEnabled()
  locked = true
  fireEvent.click(action)
  expect(changed).not.toHaveBeenCalled()
  expect(screen.getAllByRole("columnheader")[0]).toHaveTextContent("Name")
})
it("touch tapping a selected row offers moving the complete selection without performing a drop", () => {
  const onDrop = vi.fn(),
    getDragItems = vi.fn((values: readonly Item[]) => [
      { type: "text/plain", data: values.map((row) => row.id).join(",") },
    ])
  render(
    <Table<Item>
      labels={consumerTableLabels}
      {...base}
      selectionMode={"multiple" as const}
      defaultValue={["a", "b"]}
      dragDrop={{ getDragItems, onDrop }}
    />,
  )
  const handle = screen.getByRole("button", { name: "Move Ada" })
  Object.defineProperty(handle, "setPointerCapture", { value: vi.fn() })
  fireEvent.pointerDown(handle, { pointerType: "touch", pointerId: 1, button: 0 })
  fireEvent.pointerUp(handle, { pointerType: "touch", pointerId: 1 })
  fireEvent.click(handle)
  expect(screen.getByRole("button", { name: "Drop on Bo" })).toBeDisabled()
  expect(screen.getByRole("button", { name: "Drop on Cy" })).toBeEnabled()
  expect(onDrop).not.toHaveBeenCalled()
})
it("does not leave invisible selection or sorting controls in hidden headers", () => {
  render(
    <Table<Item>
      labels={consumerTableLabels}
      {...base}
      selectionMode={"multiple" as const}
      columnHeaders={"hidden" as const}
    />,
  )
  expect(screen.queryByRole("checkbox", { name: "Select all visible rows" })).toBeNull()
  expect(screen.queryByRole("button", { name: "Name" })).toBeNull()
  expect(screen.getByRole("checkbox", { name: "Select Ada" })).toBeEnabled()
  expect(screen.getAllByRole("columnheader")).toHaveLength(3)
})

it.each([
  [10, "before"],
  [50, "on"],
  [90, "after"],
] as const)("uses the same native acceptance position for dragover and drop at %s", async (clientY, position) => {
  const onDrop = vi.fn().mockResolvedValue(true)
  const canDrop = vi.fn((_item: Item | null, candidate: string) => candidate === position)
  render(<Table<Item> labels={consumerTableLabels} {...base} dragDrop={{ canDrop, onDrop }} />)
  const row = required(screen.getAllByRole("row")[2])
  vi.spyOn(row, "getBoundingClientRect").mockReturnValue({ top: 0, height: 100 } as DOMRect)
  const transfer = { types: ["text/plain"], getData: () => "external", files: [] }
  function event(type: string, y: number) {
    const native = new MouseEvent(type, { clientY: y, bubbles: true, cancelable: true })
    Object.defineProperty(native, "dataTransfer", { value: transfer })
    return native
  }
  const accepted = event("dragover", clientY)
  fireEvent(row, accepted)
  expect(accepted.defaultPrevented).toBe(true)
  expect(row).toHaveAttribute("data-drop-position", position)
  const rejected = event("dragover", position === "on" ? 10 : 50)
  fireEvent(row, rejected)
  expect(rejected.defaultPrevented).toBe(false)
  expect(row).not.toHaveAttribute("data-drop-position")
  fireEvent(row, event("drop", clientY))
  await waitFor(() => expect(onDrop).toHaveBeenCalledWith(expect.objectContaining({ position })))
  expect(canDrop).toHaveBeenCalledWith(items[1], position)
  expect(row).not.toHaveAttribute("data-drop-position")
})

it("exposes an accessible data table with selection and disabled rows", async () => {
  const { container } = render(
    <Table<Item>
      labels={consumerTableLabels}
      {...base}
      caption="People"
      selectionMode={"multiple" as const}
      isRowSelectable={(item: Item) => item.id !== "b"}
    />,
  )
  expect(await runAxeUnit(container)).toEqual([])
})

it("retains caller cancellation and clears native target feedback on leave/end", () => {
  const cancelled = vi.fn((event: React.DragEvent) => event.preventDefault())
  const onDrop = vi.fn()
  const { rerender } = render(
    <Table<Item>
      labels={consumerTableLabels}
      {...base}
      getRowProps={() => ({ onDragOver: cancelled, onDrop: cancelled })}
      dragDrop={{ onDrop }}
    />,
  )
  const row = required(screen.getAllByRole("row")[1])
  fireEvent.dragOver(row)
  fireEvent.drop(row)
  expect(cancelled).toHaveBeenCalledTimes(2)
  expect(onDrop).not.toHaveBeenCalled()
  expect(row).not.toHaveAttribute("data-drop-position")
  rerender(<Table<Item> labels={consumerTableLabels} {...base} dragDrop={{ onDrop }} />)
  fireEvent.dragOver(row)
  expect(row).toHaveAttribute("data-drop-position", "on")
  fireEvent(row, new MouseEvent("dragleave", { bubbles: true, relatedTarget: row.firstElementChild }))
  expect(row).toHaveAttribute("data-drop-position", "on")
  fireEvent(row, new MouseEvent("dragleave", { bubbles: true, relatedTarget: document.body }))
  expect(row).not.toHaveAttribute("data-drop-position")
  fireEvent.dragOver(row)
  fireEvent.dragEnd(row)
  expect(row).not.toHaveAttribute("data-drop-position")
})

function required<T>(value: T | null | undefined): T {
  if (value == null) throw new Error("Expected fixture value to exist")
  return value
}

it("renders independently optional title and action slots outside table scrolling", () => {
  const action = vi.fn()
  const { container, rerender } = render(
    <Table
      labels={consumerTableLabels}
      {...base}
      title="World"
      actions={{
        center: (
          <button type="button" onClick={action}>
            Share
          </button>
        ),
        end: (
          <button type="button" disabled>
            Info
          </button>
        ),
      }}
    />,
  )
  const table = screen.getByRole("table", { name: "World" })
  expect(table).not.toHaveAttribute("title")
  expect(screen.getByRole("region", { name: "World" })).toContainElement(table)
  expect(container.querySelector(".lq-table-overflow")).not.toContainElement(
    screen.getByRole("button", { name: "Share" }),
  )
  fireEvent.click(screen.getByRole("button", { name: "Share" }))
  expect(action).toHaveBeenCalledTimes(1)
  expect(screen.getByRole("button", { name: "Info" })).toBeDisabled()
  expect(screen.queryByRole("heading")).not.toBeInTheDocument()
  rerender(<Table labels={consumerTableLabels} {...base} title="World" />)
  expect(container.querySelector(".lq-table-bar")).toBeInTheDocument()
  rerender(<Table labels={consumerTableLabels} {...base} actions={{ end: <button type="button">Info</button> }} />)
  expect(container.querySelector(".lq-table-bar")).toContainElement(screen.getByRole("button", { name: "Info" }))
  expect(screen.queryByRole("region")).not.toBeInTheDocument()
  rerender(<Table labels={consumerTableLabels} {...base} actions={{ center: <button type="button">Share</button> }} />)
  expect(container.querySelector(".lq-table-bar")).toContainElement(screen.getByRole("button", { name: "Share" }))
  rerender(<Table labels={consumerTableLabels} {...base} title="  " actions={{ center: false, end: null }} />)
  expect(container.querySelector(".lq-table-bar")).not.toBeInTheDocument()
  rerender(<Table labels={consumerTableLabels} {...base} />)
  expect(container.querySelector(".lq-table-bar")).not.toBeInTheDocument()
})
it("prioritizes explicit names and captions over the visible title", () => {
  const { rerender } = render(<Table labels={consumerTableLabels} {...base} title="World" caption="Countries" />)
  for (const role of ["table", "region"]) expect(screen.getByRole(role, { name: "Countries" })).toBeInTheDocument()
  rerender(<Table labels={consumerTableLabels} {...base} title="World" caption="Countries" aria-label="Explicit" />)
  for (const role of ["table", "region"]) expect(screen.getByRole(role, { name: "Explicit" })).toBeInTheDocument()
  rerender(
    <>
      <span id="external-table-name">External</span>
      <Table
        labels={consumerTableLabels}
        {...base}
        title="World"
        caption="Countries"
        aria-label="Explicit"
        aria-labelledby="external-table-name"
      />
    </>,
  )
  for (const role of ["table", "region"]) expect(screen.getByRole(role, { name: "External" })).toBeInTheDocument()
})
it("supports the title and actions with native semantic children and caption naming", () => {
  const { rerender } = render(
    <Table title="World" actions={{ center: <button type="button">Share</button> }}>
      <tbody>
        <tr>
          <th scope="row">Afghanistan</th>
          <td>Kabul</td>
        </tr>
      </tbody>
    </Table>,
  )
  expect(screen.getByRole("table", { name: "World" })).toBeInTheDocument()
  expect(screen.getByRole("rowheader", { name: "Afghanistan" })).toBeInTheDocument()
  rerender(
    <Table title="World">
      <caption>Native countries</caption>
      <tbody>
        <tr>
          <td>Kabul</td>
        </tr>
      </tbody>
    </Table>,
  )
  for (const role of ["table", "region"])
    expect(screen.getByRole(role, { name: "Native countries" })).toBeInTheDocument()
})
it("keeps default rows static while preserving embedded controls", () => {
  const action = vi.fn()
  render(
    <Table
      labels={consumerTableLabels}
      {...base}
      title="World"
      columns={[
        ...columns,
        {
          id: "action",
          header: "Action",
          label: "Action",
          renderCell: (item: Item) => (
            <button type="button" onClick={action}>
              {item.name} action
            </button>
          ),
        },
      ]}
    />,
  )
  const row = screen.getByText("Ada").closest("tr")
  if (!row) throw new Error("Missing data row")
  expect(row).not.toHaveAttribute("tabindex")
  fireEvent.click(row)
  fireEvent.keyDown(row, { key: "Enter" })
  expect(row).not.toHaveAttribute("data-selected")
  expect(action).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole("button", { name: "Ada action" }))
  expect(action).toHaveBeenCalledTimes(1)
})

it("uses semibold Text for sortable, plain and utility headers while preserving custom content", () => {
  const [nameColumn, countColumn] = columns
  if (!nameColumn || !countColumn) throw new Error("Missing columns")
  const { container } = render(
    <Table
      labels={consumerTableLabels}
      {...base}
      selectionMode={"single" as const}
      renderRowActions={() => "Action"}
      columns={[
        nameColumn,
        { ...countColumn, sortable: false },
        { id: "custom", label: "Custom", header: <em>Custom</em>, renderCell: () => null },
      ]}
    />,
  )
  for (const name of ["Name", "Count", "Selection", "Actions"])
    expect(screen.getByText(name)).toHaveAttribute("data-weight", "semibold")
  expect(screen.getByText("Custom").tagName).toBe("EM")
  fireEvent.click(screen.getByRole("button", { name: "Name" }))
  expect(container.querySelector(".lq-table-sort")).toHaveTextContent("Name")
  expect(screen.getByRole("columnheader", { name: "Name" })).toHaveAttribute("aria-sort", "ascending")
  expect(container.querySelector(".lq-table-sort svg")).toHaveAttribute("aria-hidden", "true")
})

it("resolves optional hover effects in both modes without leaking props", () => {
  const { rerender } = render(<Table labels={consumerTableLabels} {...base} />)
  expect(screen.getByRole("table")).toHaveAttribute("data-hover-effect", "highlight")
  for (const hoverEffect of [false, "automatic", "highlight", "lift"] as const) {
    rerender(<Table labels={consumerTableLabels} {...base} hoverEffect={hoverEffect} onHover={() => {}} />)
    expect(screen.getByRole("table")).toHaveAttribute(
      "data-hover-effect",
      hoverEffect === "automatic" ? "highlight" : String(hoverEffect),
    )
    expect(screen.getByRole("table")).not.toHaveAttribute("hoverEffect")
    expect(screen.getByRole("table")).not.toHaveAttribute("onHover")
    rerender(
      <Table hoverEffect={hoverEffect}>
        <tbody>
          <tr>
            <td>Semantic</td>
          </tr>
        </tbody>
      </Table>,
    )
    expect(screen.getByRole("table")).toHaveAttribute(
      "data-hover-effect",
      hoverEffect === "automatic" ? "highlight" : String(hoverEffect),
    )
  }
})

it("observes row boundaries independently of effects and composes native handlers", () => {
  const hover = vi.fn(),
    enter = vi.fn(),
    leave = vi.fn(),
    cancel = vi.fn()
  const { rerender } = render(
    <Table
      labels={consumerTableLabels}
      {...base}
      hoverEffect={false}
      onHover={hover}
      getRowProps={() => ({ onPointerEnter: enter, onPointerLeave: leave, onPointerCancel: cancel })}
    />,
  )
  const row = screen.getByText("Ada").closest("tr")
  if (!row) throw new Error("Missing row")
  fireEvent.pointerEnter(row, { pointerType: "touch" })
  fireEvent.pointerLeave(row, { pointerType: "touch" })
  expect(hover).not.toHaveBeenCalled()
  fireEvent.pointerEnter(row, { pointerType: "mouse" })
  fireEvent.pointerEnter(row, { pointerType: "mouse" })
  expect(hover.mock.calls).toEqual([[true, items[0]]])
  expect(enter).toHaveBeenCalled()
  fireEvent.pointerLeave(row, { pointerType: "mouse" })
  expect(hover.mock.calls).toEqual([
    [true, items[0]],
    [false, items[0]],
  ])
  expect(leave).toHaveBeenCalled()
  fireEvent.pointerEnter(row, { pointerType: "pen" })
  fireEvent.pointerCancel(row, { pointerType: "pen" })
  fireEvent.pointerLeave(row, { pointerType: "pen" })
  expect(hover).toHaveBeenCalledTimes(4)
  expect(cancel).toHaveBeenCalled()
  fireEvent.pointerEnter(row, { pointerType: "mouse" })
  rerender(<Table labels={consumerTableLabels} {...base} items={items.slice(1)} onHover={hover} />)
  expect(hover).toHaveBeenLastCalledWith(false, items[0])
  expect(hover).toHaveBeenCalledTimes(6)
})

it("clears hover when a child is collapsed and ignores unrelated pointer exits", () => {
  const hover = vi.fn()
  const [ada, bo] = items
  if (!ada || !bo) throw new Error("Missing items")
  const parent = { ...ada, children: [bo] }
  const props = { ...base, items: [parent], getChildren: (row: Item) => row.children, onHover: hover }
  const { rerender } = render(<Table labels={consumerTableLabels} {...props} expandedRows={["a"]} />)
  const first = screen.getByText("Ada").closest("tr"),
    second = screen.getByText("Bo").closest("tr")
  if (!first || !second) throw new Error("Missing rows")
  fireEvent.pointerEnter(first, { pointerType: "mouse" })
  fireEvent.pointerEnter(second, { pointerType: "mouse" })
  fireEvent.pointerLeave(first, { pointerType: "mouse" })
  expect(hover.mock.calls).toEqual([
    [true, parent],
    [false, parent],
    [true, items[1]],
  ])
  rerender(<Table labels={consumerTableLabels} {...props} expandedRows={[]} />)
  expect(hover).toHaveBeenLastCalledWith(false, items[1])
  expect(hover).toHaveBeenCalledTimes(4)
})

it("keeps hover observation current when item data or callbacks change", () => {
  const first = vi.fn(),
    next = vi.fn()
  const { rerender } = render(<Table labels={consumerTableLabels} {...base} onHover={first} />)
  const row = screen.getByText("Ada").closest("tr")
  if (!row) throw new Error("Missing row")
  fireEvent.pointerEnter(row, { pointerType: "mouse" })
  const updated = { id: "a", name: "Ada updated", count: 10 }
  rerender(<Table labels={consumerTableLabels} {...base} items={[updated]} onHover={next} hoverEffect="lift" />)
  expect(first).toHaveBeenCalledTimes(1)
  expect(next).not.toHaveBeenCalled()
  fireEvent.pointerLeave(row, { pointerType: "mouse" })
  expect(next).toHaveBeenCalledExactlyOnceWith(false, updated)
  rerender(<Table labels={consumerTableLabels} {...base} items={[updated]} hoverEffect={false} />)
  fireEvent.pointerEnter(row, { pointerType: "mouse" })
  fireEvent.pointerLeave(row, { pointerType: "mouse" })
  expect(next).toHaveBeenCalledTimes(1)
})

it("clears a hovered row once when the data table is unmounted", () => {
  const hover = vi.fn()
  const { unmount } = render(<Table labels={consumerTableLabels} {...base} onHover={hover} />)
  const row = screen.getByText("Ada").closest("tr")
  if (!row) throw new Error("Missing row")
  fireEvent.pointerEnter(row, { pointerType: "mouse" })
  unmount()
  expect(hover.mock.calls).toEqual([
    [true, items[0]],
    [false, items[0]],
  ])
})

function DraftCell({ item }: { item: Item }) {
  const [count, setCount] = useState(0)
  return (
    <button type="button" onClick={() => setCount(count + 1)}>
      {item.name} local {count}
    </button>
  )
}

it("retains selected/expanded descendant IDs while collapsed cell subtrees remount", () => {
  const child = { ...required(items[1]), children: [required(items[2])] }
  const tree = [{ ...required(items[0]), children: [child] }]
  render(
    <Table<Item>
      labels={consumerTableLabels}
      {...base}
      items={tree}
      getChildren={(item) => item.children}
      columns={[{ id: "name", label: "Name", header: "Name", renderCell: (item) => <DraftCell item={item} /> }]}
      selectionMode="multiple"
      defaultValue={["b", "c"]}
      defaultExpandedRows={["a", "b"]}
    />,
  )
  const original = screen.getByRole("button", { name: "Bo local 0" })
  fireEvent.click(original)
  expect(screen.getByRole("button", { name: "Bo local 1" })).toBe(original)
  fireEvent.click(screen.getByRole("button", { name: "Collapse Ada" }))
  expect(original).not.toBeInTheDocument()
  expect(screen.queryByRole("checkbox", { name: "Select Bo" })).toBeNull()
  fireEvent.click(screen.getByRole("button", { name: "Expand Ada" }))
  expect(screen.getByRole("button", { name: "Bo local 0" })).not.toBe(original)
  expect(screen.getByRole("checkbox", { name: "Select Bo" })).toBeChecked()
  expect(screen.getByRole("checkbox", { name: "Select Cy" })).toBeChecked()
  expect(screen.getByRole("button", { name: "Collapse Bo" })).toHaveAttribute("aria-expanded", "true")
})
