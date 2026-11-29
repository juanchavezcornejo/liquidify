/// <reference types="@testing-library/jest-dom" />
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { StrictMode, useEffect, useState } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Tabs, type TabsProps } from "../components/tabs/tabs"

// Mutation-Probe: restore key="panel", target-based pointer settling, or the
// missing labelProps forwarding and these state/geometry assertions fail.
const lens = vi.hoisted(() => ({ moveTo: vi.fn(), grab: vi.fn(), release: vi.fn() }))
vi.mock("@liquidify/glass", async (original) => ({
  ...(await original<typeof import("@liquidify/glass")>()),
  useLiquidLens: () => lens,
}))
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  vi.clearAllMocks()
})
const values = ["a", "b", "c"]
const items = (editor = false, order = values) =>
  order.map((v) => (
    <Tabs.Item key={v} value={v} label={v.toUpperCase()} icon={<svg />}>
      {editor ? <Editor id={v} /> : `Panel ${v}`}
    </Tabs.Item>
  ))
const lifecycle: string[] = []
function Editor({ id }: { id: string }) {
  const [text, setText] = useState(id)
  useEffect(() => {
    lifecycle.push(`mount:${id}`)
    return () => {
      lifecycle.push(`unmount:${id}`)
    }
  }, [id])
  return <input aria-label={`Draft ${id}`} value={text} onChange={(e) => setText(e.target.value)} />
}
function geometry() {
  const layout = { width: 80, rtl: false }
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const cells = Array.from(this.closest(".lq-tabs-bar")?.querySelectorAll(".lq-tabs-tab") ?? [])
    const index = cells.indexOf(this)
    const physical = layout.rtl ? cells.length - 1 - index : index
    const left = index < 0 ? 10 : 10 + physical * (layout.width + 20)
    const width = index < 0 ? layout.width * 3 + 40 : layout.width
    return { x: left, y: 0, left, right: left + width, top: 0, bottom: 50, width, height: 50, toJSON() {} } as DOMRect
  })
  HTMLElement.prototype.setPointerCapture = vi.fn()
  HTMLElement.prototype.hasPointerCapture = vi.fn(() => true)
  HTMLElement.prototype.releasePointerCapture = vi.fn()
  return layout
}
function drag() {
  const bar = screen.getByRole("tablist")
  fireEvent.pointerDown(screen.getByRole("tab", { name: "A" }), { clientX: 50, pointerId: 7, button: 0 })
  fireEvent.pointerMove(bar, { clientX: 250, pointerId: 7 })
  return bar
}

describe("Tabs audit regressions", () => {
  it("isolates same-type panel state while preserving the same active identity on reorder", () => {
    lifecycle.length = 0
    const view = render(<Tabs aria-label="Drafts">{items(true)}</Tabs>)
    fireEvent.change(screen.getByLabelText("Draft a"), { target: { value: "A only" } })
    view.rerender(<Tabs aria-label="Drafts">{items(true, [...values].reverse())}</Tabs>)
    expect(screen.getByLabelText("Draft a")).toHaveValue("A only")
    fireEvent.click(screen.getByRole("tab", { name: "B" }))
    expect(screen.getByLabelText("Draft b")).toHaveValue("b")
    expect(lifecycle).toEqual(["mount:a", "unmount:a", "mount:b"])
    fireEvent.click(screen.getByRole("tab", { name: "A" }))
    expect(screen.getByLabelText("Draft a")).toHaveValue("a")
  })

  it("forwards uniform labelProps in tab and navigation modes without wrapping caller elements", () => {
    const props = { labelProps: { weight: "bold", variant: "footnote" } } as Partial<TabsProps>
    const view = render(
      <Tabs aria-label="Labels" {...props}>
        {items()}
      </Tabs>,
    )
    for (const label of view.container.querySelectorAll(".lq-tabs-label")) {
      expect(label).toHaveAttribute("data-weight", "bold")
      expect(label).toHaveAttribute("data-variant", "footnote")
      expect(label).toHaveAttribute("data-color", "inherit")
    }
    view.rerender(
      <Tabs aria-label="Routes" {...props}>
        <Tabs.Item href="#a" icon={<svg />} label="Route" />
        <Tabs.Item href="#b" icon={<svg />} label={<em data-testid="own-label">Own</em>} />
      </Tabs>,
    )
    expect(screen.getByText("Route")).toHaveAttribute("data-weight", "bold")
    expect(screen.getByTestId("own-label").parentElement?.tagName).toBe("A")
  })

  it.each(["reject", "accept", "delay"])(
    "settles against the %s parent's accepted selection without duplicate requests",
    (mode) => {
      vi.useFakeTimers()
      geometry()
      const changed = vi.fn()
      // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
      function Parent() {
        const [value, setValue] = useState("a")
        return (
          <Tabs
            aria-label="Controlled"
            value={value}
            onChange={(next) => {
              changed(next)
              if (mode === "accept") setValue(next)
              if (mode === "delay") setTimeout(() => setValue(next), 40)
            }}
          >
            {items()}
          </Tabs>
        )
      }
      render(<Parent />)
      lens.moveTo.mockClear()
      const bar = drag()
      fireEvent.pointerUp(bar, { clientX: 250, pointerId: 7 })
      act(() => {
        vi.advanceTimersByTime(0)
      })
      expect(changed.mock.calls).toEqual([["c"]])
      expect(lens.moveTo.mock.lastCall?.[0]).toBe(mode === "accept" ? 200 : 0)
      if (mode === "delay") {
        act(() => {
          vi.advanceTimersByTime(40)
        })
        expect(screen.getByRole("tab", { name: "C" })).toHaveAttribute("aria-selected", "true")
        expect(lens.moveTo.mock.lastCall?.[0]).toBe(200)
      }
    },
  )

  it("reconciles cancellation and disabled interruption without retaining pointer capture", () => {
    vi.useFakeTimers()
    geometry()
    const changed = vi.fn()
    const view = render(
      <Tabs aria-label="Cancel" value="a" onChange={changed}>
        {items()}
      </Tabs>,
    )
    const bar = drag()
    fireEvent.pointerCancel(bar, { pointerId: 7 })
    act(() => {
      vi.advanceTimersByTime(0)
    })
    expect(lens.moveTo.mock.lastCall?.[0]).toBe(0)
    drag()
    view.rerender(
      <Tabs aria-label="Cancel" value="a" disabled onChange={changed}>
        {items()}
      </Tabs>,
    )
    act(() => {
      vi.advanceTimersByTime(0)
    })
    expect(lens.moveTo.mock.lastCall?.[0]).toBe(0)
    expect(bar.releasePointerCapture).toHaveBeenCalledWith(7)
    const count = changed.mock.calls.length
    fireEvent.pointerMove(bar, { clientX: 150, pointerId: 7 })
    fireEvent.pointerUp(bar, { clientX: 150, pointerId: 7 })
    expect(changed).toHaveBeenCalledTimes(count)
  })

  it("retargets resize, direction and item removal, releasing observers/timers in StrictMode", () => {
    vi.useFakeTimers()
    const layout = geometry()
    const observers: { callback: ResizeObserverCallback; disconnect: ReturnType<typeof vi.fn> }[] = []
    vi.stubGlobal(
      "ResizeObserver",
      class {
        disconnect = vi.fn()
        observe = vi.fn()
        unobserve = vi.fn()
        constructor(callback: ResizeObserverCallback) {
          observers.push({ callback, disconnect: this.disconnect })
        }
      },
    )
    const view = render(
      <StrictMode>
        <Tabs aria-label="Layout" value="c">
          {items()}
        </Tabs>
      </StrictMode>,
    )
    expect(lens.moveTo.mock.lastCall?.[0]).toBe(200)
    layout.width = 40
    act(() => {
      for (const o of observers) o.callback([], {} as ResizeObserver)
    })
    expect(lens.moveTo.mock.lastCall?.[0]).toBe(120)
    layout.rtl = true
    view.rerender(
      <StrictMode>
        <div dir="rtl">
          <Tabs aria-label="Layout" value="c">
            {items()}
          </Tabs>
        </div>
      </StrictMode>,
    )
    expect(lens.moveTo.mock.lastCall?.[0]).toBe(0)
    view.rerender(
      <StrictMode>
        <div dir="rtl">
          <Tabs aria-label="Layout" value="c">
            {items(false, ["a", "b"])}
          </Tabs>
        </div>
      </StrictMode>,
    )
    expect(screen.queryByRole("tabpanel")).not.toBeInTheDocument()
    view.unmount()
    const count = lens.moveTo.mock.calls.length
    act(() => {
      vi.runOnlyPendingTimers()
    })
    expect(lens.moveTo).toHaveBeenCalledTimes(count)
    expect(observers.length).toBeGreaterThan(0)
    expect(observers.every((o) => o.disconnect.mock.calls.length > 0)).toBe(true)
  })
})
