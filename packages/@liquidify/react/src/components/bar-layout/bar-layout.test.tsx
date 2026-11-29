import { runAxeUnit } from "../../test-utils/axe-unit"
import "../../test-utils/adaptive-browser"
import { act, fireEvent, render, screen } from "@testing-library/react"
import { createRef } from "react"
import { expect, it, vi } from "vitest"
import { BarLayout } from "./bar-layout"

it("forwards the root ref and preserves child handlers and state", () => {
  const ref = createRef<HTMLDivElement>()
  const change = vi.fn()
  const { rerender } = render(
    <BarLayout ref={ref} start={<input aria-label="Draft" defaultValue="seed" onChange={change} />} />,
  )
  const field = screen.getByLabelText("Draft")
  fireEvent.change(field, { target: { value: "edited" } })
  rerender(<BarLayout ref={ref} start={<input aria-label="Draft" defaultValue="seed" onChange={change} />} />)
  expect(screen.getByLabelText("Draft")).toBe(field)
  expect(field).toHaveValue("edited")
  expect(change).toHaveBeenCalledTimes(1)
  expect(ref.current).toContainElement(field)
})

it("provides accessible semantics for composed content", async () => {
  const { container } = render(<BarLayout start={<button type="button">Back</button>} />)
  expect(await runAxeUnit(container)).toEqual([])
})

it("observes container and content resizing and releases observations on unmount", () => {
  const nativeObserver = globalThis.ResizeObserver
  const nativeRequestFrame = globalThis.requestAnimationFrame
  const nativeCancelFrame = globalThis.cancelAnimationFrame
  const observed = new Set<Element>()
  const disconnect = vi.fn(() => observed.clear())
  let flushFrame: FrameRequestCallback = () => {}
  const requestFrame = vi.fn((callback: FrameRequestCallback) => {
    flushFrame = callback
    return 42
  })
  const cancelFrame = vi.fn()
  let notify = () => {}
  vi.stubGlobal("requestAnimationFrame", requestFrame)
  vi.stubGlobal("cancelAnimationFrame", cancelFrame)
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(onResize: () => void) {
        notify = onResize
      }
      observe(node: Element) {
        observed.add(node)
      }
      disconnect = disconnect
    },
  )
  try {
    const ref = createRef<HTMLDivElement>()
    const { unmount } = render(<BarLayout ref={ref} start={<button type="button">Back</button>} center="Title" />)
    const root = ref.current
    const items = root?.querySelector(".lq-bar-layout-items")
    expect(root).not.toBeNull()
    expect(items).toBeTruthy()
    if (!root || !items) throw new Error("Missing measured layout")
    expect(observed.has(root)).toBe(true)
    expect(observed.has(items)).toBe(true)
    notify()
    notify()
    expect(requestFrame).toHaveBeenCalledOnce()
    vi.spyOn(items, "getBoundingClientRect").mockReturnValue({ width: 84 } as DOMRect)
    act(() => flushFrame(0))
    expect(root.style.getPropertyValue("--bar-start-size")).toBe("84px")
    notify()
    expect(requestFrame).toHaveBeenCalledTimes(2)
    unmount()
    expect(disconnect).toHaveBeenCalledOnce()
    expect(cancelFrame).toHaveBeenCalledWith(42)
    expect(observed.size).toBe(0)
  } finally {
    vi.stubGlobal("ResizeObserver", nativeObserver)
    vi.stubGlobal("requestAnimationFrame", nativeRequestFrame)
    vi.stubGlobal("cancelAnimationFrame", nativeCancelFrame)
  }
})

it("cleans up replaced React 19 callback refs without replacing caller controls", () => {
  const detached = vi.fn()
  const firstRef = vi.fn(() => detached)
  const nextRef = vi.fn()
  const { rerender, unmount } = render(
    <BarLayout ref={firstRef} center={<input aria-label="Owned draft" defaultValue="seed" />} />,
  )
  const draft = screen.getByLabelText("Owned draft")
  fireEvent.change(draft, { target: { value: "retained" } })
  rerender(<BarLayout ref={nextRef} center={<input aria-label="Owned draft" defaultValue="seed" />} />)
  expect(detached).toHaveBeenCalledOnce()
  expect(screen.getByLabelText("Owned draft")).toBe(draft)
  expect(draft).toHaveValue("retained")
  unmount()
  expect(nextRef).toHaveBeenLastCalledWith(null)
})
