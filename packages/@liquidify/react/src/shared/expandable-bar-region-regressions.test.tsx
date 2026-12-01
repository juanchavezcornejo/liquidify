import "../test-utils/adaptive-browser"
import { fireEvent, render, screen } from "@testing-library/react"
import { StrictMode, useState } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  type AppBarExpandableRegionProps,
  ExpandableBarRegion,
} from "../components/expandable-bar-region/expandable-bar-region"

afterEach(() => vi.restoreAllMocks())

function Draft() {
  const [value, setValue] = useState("seed")
  return <input aria-label="Draft" value={value} onChange={(event) => setValue(event.target.value)} />
}

describe.each([false, true])("placement identity with StrictMode=%s", (strict) => {
  it.each([false, true])("retains child state and selection with controlled=%s", (controlled) => {
    const changes = vi.fn()
    const items = [{ id: "draft", content: <Draft /> }]
    const element = (side: "top" | "bottom", open = true) => {
      const region = (
        <ExpandableBarRegion
          actionLabels={{ expand: "Expand actions", close: "Close actions" }}
          label="Actions"
          animated={false}
          items={items}
          side={side}
          {...(controlled ? { open, onOpenChange: changes } : { defaultOpen: true, onOpenChange: changes })}
        />
      )
      return strict ? <StrictMode>{region}</StrictMode> : region
    }
    const view = render(element("bottom"))
    const field = screen.getByRole("textbox", { name: "Draft" }) as HTMLInputElement
    const trigger = screen.getByRole("button", { name: "Close actions" })
    const contentId = trigger.getAttribute("aria-controls")
    fireEvent.change(field, { target: { value: "UNSAVED DRAFT" } })
    field.focus()
    field.setSelectionRange(2, 6)
    for (const side of ["top", "bottom"] as const) {
      view.rerender(element(side))
      expect(screen.getByRole("textbox", { name: "Draft" })).toBe(field)
      expect(field).toHaveValue("UNSAVED DRAFT")
      expect(field.selectionStart).toBe(2)
      expect(field.selectionEnd).toBe(6)
      expect(field).toHaveFocus()
      expect(trigger).toHaveAttribute("aria-controls", contentId)
      if (!contentId) throw new Error("Missing disclosure relationship")
      const content = document.getElementById(contentId)
      if (!content) throw new Error("Missing persistent content")
      expect(Boolean(content.compareDocumentPosition(trigger) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(side === "top")
    }
    expect(changes).not.toHaveBeenCalled()
    if (controlled) view.rerender(element("bottom", false))
    else fireEvent.click(trigger)
    view.rerender(element("top", false))
    expect(document.querySelector('input[aria-label="Draft"]')).toBe(field)
    if (controlled) view.rerender(element("top", true))
    else fireEvent.click(trigger)
    expect(screen.getByRole("textbox", { name: "Draft" })).toBe(field)
    expect(field).toHaveValue("UNSAVED DRAFT")
  })
})

function mockGeometry() {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const id = this.dataset.glassMorphItem
    return {
      x: 0,
      y: id === "trigger" ? 0 : 64,
      width: 120,
      height: 44,
      top: 0,
      left: 0,
      right: 120,
      bottom: 44,
      toJSON() {},
    } as DOMRect
  })
}

it.each(["default", "cancel", "destination", "destination-without-cancel"] as const)(
  "dispatches close focus before recovery: %s",
  (mode) => {
    mockGeometry()
    const callback = vi.fn((event: Event) => {
      expect(focus).not.toHaveBeenCalled()
      if (mode === "cancel" || mode === "destination") event.preventDefault()
      if (mode.startsWith("destination")) screen.getByText("Outside").focus()
    })
    const view = render(
      <>
        <button type="button">Outside</button>
        <ExpandableBarRegion
          actionLabels={{ expand: "Expand actions", close: "Close actions" }}
          label="Actions"
          open
          animated={false}
          onCloseAutoFocus={callback}
          items={[{ id: "draft", content: <Draft /> }]}
        />
      </>,
    )
    const trigger = screen.getByRole("button", { name: "Close actions" })
    screen.getByRole("textbox").focus()
    const focus = vi.spyOn(trigger, "focus")
    view.rerender(
      <>
        <button type="button">Outside</button>
        <ExpandableBarRegion
          actionLabels={{ expand: "Expand actions", close: "Close actions" }}
          label="Actions"
          open={false}
          animated={false}
          onCloseAutoFocus={callback}
          items={[{ id: "draft", content: <Draft /> }]}
        />
      </>,
    )
    expect(callback).toHaveBeenCalledTimes(1)
    expect(focus).toHaveBeenCalledTimes(mode === "default" ? 1 : 0)
    if (mode.startsWith("destination")) expect(screen.getByText("Outside")).toHaveFocus()
  },
)

it("does not reclaim outside focus on a parent-controlled close", () => {
  mockGeometry()
  const callback = vi.fn()
  const element = (open: boolean) => (
    <>
      <button type="button">Outside</button>
      <ExpandableBarRegion
        actionLabels={{ expand: "Expand actions", close: "Close actions" }}
        label="Actions"
        open={open}
        animated={false}
        onCloseAutoFocus={callback}
        items={[{ id: "draft", content: <Draft /> }]}
      />
    </>
  )
  const view = render(element(true))
  screen.getByRole("textbox").focus()
  screen.getByText("Outside").focus()
  view.rerender(element(false))
  expect(callback).not.toHaveBeenCalled()
  expect(screen.getByText("Outside")).toHaveFocus()
})

it("filters raw JavaScript style while retaining native root props", () => {
  const click = vi.fn()
  const unsafe = {
    actionLabels: { expand: "Expand actions", close: "Close actions" },
    style: { backgroundColor: "red" },
  } as unknown as AppBarExpandableRegionProps
  render(
    <ExpandableBarRegion
      {...unsafe}
      label="Actions"
      items={[]}
      id="native-root"
      className="caller-class"
      aria-label="Caller name"
      onClick={click}
    />,
  )
  const root = screen.getByRole("group", { name: "Caller name" })
  expect(root).toHaveAttribute("id", "native-root")
  expect(root).toHaveClass("caller-class")
  expect(root).not.toHaveAttribute("style")
  fireEvent.click(root)
  expect(click).toHaveBeenCalledTimes(1)
})
