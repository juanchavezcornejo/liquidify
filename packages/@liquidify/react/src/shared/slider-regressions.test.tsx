import { IncreaseContrast } from "@liquidify/glass"
import { act, cleanup, createEvent, fireEvent, render, screen } from "@testing-library/react"
import { StrictMode } from "react"
import { renderToString } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Slider } from "../components/slider/slider"

const lens = vi.hoisted(() => ({ moveTo: vi.fn(), grab: vi.fn(), release: vi.fn() }))
vi.mock("@liquidify/glass", async (original) => ({
  ...(await original<typeof import("@liquidify/glass")>()),
  useLiquidLens: () => lens,
}))
let width = 100
let resize: ResizeObserverCallback
const disconnect = vi.fn()
const observe = vi.fn()
function pointer(node: HTMLElement, type: "pointerDown" | "pointerUp" | "pointerCancel") {
  const event = createEvent[type](node)
  Object.defineProperties(event, { pointerId: { value: 1 }, button: { value: 0 }, clientX: { value: 80 } })
  fireEvent(node, event)
}
beforeEach(() => {
  width = 100
  vi.clearAllMocks()
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(() => ({ width, left: 0 }) as DOMRect)
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private callback: ResizeObserverCallback) {}
      observe = (target: Element) => {
        observe(target)
        if (target.matches(".lq-slider-track")) resize = this.callback
      }
      unobserve() {}
      disconnect = disconnect
    },
  )
  Object.defineProperty(HTMLElement.prototype, "setPointerCapture", { configurable: true, value: vi.fn() })
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe("Slider value geometry regressions", () => {
  for (const end of ["pointerUp", "pointerCancel"] as const) {
    it(`settles rejected controlled input on ${end}`, () => {
      const onChange = vi.fn()
      render(<Slider aria-label="Level" value={25} min={0} max={100} step={5} onChange={onChange} />)
      const slider = screen.getByRole("slider")
      pointer(slider, "pointerDown")
      expect(onChange).toHaveBeenCalledWith(80)
      pointer(slider, end)
      expect(lens.moveTo).toHaveBeenLastCalledWith(25, { immediate: false })
      expect(slider.getAttribute("aria-valuenow")).toBe("25")
      expect(onChange).toHaveBeenCalledTimes(1)
    })
  }
  it("settles a keyboard burst on the latest parent value without extra notifications", () => {
    vi.useFakeTimers()
    const onChange = vi.fn()
    const { rerender } = render(<Slider aria-label="Level" value={25} min={0} max={100} step={5} onChange={onChange} />)
    fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowRight" })
    rerender(<Slider aria-label="Level" value={60} min={0} max={100} step={5} onChange={onChange} />)
    act(() => vi.advanceTimersByTime(200))
    expect(lens.moveTo).toHaveBeenLastCalledWith(60, { immediate: false })
    expect(onChange).toHaveBeenCalledTimes(1)
  })
  it("allows a fresh keyboard gesture to retry a rejected value", () => {
    vi.useFakeTimers()
    const onChange = vi.fn()
    render(<Slider aria-label="Level" value={25} min={0} max={100} step={5} onChange={onChange} />)
    const slider = screen.getByRole("slider")
    fireEvent.keyDown(slider, { key: "ArrowRight" })
    fireEvent.keyDown(slider, { key: "ArrowRight", repeat: true })
    expect(onChange).toHaveBeenCalledTimes(1)
    act(() => vi.advanceTimersByTime(200))
    fireEvent.keyDown(slider, { key: "ArrowRight" })
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onChange).toHaveBeenLastCalledWith(30)
  })
  it("recalculates resize from current value without emitting requests and disconnects", () => {
    const onChange = vi.fn()
    const { rerender, unmount } = render(<Slider aria-label="Level" value={25} max={100} onChange={onChange} />)
    width = 120
    act(() => resize([], {} as ResizeObserver))
    expect(lens.moveTo).toHaveBeenLastCalledWith(30, { immediate: true })
    rerender(<Slider aria-label="Level" value={75} max={100} onChange={onChange} />)
    width = 200
    act(() => resize([], {} as ResizeObserver))
    expect(lens.moveTo).toHaveBeenLastCalledWith(150, { immediate: true })
    expect(onChange).not.toHaveBeenCalled()
    unmount()
    expect(disconnect).toHaveBeenCalled()
  })
  it("waits for a hidden track to become measurable", () => {
    width = 0
    render(<Slider aria-label="Level" value={0.25} />)
    expect(lens.moveTo).not.toHaveBeenCalled()
    width = 100
    act(() => resize([], {} as ResizeObserver))
    expect(lens.moveTo).toHaveBeenLastCalledWith(25, { immediate: true })
  })
  it("serializes sanitized initial fractions in SSR", () => {
    for (const [value, fraction] of [
      [25, 0.25],
      [100, 1],
      [-10, 0],
      [Number.NaN, 0],
    ]) {
      const html = renderToString(<Slider aria-label="Level" value={value} max={100} />)
      expect(html).toContain(`--lq-slider-fraction:${fraction}`)
      expect(html).not.toContain("NaN")
    }
  })
  it("keeps SSR geometry finite for opposite finite extremes", () => {
    const html = renderToString(<Slider aria-label="Level" value={0} min={-Number.MAX_VALUE} max={Number.MAX_VALUE} />)
    expect(html).toContain("--lq-slider-fraction:0.5")
    expect(html).not.toContain("NaN")
  })
  it("preserves contrast scope ownership through nested off", () => {
    render(
      <IncreaseContrast level="on">
        <Slider aria-label="HC" />
        <IncreaseContrast level="off">
          <Slider aria-label="Normal" />
        </IncreaseContrast>
      </IncreaseContrast>,
    )
    expect(screen.getByRole("slider", { name: "HC" }).getAttribute("data-lq-contrast")).toBe("on")
    expect(screen.getByRole("slider", { name: "Normal" }).getAttribute("data-lq-contrast")).toBe("off")
  })
  for (const [step, initial, key, expected] of [
    [25, 25, "PageUp", 75],
    [25, 75, "PageDown", 25],
    [0.25, 0.25, "PageUp", 0.75],
    [0, 0.25, "PageUp", 0.35],
  ] as const) {
    it(`uses a usable page increment for step ${step} ${key}`, () => {
      const max = step === 25 ? 100 : 1
      render(
        <StrictMode>
          <Slider aria-label="Level" defaultValue={initial} max={max} step={step} />
        </StrictMode>,
      )
      fireEvent.keyDown(screen.getByRole("slider"), { key })
      expect(screen.getByRole("slider").getAttribute("aria-valuenow")).toBe(String(expected))
    })
  }
})
