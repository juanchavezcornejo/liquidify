import { GlassPrimitive } from "@liquidify/glass"
import { runAxeUnit } from "../../test-utils/axe-unit"
import "../../test-utils/adaptive-browser"
import { fireEvent, render, screen } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import { describeControlledStateContract } from "../../shared/use-controllable-state.matrix"
import { Button } from "../button/button"
import { NavigationSplitView } from "../navigation-split-view/navigation-split-view"
import { MinimizableBarRegion } from "./minimizable-bar-region"

const items = [{ id: "action", content: <Button aria-label="Action">Action</Button> }]
it("expansion skips closed disclosure content while allowing its summary controls", () => {
  render(
    <MinimizableBarRegion
      mode="independent"
      defaultMinimized
      expandLabel="Expand"
      animated={false}
      items={[
        {
          id: "disclosure",
          content: (
            <GlassPrimitive>
              <details>
                <summary>
                  <button type="button">Summary action</button>
                </summary>
                <button type="button" aria-current="page">
                  Hidden current action
                </button>
              </details>
            </GlassPrimitive>
          ),
        },
      ]}
    />,
  )
  const trigger = screen.getByRole("button", { name: "Expand" })
  trigger.focus()
  fireEvent.click(trigger)
  expect(screen.getByRole("button", { name: "Summary action" })).toHaveFocus()
})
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
          trigger={(props) => <Button loadingLabel="Loading" {...props} onClick={(event) => event.preventDefault()} />}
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
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      bottomBar={{ state: "expanded", center: content }}
    >
      {null}
    </NavigationSplitView>,
  )
  const field = screen.getByLabelText("Draft")
  fireEvent.change(field, { target: { value: "edited" } })
  rerender(
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      bottomBar={{ state: "minimized", center: content }}
    >
      {null}
    </NavigationSplitView>,
  )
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
      items={[{ id: "action", content: <Button aria-label="Action">Action</Button> }]}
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
          { id: "first", content: <Button aria-label="First">First</Button> },
          {
            id: "selected",
            content: (
              <Button aria-label="Selected" aria-current="page">
                Selected
              </Button>
            ),
          },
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
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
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

it("hands focus from retained items to a custom restore trigger only on committed minimization", () => {
  const onMinimizedChange = vi.fn()
  const view = (minimized: boolean) => (
    <>
      <button type="button">Outside</button>
      <MinimizableBarRegion
        mode="independent"
        minimized={minimized}
        onMinimizedChange={onMinimizedChange}
        animated={false}
        trigger={(props) => (
          <Button loadingLabel="Loading" {...props} aria-label={props["aria-label"]}>
            Custom restore
          </Button>
        )}
        expandLabel="Expand"
        items={[
          {
            id: "draft",
            content: (
              <GlassPrimitive>
                <input aria-label="Retained draft" defaultValue="seed" />
              </GlassPrimitive>
            ),
          },
        ]}
      />
    </>
  )
  const { rerender } = render(view(false))
  const field = screen.getByLabelText("Retained draft")
  fireEvent.change(field, { target: { value: "edited" } })
  field.focus()
  rerender(view(false))
  expect(field).toHaveFocus()
  rerender(view(true))
  expect(screen.getByRole("button", { name: "Expand" })).toHaveFocus()
  expect(screen.getByLabelText("Retained draft")).toBe(field)
  expect(field).toHaveValue("edited")
  expect(onMinimizedChange).not.toHaveBeenCalled()
  rerender(view(false))
  screen.getByRole("button", { name: "Outside" }).focus()
  rerender(view(true))
  expect(screen.getByRole("button", { name: "Outside" })).toHaveFocus()
})

it("hands focused layout-following items to the restore trigger on committed bar minimization", () => {
  const view = (state: "expanded" | "minimized") => (
    <NavigationSplitView
      skipLinkLabel={"Skip to content"}
      backLabel={"Back"}
      compactSidebarLabel={"Navigation"}
      compactSidebarCloseLabel={"Close navigation"}
      sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
      compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
      bottomBar={{
        state,
        center: (
          <MinimizableBarRegion
            animated={false}
            expandLabel="Restore layout actions"
            items={[
              {
                id: "field",
                content: (
                  <GlassPrimitive>
                    <input aria-label="Layout draft" />
                  </GlassPrimitive>
                ),
              },
            ]}
          />
        ),
      }}
    >
      {null}
    </NavigationSplitView>
  )
  const { rerender } = render(view("expanded"))
  screen.getByLabelText("Layout draft").focus()
  rerender(view("minimized"))
  expect(screen.getByRole("button", { name: "Restore layout actions" })).toHaveFocus()
})

for (const kind of ["input", "textarea", "select"] as const) {
  it(`skips decorative, disabled and hidden selection markers before an available ${kind}`, () => {
    const control =
      kind === "input" ? (
        <input aria-label="Available" />
      ) : kind === "textarea" ? (
        <textarea aria-label="Available" />
      ) : (
        <select aria-label="Available">
          <option>Choice</option>
        </select>
      )
    render(
      <MinimizableBarRegion
        mode="independent"
        defaultMinimized
        animated={false}
        expandLabel="Expand"
        items={[
          {
            id: "content",
            content: (
              <GlassPrimitive>
                <span aria-current="page">Decorative current marker</span>
                <button type="button" disabled aria-current="page">
                  Disabled selected
                </button>
                <div style={{ display: "none" }}>
                  <button type="button" aria-current="page">
                    CSS-hidden selected
                  </button>
                </div>
                <button type="button" hidden aria-current="page">
                  Hidden selected
                </button>
                {control}
              </GlassPrimitive>
            ),
          },
        ]}
      />,
    )
    const trigger = screen.getByRole("button", { name: "Expand" })
    trigger.focus()
    fireEvent.click(trigger)
    expect(screen.getByLabelText("Available")).toHaveFocus()
  })
}

it("continues past a preferred candidate that cannot receive focus", () => {
  render(
    <MinimizableBarRegion
      mode="independent"
      defaultMinimized
      animated={false}
      expandLabel="Expand"
      items={[
        {
          id: "content",
          content: (
            <GlassPrimitive>
              <button type="button" aria-current="page">
                Preferred
              </button>
              <input aria-label="Fallback" />
            </GlassPrimitive>
          ),
        },
      ]}
    />,
  )
  const preferred = screen.getByText("Preferred")
  vi.spyOn(preferred, "focus").mockImplementation(() => {})
  const trigger = screen.getByRole("button", { name: "Expand" })
  trigger.focus()
  fireEvent.click(trigger)
  expect(screen.getByLabelText("Fallback")).toHaveFocus()
})

it("keeps consumer-moved focus authoritative during expansion", () => {
  render(
    <>
      <button type="button">Consumer target</button>
      <MinimizableBarRegion
        mode="independent"
        defaultMinimized
        animated={false}
        expandLabel="Expand"
        onExpandAutoFocus={() => screen.getByRole("button", { name: "Consumer target" }).focus()}
        items={items}
      />
    </>,
  )
  const trigger = screen.getByRole("button", { name: "Expand" })
  trigger.focus()
  fireEvent.click(trigger)
  expect(screen.getByRole("button", { name: "Consumer target" })).toHaveFocus()
})

it("releases its measured width when grow is enabled, including while minimized", () => {
  const measure = vi
    .spyOn(HTMLElement.prototype, "getBoundingClientRect")
    .mockReturnValue({ width: 240, height: 44, x: 0, y: 0 } as DOMRect)
  const content = (grow: boolean, minimized: boolean) => (
    <MinimizableBarRegion
      mode="independent"
      grow={grow}
      minimized={minimized}
      items={items}
      expandLabel="Restore"
      animated={false}
    />
  )
  const view = render(content(false, false))
  const region = view.container.firstElementChild as HTMLElement
  expect(region.style.minWidth).toBe("240px")
  view.rerender(content(true, false))
  expect(region.style.minWidth).toBe("")
  expect(region.style.minHeight).toBe("44px")
  view.rerender(content(false, false))
  expect(region.style.minWidth).toBe("240px")
  view.rerender(content(true, true))
  expect(region.style.minWidth).toBe("")
  view.unmount()
  measure.mockRestore()
})
