/**
 * Unit suite for the Slider component (LQ-711, major revision).
 *
 * Tests are derived from spec.md and the WAI-ARIA slider pattern. The root is a
 * plain `<div role="slider">` (NOT a glass surface) drawing a groove rail, a
 * tinted minimum-track fill, and a single glass thumb; the value model, the
 * three variants (plain / stepped / bounds), the controlled triad, the keyboard
 * map, and the rest-vs-glassy clamp are all exercised here.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): replace the keyboard `ArrowRight` increment with a
 * no-op (drop the `commit(next)` call) — the "ArrowRight increments by step"
 * test goes red. Verified red, then reverted; probe trailer recorded on the
 * commit.
 *
 * jsdom note: jsdom implements neither `setPointerCapture` /
 * `releasePointerCapture` nor a non-zero `getBoundingClientRect`; both are
 * stubbed in beforeEach (removed in afterEach) so the pointer/drag paths run
 * deterministically (the 0..100 track box maps clientX → fraction directly).
 * The liquid-lens controller itself runs under jsdom (it is CSS-custom-property
 * only), so its grab/moveTo/release calls are real.
 */

/// <reference types="@testing-library/jest-dom" />
import { Backdrop, Material } from "@liquidify/glass"
import { cleanup, createEvent, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef, type Ref, StrictMode } from "react"
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from "vitest"
import { Icon } from "../../icon"
import { describeControlledStateContract } from "../../shared/use-controllable-state.matrix"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Slider, type SliderProps } from "./slider"

// jsdom's PointerEvent constructor drops `clientX` from the init dict, so
// fireEvent.pointer*(el, { clientX }) leaves the synthetic event's coordinate
// undefined. Construct the event and pin clientX (and the drag `buttons` flag)
// as own properties before dispatch so the drag handlers read real values.
type Pointer = "pointerDown" | "pointerMove" | "pointerUp" | "pointerCancel"
const firePointer = (
  el: Element,
  kind: Pointer,
  init: { clientX?: number; pointerId?: number; buttons?: number } = {},
): void => {
  const ev = createEvent[kind](el, { pointerId: init.pointerId ?? 1 })
  Object.defineProperty(ev, "pointerId", { value: init.pointerId ?? 1 })
  if (init.clientX !== undefined) Object.defineProperty(ev, "clientX", { value: init.clientX })
  if (init.buttons !== undefined) Object.defineProperty(ev, "buttons", { value: init.buttons })
  fireEvent(el, ev)
}

// ---------------------------------------------------------------------------
// jsdom shims — pointer capture + a measurable track rect (left 0, width 100,
// so clientX maps 1:1 to a 0..1 fraction).
// ---------------------------------------------------------------------------
let rectSpy: ReturnType<typeof vi.spyOn> | undefined

beforeEach(() => {
  document.documentElement.setAttribute("data-platform", "macos")
  Object.defineProperty(HTMLElement.prototype, "setPointerCapture", {
    configurable: true,
    writable: true,
    value: () => {},
  })
  Object.defineProperty(HTMLElement.prototype, "releasePointerCapture", {
    configurable: true,
    writable: true,
    value: () => {},
  })
  rectSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: 100,
    bottom: 44,
    width: 100,
    height: 44,
    toJSON: () => ({}),
  } as DOMRect)
})

afterEach(() => {
  document.documentElement.removeAttribute("data-platform")
  Reflect.deleteProperty(HTMLElement.prototype, "setPointerCapture")
  Reflect.deleteProperty(HTMLElement.prototype, "releasePointerCapture")
  rectSpy?.mockRestore()
  cleanup()
  vi.restoreAllMocks()
})

const NAME = { name: "Volume" }
const labelled = (extra?: Record<string, unknown>) => <Slider aria-label="Volume" {...extra} />

// ---------------------------------------------------------------------------
// 1. ARIA slider contract — <div role="slider"> + value attributes
// ---------------------------------------------------------------------------
describe("Slider — ARIA slider contract", () => {
  it("renders a <div> with role='slider'", () => {
    render(labelled())
    const slider = screen.getByRole("slider", NAME)
    expect(slider.tagName).toBe("DIV")
  })

  it("uses aria-label as the accessible name", () => {
    render(labelled())
    expect(screen.getByRole("slider", NAME)).toBeInTheDocument()
  })

  it("supports aria-labelledby for the accessible name", () => {
    render(
      <>
        <span id="lbl">Brightness</span>
        <Slider aria-labelledby="lbl" />
      </>,
    )
    expect(screen.getByRole("slider", { name: "Brightness" })).toBeInTheDocument()
  })

  it("carries aria-orientation='horizontal'", () => {
    render(labelled())
    expect(screen.getByRole("slider", NAME)).toHaveAttribute("aria-orientation", "horizontal")
  })

  it("reports aria-valuenow / aria-valuemin / aria-valuemax in the real domain", () => {
    render(labelled({ min: 0, max: 10, defaultValue: 4 }))
    const slider = screen.getByRole("slider", NAME)
    expect(slider).toHaveAttribute("aria-valuenow", "4")
    expect(slider).toHaveAttribute("aria-valuemin", "0")
    expect(slider).toHaveAttribute("aria-valuemax", "10")
  })

  it("is focusable (tabindex=0) when enabled", () => {
    render(labelled())
    const slider = screen.getByRole("slider", NAME)
    expect(slider).toHaveAttribute("tabindex", "0")
    slider.focus()
    expect(slider).toHaveFocus()
  })

  it("forwards an explicit aria-valuetext", () => {
    render(labelled({ "aria-valuetext": "40 percent" }))
    expect(screen.getByRole("slider", NAME)).toHaveAttribute("aria-valuetext", "40 percent")
  })

  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(labelled())
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 2. States table (spec ## States): idle, dragging, disabled, focused
// ---------------------------------------------------------------------------
describe("Slider — states", () => {
  it("idle: data-state='idle' at rest", () => {
    render(labelled())
    expect(screen.getByRole("slider", NAME)).toHaveAttribute("data-state", "idle")
  })

  it("dragging: pointer-down sets data-state='dragging', pointer-up returns to idle", () => {
    render(labelled())
    const slider = screen.getByRole("slider", NAME)
    firePointer(slider, "pointerDown", { clientX: 50 })
    expect(slider).toHaveAttribute("data-state", "dragging")
    firePointer(slider, "pointerUp")
    expect(slider).toHaveAttribute("data-state", "idle")
  })

  it("disabled: aria-disabled + data-disabled + removed from tab order (tabindex=-1)", () => {
    render(labelled({ disabled: true }))
    const slider = screen.getByRole("slider", NAME)
    expect(slider).toHaveAttribute("aria-disabled", "true")
    expect(slider).toHaveAttribute("data-disabled")
    expect(slider).toHaveAttribute("tabindex", "-1")
  })

  it("focused: the slider is focusable and receives keyboard focus", () => {
    render(labelled())
    const slider = screen.getByRole("slider", NAME)
    slider.focus()
    expect(slider).toHaveFocus()
  })
})

// ---------------------------------------------------------------------------
// 3. Tint — default follows the app accent; tint prop drives data-tint
// ---------------------------------------------------------------------------
describe("Slider — tint", () => {
  it("defaults to the app accent via data-tint, matching prominent buttons", () => {
    render(labelled())
    expect(screen.getByRole("slider", NAME)).toHaveAttribute("data-tint", "accent")
  })

  const tints = ["blue", "green", "red", "orange", "purple", "gray"] as const
  for (const tint of tints) {
    it(`tint="${tint}" sets data-tint="${tint}"`, () => {
      render(labelled({ tint }))
      expect(screen.getByRole("slider", NAME)).toHaveAttribute("data-tint", tint)
    })
  }

  it('accepts tint="accent" — the app-configurable system accent (T2)', () => {
    // Compiles only because LiquidTintValue re-admits "accent"; the [data-tint=
    // "accent"] rule resolves --lq-tint-current to the changeable --lq-color-accent.
    render(labelled({ tint: "accent" }))
    expect(screen.getByRole("slider", NAME)).toHaveAttribute("data-tint", "accent")
  })
})

// ---------------------------------------------------------------------------
// 4. Variants (spec ## Variants): plain (default) / stepped / bounds
// ---------------------------------------------------------------------------
describe("Slider — variants", () => {
  it("default variant is plain via data-variant", () => {
    render(labelled())
    expect(screen.getByRole("slider", NAME)).toHaveAttribute("data-variant", "plain")
  })

  it("variant='stepped' sets data-variant='stepped'", () => {
    render(labelled({ variant: "stepped", step: 0.1 }))
    expect(screen.getByRole("slider", NAME)).toHaveAttribute("data-variant", "stepped")
  })

  it("variant='bounds' sets data-variant='bounds' and renders minLabel + maxLabel", () => {
    const { container } = render(
      labelled({
        variant: "bounds",
        minLabel: <Icon name="volume" />,
        maxLabel: <Icon name="volume-high" />,
      }),
    )
    const slider = screen.getByRole("slider", NAME)
    expect(slider).toHaveAttribute("data-variant", "bounds")
    expect(container.querySelector(".lq-slider-bound-min")).toBeInTheDocument()
    expect(container.querySelector(".lq-slider-bound-max")).toBeInTheDocument()
    expect(container.querySelector('[data-icon="volume"]')).toBeInTheDocument()
    expect(container.querySelector('[data-icon="volume-high"]')).toBeInTheDocument()
  })

  it("variant='bounds' without icons renders no bound flanks (slots are optional)", () => {
    const { container } = render(labelled({ variant: "bounds" }))
    expect(container.querySelector(".lq-slider-bound")).not.toBeInTheDocument()
  })

  it("plain/stepped render no bound flanks even if icons are passed", () => {
    const { container } = render(labelled({ variant: "plain", minLabel: <Icon name="volume" /> }))
    expect(container.querySelector(".lq-slider-bound")).not.toBeInTheDocument()
  })

  it("passes an <Icon> bound through TextLabel unwrapped (no .lq-text added)", () => {
    const { container } = render(
      labelled({ variant: "bounds", minLabel: <Icon name="volume" />, maxLabel: <Icon name="volume-high" /> }),
    )
    // The icon stays the direct child of the bound box; no typography wrapper.
    expect(container.querySelector(".lq-slider-bound-min .lq-text")).toBeNull()
    expect(container.querySelector('.lq-slider-bound-min [data-icon="volume"]')).toBeInTheDocument()
  })

  it("wraps a string bound through Text (footnote / secondary)", () => {
    render(labelled({ variant: "bounds", minLabel: "0", maxLabel: "100" }))
    const min = screen.getByText("0")
    expect(min).toHaveClass("lq-text")
    expect(min).toHaveAttribute("data-variant", "footnote")
    expect(min).toHaveAttribute("data-color", "secondary")
  })

  it("forwards labelProps to a string bound's Text", () => {
    render(labelled({ variant: "bounds", minLabel: "0", maxLabel: "100", labelProps: { color: "tertiary" } }))
    expect(screen.getByText("100")).toHaveAttribute("data-color", "tertiary")
  })
})

// ---------------------------------------------------------------------------
// 5. onEditingChanged — true on press / drag start, false on release
// ---------------------------------------------------------------------------
describe("Slider — onEditingChanged", () => {
  it("fires true on pointer-down and false on pointer-up", () => {
    const onEditingChanged = vi.fn()
    render(labelled({ onEditingChanged }))
    const slider = screen.getByRole("slider", NAME)
    firePointer(slider, "pointerDown", { clientX: 50 })
    expect(onEditingChanged).toHaveBeenLastCalledWith(true)
    firePointer(slider, "pointerUp")
    expect(onEditingChanged).toHaveBeenLastCalledWith(false)
  })

  it("fires false on a cancelled gesture", () => {
    const onEditingChanged = vi.fn()
    render(labelled({ onEditingChanged }))
    const slider = screen.getByRole("slider", NAME)
    firePointer(slider, "pointerDown", { clientX: 50 })
    firePointer(slider, "pointerCancel")
    expect(onEditingChanged).toHaveBeenLastCalledWith(false)
  })

  it("emits onEditingChanged(false) on unmount mid-drag (F5, balanced editing signal)", () => {
    // SwiftUI balances every onEditingChanged(true) with a (false): unmounting
    // during a press must still emit the end signal (audit §7 P2 finding 5).
    const onEditingChanged = vi.fn()
    const { unmount } = render(labelled({ onEditingChanged }))
    const slider = screen.getByRole("slider", NAME)
    firePointer(slider, "pointerDown", { clientX: 50 })
    expect(onEditingChanged).toHaveBeenLastCalledWith(true)
    unmount()
    expect(onEditingChanged).toHaveBeenLastCalledWith(false)
  })

  it("emits onEditingChanged(false) on unmount mid-drag under StrictMode (§8 teardown)", () => {
    const onEditingChanged = vi.fn()
    const { unmount } = render(
      <StrictMode>
        <Slider aria-label="Volume" onEditingChanged={onEditingChanged} />
      </StrictMode>,
    )
    const slider = screen.getByRole("slider", NAME)
    firePointer(slider, "pointerDown", { clientX: 50 })
    unmount()
    expect(onEditingChanged).toHaveBeenLastCalledWith(false)
  })

  it("does not emit an unmount editing-end when no gesture was in flight (balanced-only)", () => {
    // A clean unmount with no active press emits nothing — the teardown only
    // balances an OPEN gesture, it does not fabricate a spurious end.
    const onEditingChanged = vi.fn()
    const { unmount } = render(labelled({ onEditingChanged }))
    unmount()
    expect(onEditingChanged).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 6. Uncontrolled — defaultValue seeds, pointer/keyboard move internal state
// ---------------------------------------------------------------------------
describe("Slider — uncontrolled", () => {
  it("seeds from defaultValue", () => {
    render(labelled({ defaultValue: 0.25 }))
    expect(screen.getByRole("slider", NAME)).toHaveAttribute("aria-valuenow", "0.25")
  })

  it("seeds from min when no defaultValue is given", () => {
    render(labelled({ min: 2, max: 8 }))
    expect(screen.getByRole("slider", NAME)).toHaveAttribute("aria-valuenow", "2")
  })

  it("a pointer-down jumps the value to the pointer and fires onChange(next)", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    const slider = screen.getByRole("slider", NAME)
    firePointer(slider, "pointerDown", { clientX: 30 }) // 0.30 of the 0..100 box
    expect(onChange).toHaveBeenCalledWith(0.3)
    expect(slider).toHaveAttribute("aria-valuenow", "0.3")
  })

  it("a drag follows the pointer (guarded by buttons > 0)", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    const slider = screen.getByRole("slider", NAME)
    firePointer(slider, "pointerDown", { clientX: 10 })
    firePointer(slider, "pointerMove", { clientX: 80, buttons: 1 })
    expect(onChange).toHaveBeenLastCalledWith(0.8)
    expect(slider).toHaveAttribute("aria-valuenow", "0.8")
    firePointer(slider, "pointerUp")
  })

  it("a pointer move with no button pressed is a no-op (buttons === 0)", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    const slider = screen.getByRole("slider", NAME)
    firePointer(slider, "pointerMove", { clientX: 50, buttons: 0 })
    expect(onChange).not.toHaveBeenCalled()
  })

  it("a cancelled gesture returns to idle without throwing", () => {
    render(labelled())
    const slider = screen.getByRole("slider", NAME)
    firePointer(slider, "pointerDown", { clientX: 50 })
    firePointer(slider, "pointerCancel")
    expect(slider).toHaveAttribute("data-state", "idle")
  })
})

// ---------------------------------------------------------------------------
// 7. Controlled — value owns state; onChange fires but value does not move
//    unless the parent re-renders with a new `value`
// ---------------------------------------------------------------------------
describe("Slider — controlled", () => {
  it("ignores internal state: a pointer jump fires onChange but aria-valuenow stays put", () => {
    const onChange = vi.fn()
    render(<Slider aria-label="Volume" value={0.5} onChange={onChange} />)
    const slider = screen.getByRole("slider", NAME)
    firePointer(slider, "pointerDown", { clientX: 90 })
    expect(onChange).toHaveBeenCalledWith(0.9)
    // Controlled: the value does not move until the parent passes a new prop.
    expect(slider).toHaveAttribute("aria-valuenow", "0.5")
    firePointer(slider, "pointerUp")
  })

  it("dedupes repeat drag commits while the parent rejects the request — once per distinct value (A8)", () => {
    const onChange = vi.fn()
    // step 0.5 → detents at 0 / 0.5 / 1; the parent pins value at 0.5 and never
    // accepts, so the machine's previous value stays 0.5 for the whole drag.
    render(<Slider aria-label="Volume" value={0.5} step={0.5} onChange={onChange} />)
    const slider = screen.getByRole("slider", NAME)
    firePointer(slider, "pointerDown", { clientX: 90 }) // detent 1 — emits
    firePointer(slider, "pointerMove", { clientX: 92, buttons: 1 }) // still detent 1 — silent
    firePointer(slider, "pointerMove", { clientX: 96, buttons: 1 }) // still detent 1 — silent
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(1)
    firePointer(slider, "pointerMove", { clientX: 10, buttons: 1 }) // detent 0 — a NEW distinct value emits
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onChange).toHaveBeenLastCalledWith(0)
    firePointer(slider, "pointerUp")
  })

  it("controlled + rejecting parent: a held key fires onChange once per distinct value (F1, §6.10)", () => {
    // The parent pins value at 5 and never accepts, so every ArrowRight resolves
    // the same next value (6). Keyboard commit shares the pointer commit's
    // cross-mode `lastEmitted` dedup, so onChange fires ONCE — not per key-repeat
    // tick (audit §6.10 high / §7 P2 finding 1).
    const onChange = vi.fn()
    render(<Slider aria-label="Volume" value={5} min={0} max={10} step={1} onChange={onChange} />)
    const slider = screen.getByRole("slider", NAME)
    slider.focus()
    fireEvent.keyDown(slider, { key: "ArrowRight" })
    fireEvent.keyDown(slider, { key: "ArrowRight" })
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(6)
  })

  it("reflects a parent-driven value change", () => {
    const { rerender } = render(<Slider aria-label="Volume" value={0.2} />)
    expect(screen.getByRole("slider", NAME)).toHaveAttribute("aria-valuenow", "0.2")
    rerender(<Slider aria-label="Volume" value={0.7} />)
    expect(screen.getByRole("slider", NAME)).toHaveAttribute("aria-valuenow", "0.7")
  })

  it("repositions the glass lens on a parent-driven change — not frozen (A2)", () => {
    // Reduced motion → idle render mode: the lens snaps synchronously (no spring),
    // so the controlled reposition is observable without flushing rAF.
    vi.stubGlobal("matchMedia", (q: string) => ({
      matches: q.includes("reduced-motion"),
      media: q,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
      onchange: null,
    }))
    try {
      const { container, rerender } = render(<Slider aria-label="Volume" value={0.2} />)
      const lensEl = container.querySelector('[style*="--lq-lens-x"]') as HTMLElement | null
      if (lensEl === null) throw new Error("expected a glass lens element carrying --lq-lens-x")
      const before = lensEl.style.getPropertyValue("--lq-lens-x")
      rerender(<Slider aria-label="Volume" value={0.7} />)
      expect(lensEl.style.getPropertyValue("--lq-lens-x")).not.toBe(before)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it("clamps a controlled value into [min, max]", () => {
    render(<Slider aria-label="Volume" min={0} max={1} value={5} />)
    expect(screen.getByRole("slider", NAME)).toHaveAttribute("aria-valuenow", "1")
  })

  it("treats a NaN step as continuous — never aria-valuenow='NaN' (A9)", () => {
    render(<Slider aria-label="Volume" min={0} max={10} step={Number.NaN} defaultValue={5} />)
    expect(screen.getByRole("slider", NAME)).toHaveAttribute("aria-valuenow", "5")
  })

  it("coerces a non-finite controlled value to a finite aria-valuenow (A9)", () => {
    render(<Slider aria-label="Volume" min={0} max={10} value={Number.NaN} />)
    const now = screen.getByRole("slider", NAME).getAttribute("aria-valuenow")
    expect(now).not.toBe("NaN")
    expect(Number.isFinite(Number(now))).toBe(true)
  })

  it("repairs inverted bounds (min > max) by swapping (A9)", () => {
    render(<Slider aria-label="Volume" min={10} max={0} defaultValue={5} />)
    const slider = screen.getByRole("slider", NAME)
    expect(slider).toHaveAttribute("aria-valuemin", "0")
    expect(slider).toHaveAttribute("aria-valuemax", "10")
  })
})

// ---------------------------------------------------------------------------
// 8. Keyboard — APG slider pattern (arrows / Home / End / PageUp / PageDown)
// ---------------------------------------------------------------------------
describe("Slider — keyboard", () => {
  const press = async (key: string, extra?: Record<string, unknown>): Promise<ReturnType<typeof vi.fn>> => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(labelled({ onChange, ...extra }))
    screen.getByRole("slider", NAME).focus()
    await user.keyboard(key)
    return onChange
  }

  it("ArrowRight increments by step (stepped)", async () => {
    const onChange = await press("{ArrowRight}", { min: 0, max: 10, step: 1, defaultValue: 4 })
    expect(onChange).toHaveBeenCalledWith(5)
  })

  it("ArrowUp increments by step", async () => {
    const onChange = await press("{ArrowUp}", { min: 0, max: 10, step: 1, defaultValue: 4 })
    expect(onChange).toHaveBeenCalledWith(5)
  })

  it("ArrowLeft decrements by step", async () => {
    const onChange = await press("{ArrowLeft}", { min: 0, max: 10, step: 1, defaultValue: 4 })
    expect(onChange).toHaveBeenCalledWith(3)
  })

  it("ArrowDown decrements by step", async () => {
    const onChange = await press("{ArrowDown}", { min: 0, max: 10, step: 1, defaultValue: 4 })
    expect(onChange).toHaveBeenCalledWith(3)
  })

  it("continuous (step=0) arrow increment is 1% of the range", async () => {
    const onChange = await press("{ArrowRight}", { min: 0, max: 10, defaultValue: 4 })
    expect(onChange).toHaveBeenCalledWith(4.1) // 1% of (10-0) = 0.1
  })

  it("Home jumps to min", async () => {
    const onChange = await press("{Home}", { min: 2, max: 8, defaultValue: 5 })
    expect(onChange).toHaveBeenCalledWith(2)
  })

  it("End jumps to max", async () => {
    const onChange = await press("{End}", { min: 2, max: 8, defaultValue: 5 })
    expect(onChange).toHaveBeenCalledWith(8)
  })

  it("PageUp adds 10% of the range", async () => {
    const onChange = await press("{PageUp}", { min: 0, max: 10, defaultValue: 4 })
    expect(onChange).toHaveBeenCalledWith(5) // 10% of 10 = 1
  })

  it("PageDown subtracts 10% of the range", async () => {
    const onChange = await press("{PageDown}", { min: 0, max: 10, defaultValue: 4 })
    expect(onChange).toHaveBeenCalledWith(3)
  })

  it("clamps at max — ArrowRight at the ceiling stays at max and emits nothing (§6.10 no-op)", async () => {
    const onChange = await press("{ArrowRight}", { min: 0, max: 10, step: 1, defaultValue: 10 })
    // The value cannot move, so the request is a no-op: aria-valuenow holds max
    // and onChange stays silent (a held key at the ceiling no longer fires per
    // repeat tick — audit 2026-07 §6.10/§8).
    expect(screen.getByRole("slider", NAME)).toHaveAttribute("aria-valuenow", "10")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("clamps at min — ArrowLeft at the floor stays at min and emits nothing (§6.10 no-op)", async () => {
    const onChange = await press("{ArrowLeft}", { min: 0, max: 10, step: 1, defaultValue: 0 })
    expect(screen.getByRole("slider", NAME)).toHaveAttribute("aria-valuenow", "0")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("ignores an unhandled key (no onChange)", async () => {
    const onChange = await press("a", { min: 0, max: 10, step: 1, defaultValue: 4 })
    expect(onChange).not.toHaveBeenCalled()
  })

  it("disabled: keyboard does nothing", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(labelled({ disabled: true, onChange, defaultValue: 0.4 }))
    const slider = screen.getByRole("slider", NAME)
    slider.focus()
    await user.keyboard("{ArrowRight}")
    expect(onChange).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 9. Step snapping + clamping
// ---------------------------------------------------------------------------
describe("Slider — step snapping + clamping", () => {
  it("snaps a pointer value to the nearest step (stepped)", () => {
    const onChange = vi.fn()
    render(labelled({ min: 0, max: 10, step: 2, variant: "stepped", onChange }))
    const slider = screen.getByRole("slider", NAME)
    firePointer(slider, "pointerDown", { clientX: 35 }) // 0.35 → 3.5 → snap to 4
    expect(onChange).toHaveBeenCalledWith(4)
    firePointer(slider, "pointerUp")
  })

  it("does not fire onChange when the snapped value does not change (A8)", () => {
    const onChange = vi.fn()
    render(labelled({ min: 0, max: 10, step: 1, defaultValue: 5, onChange }))
    const slider = screen.getByRole("slider", NAME)
    firePointer(slider, "pointerDown", { clientX: 50 }) // 5 == current
    firePointer(slider, "pointerMove", { clientX: 52, buttons: 1 }) // snaps to 5
    firePointer(slider, "pointerMove", { clientX: 48, buttons: 1 }) // snaps to 5
    firePointer(slider, "pointerUp")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("fires onChange once per distinct value during a drag — no repeats (A8)", () => {
    const onChange = vi.fn()
    render(labelled({ min: 0, max: 10, step: 1, defaultValue: 5, onChange }))
    const slider = screen.getByRole("slider", NAME)
    firePointer(slider, "pointerDown", { clientX: 50 }) // 5 (no change)
    firePointer(slider, "pointerMove", { clientX: 60, buttons: 1 }) // 6
    firePointer(slider, "pointerMove", { clientX: 61, buttons: 1 }) // still 6
    firePointer(slider, "pointerUp")
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(6)
  })

  it("clamps a defaultValue below min up to min", () => {
    render(labelled({ min: 2, max: 8, defaultValue: -5 }))
    expect(screen.getByRole("slider", NAME)).toHaveAttribute("aria-valuenow", "2")
  })

  it("clamps a defaultValue above max down to max", () => {
    render(labelled({ min: 2, max: 8, defaultValue: 99 }))
    expect(screen.getByRole("slider", NAME)).toHaveAttribute("aria-valuenow", "8")
  })

  it("a degenerate range (min === max) collapses the fraction to 0 without dividing by zero", () => {
    render(labelled({ min: 5, max: 5, defaultValue: 5 }))
    const slider = screen.getByRole("slider", NAME)
    expect(slider).toHaveAttribute("aria-valuenow", "5")
    // The seed effect maps fractionOf(5) → 0 via the max>min guard, no NaN throw.
    firePointer(slider, "pointerDown", { clientX: 50 })
    firePointer(slider, "pointerUp")
    expect(slider).toHaveAttribute("aria-valuenow", "5")
  })
})

// ---------------------------------------------------------------------------
// 10. Rest-vs-glassy clamp (#6) — the lens-x channel is the TRUE value px (drives
//     the fill); the rest-vs-glassy inset is a pure-CSS interpolation off
//     --lq-lens-progress, so the JS commit always reports the true value at both
//     the bar extremes (the magnifier overhang is CSS-only, not a clamped value).
// ---------------------------------------------------------------------------
describe("Slider — rest-vs-glassy clamp", () => {
  it("reaches the true max value when dragging to the bar end (no value clamp)", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    const slider = screen.getByRole("slider", NAME)
    firePointer(slider, "pointerDown", { clientX: 100 }) // the true value extreme (max)
    expect(onChange).toHaveBeenCalledWith(1)
    expect(slider).toHaveAttribute("aria-valuenow", "1")
    firePointer(slider, "pointerUp")
    // After release the reported value is still the true max — the inside-the-bar
    // clamp is a visual (CSS) inset, never a value clamp.
    expect(slider).toHaveAttribute("aria-valuenow", "1")
  })

  it("reaches the true min value at the bar start", () => {
    const onChange = vi.fn()
    render(labelled({ onChange, defaultValue: 0.5 }))
    const slider = screen.getByRole("slider", NAME)
    firePointer(slider, "pointerDown", { clientX: 0 })
    expect(onChange).toHaveBeenCalledWith(0)
    firePointer(slider, "pointerUp")
    expect(slider).toHaveAttribute("aria-valuenow", "0")
  })
})

// ---------------------------------------------------------------------------
// RTL pointer mapping (F3) — the pointer→value axis resolves against the
// effective document direction, so under dir="rtl" the leading (right) edge
// maps to max and drags run FORWARD (audit §7 P2 finding 3).
// ---------------------------------------------------------------------------
describe("Slider — RTL pointer mapping", () => {
  it("maps a pointer forward under dir='rtl' (leading edge → max)", () => {
    const onChange = vi.fn()
    render(
      <div dir="rtl">
        <Slider aria-label="Volume" onChange={onChange} />
      </div>,
    )
    const slider = screen.getByRole("slider", NAME)
    // clientX 10 of a 0..100 track: LTR fraction 0.1; RTL mirrors → 0.9.
    firePointer(slider, "pointerDown", { clientX: 10 })
    expect(onChange).toHaveBeenCalledWith(0.9)
    firePointer(slider, "pointerUp")
  })

  it("maps LTR normally (clientX 10 → 0.1) as the symmetric baseline", () => {
    const onChange = vi.fn()
    render(<Slider aria-label="Volume" onChange={onChange} />)
    const slider = screen.getByRole("slider", NAME)
    firePointer(slider, "pointerDown", { clientX: 10 })
    expect(onChange).toHaveBeenCalledWith(0.1)
    firePointer(slider, "pointerUp")
  })
})

// ---------------------------------------------------------------------------
// Continuous precision (F6) — continuous (step=0) commits are quantised to a
// finite range-derived precision, so onChange / aria-valuenow never carry
// floating-point noise (audit §7 P2 finding 6).
// ---------------------------------------------------------------------------
describe("Slider — continuous precision", () => {
  it("quantises a continuous commit to finite precision — no float noise (F6)", () => {
    const onChange = vi.fn()
    // clientX 10 of a 0..100 track maps to fraction 0.1; value = 0.1 * 0.7 =
    // 0.06999999999999999 in raw float — must reach the consumer as 0.07.
    render(<Slider aria-label="Volume" min={0} max={0.7} step={0} onChange={onChange} />)
    const slider = screen.getByRole("slider", NAME)
    firePointer(slider, "pointerDown", { clientX: 10 })
    expect(onChange).toHaveBeenCalledWith(0.07)
    const now = slider.getAttribute("aria-valuenow") ?? ""
    expect(now).toBe("0.07")
    expect(now).not.toMatch(/\d{12,}/) // no 15-digit float tail
    firePointer(slider, "pointerUp")
  })
})

// ---------------------------------------------------------------------------
// Bound-update re-clamp (F7) — shrinking bounds commits the clamp, so a later
// expansion does not resurrect the stale pre-clamp value (audit §7 P2 finding 7).
// ---------------------------------------------------------------------------
describe("Slider — bound-update re-clamp", () => {
  it("does not resurrect a stale value after the bounds expand again (F7)", () => {
    const { rerender } = render(<Slider aria-label="Volume" defaultValue={8} min={0} max={10} />)
    const slider = screen.getByRole("slider", NAME)
    expect(slider).toHaveAttribute("aria-valuenow", "8")
    rerender(<Slider aria-label="Volume" defaultValue={8} min={0} max={5} />)
    expect(slider).toHaveAttribute("aria-valuenow", "5")
    // Expanding back must NOT resurrect 8 — the shrink committed the clamp.
    rerender(<Slider aria-label="Volume" defaultValue={8} min={0} max={10} />)
    expect(slider).toHaveAttribute("aria-valuenow", "5")
  })

  it("commits the clamp on a bounds shrink — uncontrolled fires onChange with the clamped value", () => {
    const onChange = vi.fn()
    const { rerender } = render(<Slider aria-label="Volume" defaultValue={8} min={0} max={10} onChange={onChange} />)
    expect(onChange).not.toHaveBeenCalled() // no spurious commit on mount
    rerender(<Slider aria-label="Volume" defaultValue={8} min={0} max={5} onChange={onChange} />)
    expect(onChange).toHaveBeenCalledWith(5)
  })
})

// ---------------------------------------------------------------------------
// 11. className composition + the glass THUMB (the only glass element)
// ---------------------------------------------------------------------------
describe("Slider — className + glass thumb", () => {
  it("applies the lq-slider class and no literal 'undefined'", () => {
    render(labelled())
    const slider = screen.getByRole("slider", NAME)
    expect(slider.className).toContain("lq-slider")
    expect(slider.className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards a consumer className", () => {
    render(labelled({ className: "custom-x" }))
    const classes = screen.getByRole("slider", NAME).className.split(/\s+/)
    expect(classes).toContain("lq-slider")
    expect(classes).toContain("custom-x")
  })

  it("the root is NOT a glass surface (no data-glass-* on the root)", () => {
    render(labelled())
    const slider = screen.getByRole("slider", NAME)
    expect(slider).not.toHaveAttribute("data-glass-material")
    expect(slider).not.toHaveAttribute("data-glass-perf")
  })

  it("renders a single glass thumb (GlassPrimitive) carrying the lq-slider-thumb class", () => {
    const { container } = render(labelled())
    const thumb = container.querySelector(".lq-slider-thumb")
    expect(thumb).toBeInTheDocument()
    expect(thumb).toHaveClass("lq-glass")
    // The thumb is the glass element — it carries the clear material, not the root.
    expect(thumb).toHaveAttribute("data-glass-material", "clear")
  })

  it("the thumb material is fixed to clear regardless of an enclosing <Material> default", () => {
    const { container } = render(
      <Material default="frosted">
        <Slider aria-label="Volume" />
      </Material>,
    )
    expect(container.querySelector(".lq-slider-thumb")).toHaveAttribute("data-glass-material", "clear")
  })

  it("renders inside a <Backdrop> without throwing", () => {
    render(
      <Backdrop type="high">
        <Slider aria-label="Volume" />
      </Backdrop>,
    )
    expect(screen.getByRole("slider", NAME)).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 12. ref forwarding
// ---------------------------------------------------------------------------
describe("Slider — ref", () => {
  it("forwards a ref to the rendered <div>", () => {
    const ref = createRef<HTMLDivElement>()
    render(<Slider aria-label="Volume" ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(ref.current).toHaveAttribute("role", "slider")
  })

  it("supports a callback ref", () => {
    let node: HTMLElement | null = null
    render(
      <Slider
        aria-label="Volume"
        ref={(n) => {
          node = n
        }}
      />,
    )
    expect(node).toBeInstanceOf(HTMLDivElement)
  })

  it("types the public ref as Ref<HTMLDivElement> (charter §4, B1)", () => {
    // Compile-time (tsc --noEmit) assertion: the forwarded ref is narrowed to
    // the concrete role="slider" root, not the widened Ref<HTMLElement> default.
    // A bare Ref<HTMLSpanElement> must NOT satisfy it.
    expectTypeOf<SliderProps["ref"]>().toEqualTypeOf<Ref<HTMLDivElement> | undefined>()
    expectTypeOf<SliderProps["ref"]>().not.toEqualTypeOf<Ref<HTMLSpanElement> | undefined>()
  })
})

// ---------------------------------------------------------------------------
// 13. disabled suppresses pointer interaction
// ---------------------------------------------------------------------------
describe("Slider — disabled suppresses interaction", () => {
  it("does not fire onChange on a pointer-down when disabled", () => {
    const onChange = vi.fn()
    render(labelled({ disabled: true, onChange }))
    const slider = screen.getByRole("slider", NAME)
    firePointer(slider, "pointerDown", { clientX: 50 })
    expect(onChange).not.toHaveBeenCalled()
    expect(slider).toHaveAttribute("data-state", "idle")
  })

  it("does not process a pointer-move when disabled (F2, Shape-W every-handler)", () => {
    // A slider disabled mid-gesture must commit no stray moves: onPointerMove
    // hard-returns on `disabled` just like every other handler (charter §3).
    const onChange = vi.fn()
    render(labelled({ disabled: true, onChange }))
    const slider = screen.getByRole("slider", NAME)
    firePointer(slider, "pointerDown", { clientX: 20 })
    firePointer(slider, "pointerMove", { clientX: 80, buttons: 1 })
    expect(onChange).not.toHaveBeenCalled()
    expect(slider).toHaveAttribute("data-state", "idle")
  })

  it("blurs the root when disabled becomes true while focused (B4, Shape-W)", () => {
    // Toggling disabled=true on a focused slider drops focus alongside the
    // tabIndex={-1} removal from the tab order (charter §3 blur-on-disable).
    const { rerender } = render(labelled({ defaultValue: 0.4 }))
    const slider = screen.getByRole("slider", NAME)
    slider.focus()
    expect(slider).toHaveFocus()
    rerender(<Slider aria-label="Volume" defaultValue={0.4} disabled />)
    expect(slider).not.toHaveFocus()
  })
})

// ---------------------------------------------------------------------------
// keyboard-glide idle deflate (F4) — the debounced timer that releases the lens
// a beat after the last arrow key (commitFromKey's setTimeout). The former test
// here executed the path with ZERO assertions (audit §9 A-addition); it is
// replaced by one that asserts the commit AND that a fresh step after the
// deflate still commits (proving the burst reset, not just executed).
// ---------------------------------------------------------------------------
describe("Slider — keyboard-glide idle deflate", () => {
  it("commits each keypress and a step after the idle deflate still commits (F4)", () => {
    vi.useFakeTimers()
    const onChange = vi.fn()
    try {
      render(labelled({ min: 0, max: 10, step: 1, defaultValue: 4, onChange }))
      const slider = screen.getByRole("slider", NAME)
      slider.focus()
      fireEvent.keyDown(slider, { key: "ArrowRight" })
      expect(onChange).toHaveBeenLastCalledWith(5)
      expect(slider).toHaveAttribute("aria-valuenow", "5")
      // > KEY_GLIDE_IDLE_MS (140ms): the burst goes idle and the deflate fires.
      vi.advanceTimersByTime(200)
      // A fresh keypress after the deflate must still commit the next value.
      fireEvent.keyDown(slider, { key: "ArrowRight" })
      expect(slider).toHaveAttribute("aria-valuenow", "6")
      expect(onChange).toHaveBeenCalledTimes(2)
      expect(onChange).toHaveBeenLastCalledWith(6)
    } finally {
      vi.useRealTimers()
    }
  })
})

// ---------------------------------------------------------------------------
// Shared §9 ten-case controlled/uncontrolled matrix (audit 2026-07) — the
// component-level twin of the hook suite: proves Slider's public triad
// (`value` / `defaultValue` / `onChange`) is wired onto the shared machine —
// including the quantise(defaultValue) seed and the dev mode-switch warning
// naming Slider.value.
// ---------------------------------------------------------------------------
describeControlledStateContract<number>({
  componentName: "Slider",
  propName: "value",
  initial: 0.25,
  other: 0.75,
  expectedRequest: 1, // End jumps to the max bound
  element: ({ value, defaultValue, onChange }) => (
    <Slider aria-label="Volume" value={value} defaultValue={defaultValue} onChange={onChange} />
  ),
  readValue: () => Number(screen.getByRole("slider", NAME).getAttribute("aria-valuenow")),
  requestChange: () => fireEvent.keyDown(screen.getByRole("slider", NAME), { key: "End" }),
  ssrMarker: (value) => `aria-valuenow="${value}"`,
  silentInteractions: [
    {
      name: "a key step pinned at the floor (same-value request)",
      element: (onChange) => <Slider aria-label="Volume" defaultValue={0} onChange={onChange} />,
      interact: () => fireEvent.keyDown(screen.getByRole("slider", NAME), { key: "ArrowLeft" }),
    },
    {
      name: "a disabled keyboard step",
      element: (onChange) => <Slider aria-label="Volume" disabled onChange={onChange} />,
      interact: () => fireEvent.keyDown(screen.getByRole("slider", NAME), { key: "End" }),
    },
    {
      name: "a disabled pointer-move (Shape-W every-handler)",
      element: (onChange) => <Slider aria-label="Volume" disabled onChange={onChange} />,
      interact: () => {
        const slider = screen.getByRole("slider", NAME)
        firePointer(slider, "pointerDown", { clientX: 20 })
        firePointer(slider, "pointerMove", { clientX: 80, buttons: 1 })
      },
    },
  ],
})

describe("P2 Slider pointer ownership", () => {
  it("ignores idle and duplicate end edges", () => {
    const edit = vi.fn()
    render(labelled({ onEditingChanged: edit }))
    const slider = screen.getByRole("slider", NAME)
    firePointer(slider, "pointerUp")
    firePointer(slider, "pointerCancel")
    expect(edit).not.toHaveBeenCalled()
    firePointer(slider, "pointerDown", { pointerId: 1, clientX: 20 })
    firePointer(slider, "pointerUp", { pointerId: 1 })
    firePointer(slider, "pointerCancel", { pointerId: 1 })
    expect(edit.mock.calls).toEqual([[true], [false]])
  })
  it("does not accept movement or termination from a different pointer", () => {
    const change = vi.fn(),
      edit = vi.fn()
    render(labelled({ onChange: change, onEditingChanged: edit }))
    const slider = screen.getByRole("slider", NAME)
    firePointer(slider, "pointerDown", { pointerId: 1, clientX: 20 })
    change.mockClear()
    firePointer(slider, "pointerMove", { pointerId: 2, clientX: 80, buttons: 1 })
    firePointer(slider, "pointerUp", { pointerId: 2 })
    expect(change).not.toHaveBeenCalled()
    expect(edit.mock.calls).toEqual([[true]])
    firePointer(slider, "pointerUp", { pointerId: 1 })
    expect(edit.mock.calls).toEqual([[true], [false]])
  })
  it("balances editing once on disable and does not resurrect the gesture", () => {
    const edit = vi.fn(),
      change = vi.fn()
    const view = render(labelled({ onEditingChanged: edit, onChange: change }))
    const slider = screen.getByRole("slider", NAME)
    firePointer(slider, "pointerDown", { pointerId: 1, clientX: 20 })
    change.mockClear()
    view.rerender(labelled({ disabled: true, onEditingChanged: edit, onChange: change }))
    firePointer(slider, "pointerUp", { pointerId: 1 })
    view.rerender(labelled({ onEditingChanged: edit, onChange: change }))
    firePointer(slider, "pointerMove", { pointerId: 1, clientX: 90, buttons: 1 })
    expect(edit.mock.calls).toEqual([[true], [false]])
    expect(change).not.toHaveBeenCalled()
  })
})

it("P2 Slider lost capture ends its owned gesture once and ignores idle movement", () => {
  const edit = vi.fn(),
    change = vi.fn()
  render(labelled({ onEditingChanged: edit, onChange: change }))
  const slider = screen.getByRole("slider", NAME)
  firePointer(slider, "pointerMove", { pointerId: 1, clientX: 90, buttons: 1 })
  expect(change).not.toHaveBeenCalled()
  firePointer(slider, "pointerDown", { pointerId: 1, clientX: 20 })
  const lost = createEvent.lostPointerCapture(slider)
  Object.defineProperty(lost, "pointerId", { value: 1 })
  fireEvent(slider, lost)
  firePointer(slider, "pointerUp", { pointerId: 1 })
  expect(edit.mock.calls).toEqual([[true], [false]])
  expect(slider).toHaveAttribute("data-state", "idle")
})

describe("P3 tiny finite Slider domains", () => {
  it.each([
    [1e-18, 2e-18, 1.5e-18],
    [-2e-18, -1e-18, -1.5e-18],
    [-1e-18, 1e-18, 5e-19],
  ])("preserves a finite interior value in [%s,%s]", (min, max, value) => {
    render(<Slider aria-label="Tiny" min={min} max={max} defaultValue={value} />)
    const slider = screen.getByRole("slider", { name: "Tiny" })
    expect(Number(slider.getAttribute("aria-valuenow"))).toBe(value)
    fireEvent.keyDown(slider, { key: "End" })
    expect(Number(slider.getAttribute("aria-valuenow"))).toBe(max)
    fireEvent.keyDown(slider, { key: "Home" })
    expect(Number(slider.getAttribute("aria-valuenow"))).toBe(min)
  })
})
