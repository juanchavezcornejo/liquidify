/// <reference types="@testing-library/jest-dom" />
import { act, cleanup, createEvent, fireEvent, render, screen } from "@testing-library/react"
import { StrictMode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { SegmentedControl, type SegmentedControlProps } from "../components/segmented-control/segmented-control"

const values = ["day", "week", "month"]
const items = (rows = values) =>
  rows.map((value) => (
    <SegmentedControl.Item key={value} value={value}>
      {value}
    </SegmentedControl.Item>
  ))
const group = () => screen.getByRole("radiogroup", { name: "Period" })
const radio = (value: string) => screen.getByRole("radio", { name: value })
const pointer = (
  target: Element | Document,
  type: "pointerDown" | "pointerUp" | "pointerCancel",
  x = 50,
  pointerId = 7,
) => {
  const event = createEvent[type](target, { bubbles: true })
  for (const [key, value] of Object.entries({ clientX: x, pointerId, button: 0 }))
    Object.defineProperty(event, key, { value })
  fireEvent(target, event)
}
const nativeForm = (container: HTMLElement): HTMLFormElement => {
  const form = container.querySelector("form")
  if (form === null) throw new Error("Missing form fixture")
  return form
}
const reset = async (form: HTMLFormElement) => {
  await act(async () => {
    form.reset()
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}
const expectSelection = (value: string | null) => {
  for (const input of screen.getAllByRole("radio") as HTMLInputElement[]) {
    expect(input.checked).toBe(input.value === value)
    expect(input).toHaveAttribute("aria-checked", String(input.value === value))
    expect(input.parentElement?.hasAttribute("data-selected")).toBe(input.value === value)
  }
}
const control = (props: Partial<SegmentedControlProps> = {}, rows = values) => (
  <SegmentedControl aria-label="Period" defaultValue="week" {...props}>
    {items(rows)}
  </SegmentedControl>
)
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    left: 0,
    right: 300,
    top: 0,
    bottom: 40,
    width: 300,
    height: 40,
    toJSON: () => ({}),
  })
  Object.defineProperty(HTMLElement.prototype, "setPointerCapture", { configurable: true, value: vi.fn() })
  Object.defineProperty(HTMLElement.prototype, "releasePointerCapture", { configurable: true, value: vi.fn() })
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  Reflect.deleteProperty(HTMLElement.prototype, "setPointerCapture")
  Reflect.deleteProperty(HTMLElement.prototype, "releasePointerCapture")
})

describe("SegmentedControl — pointer completion outside", () => {
  it("accepts the first next tap after a nonactive press ends outside", async () => {
    const onChange = vi.fn()
    render(control({ onChange }))
    pointer(group(), "pointerDown", 50)
    pointer(document, "pointerUp", -20)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    pointer(group(), "pointerDown", 250)
    pointer(group(), "pointerUp", 250)
    expectSelection("month")
    expect(onChange.mock.calls).toEqual([["day"], ["month"]])
    expect(group().setPointerCapture).not.toHaveBeenCalled()
  })
  it("ignores another pointer finishing the gesture, then completes its owner", async () => {
    const onChange = vi.fn()
    render(control({ onChange }))
    pointer(group(), "pointerDown", 50)
    pointer(document, "pointerUp", -20, 8)
    pointer(group(), "pointerDown", 250, 8)
    expectSelection("day")
    pointer(document, "pointerUp", -20, 7)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    pointer(group(), "pointerDown", 250, 8)
    pointer(group(), "pointerUp", 250, 8)
    expectSelection("month")
    expect(onChange).toHaveBeenCalledTimes(2)
  })
  it("cancels a press outside and removes its temporary document listeners", () => {
    render(control())
    const add = vi.spyOn(document, "addEventListener"),
      remove = vi.spyOn(document, "removeEventListener")
    pointer(group(), "pointerDown", 50)
    pointer(document, "pointerCancel")
    for (const type of ["pointerup", "pointercancel"]) {
      const entry = add.mock.calls.find((call) => call[0] === type)
      expect(entry).toBeDefined()
      expect(remove.mock.calls.some((call) => call[0] === type && call[1] === entry?.[1])).toBe(true)
    }
    pointer(group(), "pointerDown", 250)
    pointer(group(), "pointerUp", 250)
    expectSelection("month")
  })
  it.each(["disable", "unmount"])("cleans document handlers on %s during a press", (action) => {
    const onChange = vi.fn()
    const view = render(control({ onChange }))
    const add = vi.spyOn(document, "addEventListener"),
      remove = vi.spyOn(document, "removeEventListener")
    pointer(group(), "pointerDown", 50)
    if (action === "disable") view.rerender(control({ onChange, disabled: true }))
    else view.unmount()
    pointer(document, "pointerUp", 250)
    expect(onChange.mock.calls).toEqual([["day"]])
    for (const call of add.mock.calls.filter((call) => call[0] === "pointerup" || call[0] === "pointercancel"))
      expect(remove.mock.calls.some((entry) => entry[0] === call[0] && entry[1] === call[1])).toBe(true)
  })
})

describe("SegmentedControl — native form reset", () => {
  it.each([false, true])("silently restores the uncontrolled mount seed (StrictMode=%s)", async (strict) => {
    const onChange = vi.fn()
    const body = <form>{control({ onChange })}</form>
    const view = render(strict ? <StrictMode>{body}</StrictMode> : body)
    fireEvent.click(radio("month"))
    await reset(nativeForm(view.container))
    expectSelection("week")
    expect(onChange.mock.calls).toEqual([["month"]])
  })
  it("reconciles a controlled value after native checked resets without changing its owner", async () => {
    const onChange = vi.fn()
    const view = render(<form>{control({ value: "week", onChange })}</form>)
    view.rerender(<form>{control({ value: "month", onChange })}</form>)
    await reset(nativeForm(view.container))
    expectSelection("month")
    expect(onChange).not.toHaveBeenCalled()
  })
  it("uses a parent value changed by onReset", async () => {
    const view = render(<form>{control({ value: "week" })}</form>)
    view.rerender(
      <form onReset={() => view.rerender(<form>{control({ value: "day" })}</form>)}>
        {control({ value: "month" })}
      </form>,
    )
    await reset(nativeForm(view.container))
    expectSelection("day")
  })
  it("respects a cancelled reset and retains the current selection", async () => {
    const onChange = vi.fn()
    const view = render(<form onReset={(e) => e.preventDefault()}>{control({ onChange })}</form>)
    fireEvent.click(radio("month"))
    await reset(nativeForm(view.container))
    expectSelection("month")
    expect(onChange).toHaveBeenCalledTimes(1)
  })
  it.each(["missing", "removed"])("resets to no selection for a %s seed", async (mode) => {
    const onChange = vi.fn()
    const props = { defaultValue: mode === "missing" ? "absent" : "week", onChange }
    const view = render(<form>{control(props)}</form>)
    fireEvent.click(radio("month"))
    if (mode === "removed") view.rerender(<form>{control(props, ["day", "month"])}</form>)
    await reset(nativeForm(view.container))
    expectSelection(null)
    expect(group()).toHaveAttribute("data-empty")
    expect(onChange.mock.calls).toEqual([["month"]])
  })
  it("ignores later defaults and still resets disabled controls", async () => {
    const onChange = vi.fn()
    const view = render(<form>{control({ onChange })}</form>)
    fireEvent.click(radio("month"))
    view.rerender(<form>{control({ onChange, defaultValue: "day", disabled: true })}</form>)
    await reset(nativeForm(view.container))
    expectSelection("week")
    expect(onChange).toHaveBeenCalledTimes(1)
  })
  it("cancels an active press before resetting without a trailing callback", async () => {
    const onChange = vi.fn()
    const view = render(<form>{control({ onChange })}</form>)
    pointer(group(), "pointerDown", 50)
    await reset(nativeForm(view.container))
    pointer(document, "pointerUp", 250)
    expectSelection("week")
    expect(onChange.mock.calls).toEqual([["day"]])
    pointer(group(), "pointerDown", 250)
    pointer(group(), "pointerUp", 250)
    expectSelection("month")
  })
  it("drops a queued reset after unmount", async () => {
    const onChange = vi.fn()
    const view = render(<form>{control({ onChange })}</form>)
    await act(async () => {
      nativeForm(view.container).reset()
      view.unmount()
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
    expect(onChange).not.toHaveBeenCalled()
  })
})
