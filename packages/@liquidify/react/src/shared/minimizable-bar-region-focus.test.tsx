import "../test-utils/adaptive-browser"
import { GlassPrimitive } from "@liquidify/glass"
import { fireEvent, render, screen } from "@testing-library/react"
import { StrictMode } from "react"
import { expect, it, vi } from "vitest"
import { Button } from "../components/button/button"
import { MinimizableBarRegion } from "../components/minimizable-bar-region/minimizable-bar-region"
import { NavigationSplitView } from "../components/navigation-split-view/navigation-split-view"

const items = [
  {
    id: "draft",
    content: (
      <GlassPrimitive>
        <input aria-label="Inner draft" defaultValue="inner" />
      </GlassPrimitive>
    ),
  },
  {
    id: "selected",
    content: (
      <Button aria-label="Selected" aria-current="page">
        Selected
      </Button>
    ),
  },
] as const

it("hands expansion focus to a native summary without an explicit tabindex", () => {
  render(
    <MinimizableBarRegion
      mode="independent"
      defaultMinimized
      expandLabel="Restore"
      animated={false}
      items={[
        {
          id: "details",
          content: (
            <GlassPrimitive>
              <details>
                <summary>Options</summary>
                <button type="button" aria-current="page">
                  Concealed selected
                </button>
              </details>
            </GlassPrimitive>
          ),
        },
      ]}
    />,
  )
  const summary = screen.getByText("Options")
  screen.getByRole("button", { name: "Restore" }).focus()
  fireEvent.click(screen.getByRole("button", { name: "Restore" }))
  expect(summary).toHaveFocus()
  expect(summary).not.toHaveAttribute("tabindex")
  expect(screen.getByText("Concealed selected")).not.toHaveFocus()
})

it("excludes summary elements concealed inside another closed details", () => {
  render(
    <MinimizableBarRegion
      mode="independent"
      defaultMinimized
      expandLabel="Restore"
      animated={false}
      items={[
        {
          id: "details",
          content: (
            <GlassPrimitive>
              <details>
                <summary>Outer options</summary>
                <details>
                  <summary aria-current="page">Concealed summary</summary>
                </details>
              </details>
            </GlassPrimitive>
          ),
        },
      ]}
    />,
  )
  const trigger = screen.getByRole("button", { name: "Restore" })
  trigger.focus()
  fireEvent.click(trigger)
  expect(screen.getByText("Outer options")).toHaveFocus()
  expect(screen.getByText("Concealed summary")).not.toHaveFocus()
})

for (const layout of [false, true]) {
  for (const returnToTrigger of [false, true]) {
    it(`discards declined focus intent after leaving the trigger: layout=${layout}, return=${returnToTrigger}`, () => {
      const onRequest = vi.fn()
      const onExpandAutoFocus = vi.fn()
      const view = (minimized: boolean) => {
        const region = (
          <MinimizableBarRegion
            {...(layout ? {} : { mode: "independent" as const, minimized, onMinimizedChange: onRequest })}
            expandLabel="Restore"
            animated={false}
            items={items}
            onExpandAutoFocus={onExpandAutoFocus}
          />
        )
        return (
          <>
            <input aria-label="Outside draft" defaultValue="outside" />
            {layout ? (
              <NavigationSplitView
                skipLinkLabel={"Skip to content"}
                backLabel={"Back"}
                compactSidebarLabel={"Navigation"}
                compactSidebarCloseLabel={"Close navigation"}
                sidebarToggleLabels={{ show: "Show sidebar", hide: "Hide sidebar" }}
                compactNavigation={{ label: "Navigation", expandLabel: "Expand navigation" }}
                topBar={null}
                bottomBar={{ state: minimized ? "minimized" : "expanded", onStateChange: onRequest, center: region }}
              >
                {null}
              </NavigationSplitView>
            ) : (
              region
            )}
          </>
        )
      }
      const mounted = render(view(true))
      const trigger = screen.getByRole("button", { name: "Restore" })
      trigger.focus()
      fireEvent.click(trigger)
      expect(onRequest).toHaveBeenCalledOnce()
      const outside = screen.getByLabelText("Outside draft")
      fireEvent.change(outside, { target: { value: "Outside edited" } })
      outside.focus()
      if (returnToTrigger) trigger.focus()
      mounted.rerender(view(false))
      expect(screen.getByRole("button", { name: "Selected" })).not.toHaveFocus()
      if (!returnToTrigger) expect(outside).toHaveFocus()
      expect(outside).toHaveValue("Outside edited")
      expect(screen.getByLabelText("Inner draft")).toHaveValue("inner")
      expect(onExpandAutoFocus).not.toHaveBeenCalled()
    })
  }
}

it("discards an old trigger's intent when a custom trigger is replaced", () => {
  const onExpandAutoFocus = vi.fn()
  const view = (minimized: boolean, key: string) => (
    <MinimizableBarRegion
      mode="independent"
      minimized={minimized}
      expandLabel="Restore"
      items={items}
      animated={false}
      onExpandAutoFocus={onExpandAutoFocus}
      trigger={(props) => <Button loadingLabel="Loading" {...props} key={key} />}
    />
  )
  const mounted = render(view(true, "first"))
  const trigger = screen.getByRole("button", { name: "Restore" })
  trigger.focus()
  fireEvent.click(trigger)
  mounted.rerender(view(true, "second"))
  expect(screen.getByRole("button", { name: "Restore" })).not.toBe(trigger)
  mounted.rerender(view(false, "second"))
  expect(onExpandAutoFocus).not.toHaveBeenCalled()
  expect(screen.getByRole("button", { name: "Selected" })).not.toHaveFocus()
})

for (const response of ["restore", "cancel", "redirect"] as const) {
  it(`consumes delayed focus intent once and honors ${response} under StrictMode`, () => {
    const onExpandAutoFocus = vi.fn((event: Event) => {
      if (response === "cancel") event.preventDefault()
      if (response === "redirect") screen.getByLabelText("Outside draft").focus()
    })
    const view = (minimized: boolean) => (
      <StrictMode>
        <input aria-label="Outside draft" />
        <MinimizableBarRegion
          mode="independent"
          minimized={minimized}
          items={items}
          expandLabel="Restore"
          animated={false}
          onExpandAutoFocus={onExpandAutoFocus}
        />
      </StrictMode>
    )
    const mounted = render(view(true))
    const trigger = screen.getByRole("button", { name: "Restore" })
    trigger.focus()
    fireEvent.click(trigger)
    mounted.rerender(view(true))
    expect(onExpandAutoFocus).not.toHaveBeenCalled()
    mounted.rerender(view(false))
    expect(onExpandAutoFocus).toHaveBeenCalledOnce()
    if (response === "restore") expect(screen.getByRole("button", { name: "Selected" })).toHaveFocus()
    else expect(screen.getByRole("button", { name: "Selected" })).not.toHaveFocus()
    if (response === "redirect") expect(screen.getByLabelText("Outside draft")).toHaveFocus()
    mounted.rerender(view(false))
    expect(onExpandAutoFocus).toHaveBeenCalledOnce()
    mounted.unmount()
    render(view(false))
    expect(onExpandAutoFocus).toHaveBeenCalledOnce()
  })
}

it("balances React 19 root ref cleanup and replacement under StrictMode", () => {
  const attached: HTMLDivElement[] = []
  const cleaned: HTMLDivElement[] = []
  const makeRef = () => (node: HTMLDivElement | null) => {
    if (!node) return
    attached.push(node)
    return () => {
      cleaned.push(node)
    }
  }
  const first = makeRef()
  const second = makeRef()
  const view = (ref: typeof first) => (
    <StrictMode>
      <MinimizableBarRegion
        ref={ref}
        mode="independent"
        minimized
        items={items}
        expandLabel="Restore"
        animated={false}
      />
    </StrictMode>
  )
  const mounted = render(view(first))
  const root = mounted.container.firstElementChild
  expect(attached.every((node) => node === root && node.tagName === "DIV")).toBe(true)
  mounted.rerender(view(second))
  expect(mounted.container.firstElementChild).toBe(root)
  mounted.unmount()
  expect(cleaned).toEqual(attached)
})
