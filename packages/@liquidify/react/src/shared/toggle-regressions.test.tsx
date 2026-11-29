import { cleanup, createEvent, fireEvent, render, screen } from "@testing-library/react"
import { useState } from "react"
import { flushSync } from "react-dom"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Toggle } from "../components/toggle/toggle"

function pointer(
  control: Element,
  kind: "pointerDown" | "pointerMove" | "pointerUp",
  clientX: number,
  button = 0,
  pointerType = "mouse",
) {
  const event = createEvent[kind](control)
  Object.defineProperties(event, {
    clientX: { value: clientX },
    button: { value: button },
    pointerId: { value: 1 },
    pointerType: { value: pointerType },
  })
  fireEvent(control, event)
}

function position(control: Element) {
  const thumb = control.querySelector<HTMLElement>(".lq-toggle-thumb")
  if (!thumb) throw new Error("Missing Toggle thumb")
  return thumb.style.getPropertyValue("--lq-lens-x")
}

beforeEach(() => {
  vi.useFakeTimers()
  document.documentElement.setAttribute("data-platform", "macos")
  vi.stubGlobal("matchMedia", (media: string) => ({
    matches: media.includes("reduced-motion"),
    media,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const width = this.classList.contains("lq-toggle-thumb") ? 28 : 100
    return { x: 0, y: 0, left: 0, top: 0, right: width, bottom: 32, width, height: 32, toJSON: () => ({}) }
  })
  Object.defineProperty(HTMLElement.prototype, "setPointerCapture", { configurable: true, value: vi.fn() })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  delete (HTMLElement.prototype as Partial<HTMLElement>).setPointerCapture
})

describe("Toggle controlled animation regressions", () => {
  it.each([false, true])("settles a rejected click back to checked=%s", (checked) => {
    const change = vi.fn()
    render(<Toggle aria-label="Rejected" checked={checked} onChange={change} />)
    const control = screen.getByRole("switch", { name: "Rejected" })
    const initial = position(control)
    fireEvent.click(control)
    vi.advanceTimersByTime(200)
    expect(change).toHaveBeenCalledExactlyOnceWith(!checked)
    expect(control).toHaveAttribute("aria-checked", String(checked))
    expect(position(control)).toBe(initial)
  })

  it("does not replay an obsolete request after a parent update during the delay", () => {
    const view = render(<Toggle aria-label="External" checked={false} />)
    const control = screen.getByRole("switch", { name: "External" })
    const initial = position(control)
    fireEvent.click(control)
    view.rerender(<Toggle aria-label="External" checked />)
    view.rerender(<Toggle aria-label="External" checked={false} />)
    vi.advanceTimersByTime(200)
    expect(position(control)).toBe(initial)
  })

  it.each([false, true])("settles a rejected drag back to checked=%s", (checked) => {
    const change = vi.fn()
    render(<Toggle aria-label="Rejected drag" checked={checked} onChange={change} />)
    const control = screen.getByRole("switch", { name: "Rejected drag" })
    const initial = position(control)
    pointer(control, "pointerDown", checked ? 95 : 5)
    pointer(control, "pointerMove", checked ? 5 : 95)
    pointer(control, "pointerUp", checked ? 5 : 95)
    expect(change).toHaveBeenCalledExactlyOnceWith(!checked)
    expect(position(control)).toBe(initial)
  })

  it.each([false, true])("keeps accepted drag geometry with synchronous parent update=%s", (synchronous) => {
    // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
    function Owner() {
      const [checked, setChecked] = useState(false)
      return (
        <Toggle
          aria-label="Accepted"
          checked={checked}
          onChange={(next) => {
            if (synchronous) flushSync(() => setChecked(next))
            else setChecked(next)
          }}
        />
      )
    }
    render(<Owner />)
    const control = screen.getByRole("switch", { name: "Accepted" })
    const initial = position(control)
    pointer(control, "pointerDown", 5)
    pointer(control, "pointerMove", 95)
    pointer(control, "pointerUp", 95)
    expect(control).toHaveAttribute("aria-checked", "true")
    expect(position(control)).not.toBe(initial)
  })
})

describe("Toggle fixed-geometry activation regressions", () => {
  it.each(["checkbox", "button"] as const)("%s leaves moved activation to the native click", (variant) => {
    const change = vi.fn()
    const click = vi.fn()
    render(
      <Toggle variant={variant} aria-label="Choice" onChange={change} onClick={click}>
        Choice
      </Toggle>,
    )
    const control = screen.getByRole(variant === "checkbox" ? "checkbox" : "switch", { name: "Choice" })
    pointer(control, "pointerDown", 95)
    pointer(control, "pointerMove", 5)
    pointer(control, "pointerUp", 5)
    expect(control.setPointerCapture).not.toHaveBeenCalled()
    expect(change).not.toHaveBeenCalled()
    fireEvent.click(control, { detail: 1 })
    expect(click).toHaveBeenCalledTimes(1)
    expect(change).toHaveBeenCalledExactlyOnceWith(true)
  })

  it.each([false, true])("mixed checkbox moved click requests true from backing=%s", (checked) => {
    const change = vi.fn()
    render(
      <Toggle variant="checkbox" aria-label="Mixed" checked={checked} indeterminate onChange={change}>
        Mixed
      </Toggle>,
    )
    const control = screen.getByRole("checkbox", { name: "Mixed" })
    pointer(control, "pointerDown", 95)
    pointer(control, "pointerMove", 5)
    pointer(control, "pointerUp", 5)
    fireEvent.click(control, { detail: 1 })
    expect(change).toHaveBeenCalledExactlyOnceWith(true)
  })

  it.each(["checkbox", "button"] as const)("%s moved click remains cancellable", (variant) => {
    const change = vi.fn()
    render(
      <Toggle variant={variant} aria-label="Cancelled" onChange={change} onClick={(event) => event.preventDefault()}>
        Cancelled
      </Toggle>,
    )
    const control = screen.getByRole(variant === "checkbox" ? "checkbox" : "switch", { name: "Cancelled" })
    pointer(control, "pointerDown", 5)
    pointer(control, "pointerMove", 95)
    pointer(control, "pointerUp", 95)
    fireEvent.click(control, { detail: 1 })
    expect(change).not.toHaveBeenCalled()
    expect(control).toHaveAttribute("aria-checked", "false")
  })
})

describe("Toggle pointer button regressions", () => {
  it.each([1, 2])("ignores mouse button %s without capture or notification", (button) => {
    const change = vi.fn()
    render(<Toggle aria-label="Secondary" onChange={change} />)
    const control = screen.getByRole("switch", { name: "Secondary" })
    const initial = position(control)
    pointer(control, "pointerDown", 5, button)
    pointer(control, "pointerMove", 95, button)
    pointer(control, "pointerUp", 95, button)
    expect(control.setPointerCapture).not.toHaveBeenCalled()
    expect(change).not.toHaveBeenCalled()
    expect(position(control)).toBe(initial)
  })

  it.each(["mouse", "touch", "pen"])("retains primary %s switch drag", (pointerType) => {
    const change = vi.fn()
    render(<Toggle aria-label="Primary" onChange={change} />)
    const control = screen.getByRole("switch", { name: "Primary" })
    pointer(control, "pointerDown", 5, 0, pointerType)
    pointer(control, "pointerMove", 95, 0, pointerType)
    pointer(control, "pointerUp", 95, 0, pointerType)
    expect(control.setPointerCapture).toHaveBeenCalledExactlyOnceWith(1)
    expect(change).toHaveBeenCalledExactlyOnceWith(true)
  })
})
