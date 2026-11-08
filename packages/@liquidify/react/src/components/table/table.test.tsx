import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { createRef } from "react"
import { renderToString } from "react-dom/server"
import { expect, it, vi } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Table, type TableColumn, type TableDragDropOptions } from "./table"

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
  rerender(<Table<Item> {...base} />)
  expect(container.querySelector('[role="region"]')).toBeNull()
  rerender(<Table<Item> {...base} aria-label="Named" />)
  expect(screen.getByRole("region", { name: "Named" })).toBeInTheDocument()
})
it("preserves complex cell content and renders without browser state on the server", () => {
  const codeColumns = [{ id: "code", label: "Code", header: "Code", renderCell: () => <code>@liquidify/react</code> }]
  const { container } = render(<Table<Item> {...base} columns={codeColumns} />)
  expect(container.querySelector("code")).toHaveTextContent("@liquidify/react")
  expect(renderToString(<Table<Item> {...base} caption="SSR" />)).toContain("SSR")
})
it("supports controlled and uncontrolled single selection without mutating controlled values", () => {
  const changed = vi.fn()
  const { rerender } = render(
    <Table<Item> {...base} selectionMode={"single" as const} defaultValue="a" onChange={changed} />,
  )
  fireEvent.click(screen.getByRole("radio", { name: "Select Bo" }))
  expect(changed).toHaveBeenLastCalledWith("b")
  expect(screen.getByRole("radio", { name: "Select Bo" })).toBeChecked()
  rerender(<Table<Item> {...base} key="controlled" selectionMode={"single" as const} value="a" onChange={changed} />)
  fireEvent.click(screen.getByRole("radio", { name: "Select Bo" }))
  expect(changed).toHaveBeenLastCalledWith("b")
  expect(screen.getByRole("radio", { name: "Select Ada" })).toBeChecked()
})
it("selects visible eligible rows and preserves disabled selection", () => {
  const changed = vi.fn()
  render(
    <Table<Item>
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
  render(<Table<Item> {...base} onSortOrderChange={changed} />)
  fireEvent.click(screen.getByRole("button", { name: "Name" }))
  expect(changed).toHaveBeenLastCalledWith([{ columnId: "name", direction: "ascending" }])
  fireEvent.click(screen.getByRole("button", { name: "Count" }), { shiftKey: true })
  expect(changed).toHaveBeenLastCalledWith([
    { columnId: "name", direction: "ascending" },
    { columnId: "count", direction: "ascending" },
  ])
  fireEvent.click(screen.getByRole("button", { name: "Name ↑" }))
  expect(changed).toHaveBeenLastCalledWith([{ columnId: "name", direction: "descending" }])
  fireEvent.click(screen.getByRole("button", { name: "Name ↓" }))
  expect(changed).toHaveBeenLastCalledWith([])
  expect(screen.getAllByRole("row")[1]).toHaveTextContent("Ada")
})
it("keeps expansion independent from selection and restores descendants", () => {
  const tree = [{ ...required(items[0]), children: [required(items[1])] }, required(items[2])]
  render(
    <Table<Item>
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
  render(<Table<Item> {...base} customizable onColumnCustomizationChange={changed} />)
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
  render(<Table<Item> {...base} dragDrop={{ getDragItems: () => [{ type: "text/plain", data: "a" }], onDrop }} />)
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
  render(<Table<Item> {...base} dragDrop={{ acceptedTypes: ["Files"], onDrop }} />)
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
      labels={{ selectRow: (label: string) => `Elegir ${label}` }}
    />,
  )
  expect(screen.getByRole("radio", { name: "Elegir Ada" })).toBeInTheDocument()
  expect(screen.getByText("Compact Ada")).toBeInTheDocument()
  expect(screen.getByRole("link", { name: "Open Ada" })).toHaveAttribute("href", "#a")
})
it("rejects duplicate row and column IDs before producing ambiguous state", () => {
  expect(() => renderToString(<Table<Item> {...base} items={[required(items[0]), required(items[0])]} />)).toThrow(
    "duplicate or cyclic",
  )
  expect(() =>
    renderToString(<Table<Item> {...base} columns={[required(columns[0]), required(columns[0])]} />),
  ).toThrow("column IDs")
})
it("range-selects eligible rows once from the selection anchor", () => {
  const changed = vi.fn()
  render(<Table<Item> {...base} selectionMode={"multiple" as const} onChange={changed} />)
  fireEvent.click(screen.getByRole("checkbox", { name: "Select Ada" }))
  changed.mockClear()
  fireEvent.click(screen.getByRole("checkbox", { name: "Select Cy" }), { shiftKey: true })
  expect(changed).toHaveBeenCalledTimes(1)
  expect(changed).toHaveBeenLastCalledWith(["a", "b", "c"])
})
it("uses touch pointer capture for transfers and Escape for move cancellation", async () => {
  const onDrop = vi.fn().mockResolvedValue(true)
  render(<Table<Item> {...base} dragDrop={{ getDragItems: () => [{ type: "text/plain", data: "a" }], onDrop }} />)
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
    <Table<Item> {...base} columnCustomization={{ order: [], hidden: [], widths: { name: "extraWide" as const } }} />,
  )
  expect(screen.getAllByRole("columnheader")[0]).toHaveAttribute("data-width", "wide")
  expect(() =>
    renderToString(
      <Table<Item>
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
  render(<Table<Item> {...base} dragDrop={{ getDragItems: () => [{ type: "text/plain", data: "a" }], onDrop }} />)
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
  render(<Table<Item> {...base} dragDrop={{ getDragItems: () => [], onDrop }} />)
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
  render(<Table<Item> {...base} selectionMode={"multiple" as const} defaultValue={["a", "b"]} onChange={changed} />)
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
  render(<Table<Item> {...base} selectionMode={"multiple" as const} columnHeaders={"hidden" as const} />)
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
  render(<Table<Item> {...base} dragDrop={{ canDrop, onDrop }} />)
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
    <Table<Item> {...base} getRowProps={() => ({ onDragOver: cancelled, onDrop: cancelled })} dragDrop={{ onDrop }} />,
  )
  const row = required(screen.getAllByRole("row")[1])
  fireEvent.dragOver(row)
  fireEvent.drop(row)
  expect(cancelled).toHaveBeenCalledTimes(2)
  expect(onDrop).not.toHaveBeenCalled()
  expect(row).not.toHaveAttribute("data-drop-position")
  rerender(<Table<Item> {...base} dragDrop={{ onDrop }} />)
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
