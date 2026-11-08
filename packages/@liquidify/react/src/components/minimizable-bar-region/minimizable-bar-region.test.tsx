import { runAxeUnit } from "../../test-utils/axe-unit"
import "../../test-utils/adaptive-browser"
import { fireEvent, render, screen } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import { describeControlledStateContract } from "../../shared/use-controllable-state.matrix"
import { Button } from "../button/button"
import { NavigationSplitView } from "../navigation-split-view/navigation-split-view"
import { MinimizableBarRegion } from "./minimizable-bar-region"

const items = [{ id: "action", content: <Button>Action</Button> }]
describeControlledStateContract<boolean>({
  componentName: "MinimizableBarRegion",
  propName: "minimized",
  initial: true,
  other: false,
  expectedRequest: false,
  element: ({ value, defaultValue, onChange }) => (
    <MinimizableBarRegion
      mode="independent"
      minimized={value}
      defaultMinimized={defaultValue}
      onMinimizedChange={onChange}
      items={items}
      expandLabel="Expand"
      animated={false}
    />
  ),
  readValue: () => document.querySelector("[data-minimized]")?.getAttribute("data-minimized") === "true",
  requestChange: () => fireEvent.click(screen.getByRole("button", { name: "Expand" })),
  ssrMarker: (value) => `data-minimized="${value}"`,
  silentInteractions: [
    {
      name: "cancelled expansion",
      element: (onChange) => (
        <MinimizableBarRegion
          mode="independent"
          defaultMinimized
          onMinimizedChange={onChange}
          items={items}
          expandLabel="Expand"
          animated={false}
          trigger={(props) => <Button {...props} onClick={(event) => event.preventDefault()} />}
        />
      ),
      interact: () => fireEvent.click(screen.getByRole("button", { name: "Expand" })),
    },
  ],
})

it("can stay expanded inside a minimized bar and retains the same field node", () => {
  const content = (
    <MinimizableBarRegion
      mode="independent"
      items={[{ id: "draft", content: <input aria-label="Draft" defaultValue="seed" /> }]}
      expandLabel="Expand"
    />
  )
  const { rerender } = render(
    <NavigationSplitView bottomBar={{ state: "expanded", center: content }}>{null}</NavigationSplitView>,
  )
  const field = screen.getByLabelText("Draft")
  fireEvent.change(field, { target: { value: "edited" } })
  rerender(<NavigationSplitView bottomBar={{ state: "minimized", center: content }}>{null}</NavigationSplitView>)
  expect(screen.getByLabelText("Draft")).toBe(field)
  expect(field).toHaveValue("edited")
  expect(document.querySelector("[data-minimized]")).toHaveAttribute("data-minimized", "false")
})

it("provides accessible semantics for composed content", async () => {
  const { container } = render(
    <MinimizableBarRegion
      mode="independent"
      defaultMinimized
      expandLabel="Expand actions"
      items={[{ id: "action", content: <Button>Action</Button> }]}
      animated={false}
    />,
  )
  expect(await runAxeUnit(container)).toEqual([])
})

for (const cancelled of [false, true]) {
  it(`reserves geometry and honors consumer focus cancellation: ${cancelled}`, () => {
    const measure = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockReturnValue({ width: 120, height: 44, x: 0, y: 0 } as DOMRect)
    const onExpandAutoFocus = vi.fn((event: Event) => {
      if (cancelled) event.preventDefault()
    })
    const view = render(
      <MinimizableBarRegion
        mode="independent"
        defaultMinimized
        expandLabel="Expand"
        animated={false}
        onExpandAutoFocus={onExpandAutoFocus}
        items={[
          { id: "first", content: <Button>First</Button> },
          { id: "selected", content: <Button aria-current="page">Selected</Button> },
        ]}
      />,
    )
    const trigger = screen.getByRole("button", { name: "Expand" })
    trigger.focus()
    fireEvent.click(trigger)
    expect(onExpandAutoFocus).toHaveBeenCalledOnce()
    expect(view.container.firstElementChild).toHaveStyle({ minHeight: "44px", minWidth: "120px" })
    if (!cancelled) expect(screen.getByRole("button", { name: "Selected" })).toHaveFocus()
    else expect(onExpandAutoFocus.mock.calls[0]?.[0].defaultPrevented).toBe(true)
    view.unmount()
    measure.mockRestore()
  })
}

it("requests expansion from its containing layout and restores sidebar toggle focus", () => {
  render(
    <NavigationSplitView
      sidebar={<p>Sidebar content</p>}
      bottomBar={{
        defaultState: "minimized",
        center: <MinimizableBarRegion items={items} expandLabel="Expand" animated={false} />,
      }}
    >
      Content
    </NavigationSplitView>,
  )
  fireEvent.click(screen.getByRole("button", { name: "Expand" }))
  expect(document.querySelector(".lq-adaptive-app")).toHaveAttribute("data-bottom-state", "expanded")
  fireEvent.focus(screen.getByRole("button", { name: "Hide sidebar" }))
  expect(document.querySelector(".lq-adaptive-app")).toHaveAttribute("data-top-state", "expanded")
})
