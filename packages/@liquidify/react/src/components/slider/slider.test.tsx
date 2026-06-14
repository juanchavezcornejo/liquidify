/**
 * Failing-first unit suite for the Slider component (LQ-711).
 *
 * Tests are derived from spec.md and the WAI-ARIA slider pattern in
 * tmp/refs/slider/. Every test is RED against the scaffold stub (slider.tsx
 * renders an empty <div>); the implementation makes them green.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): replace the keyboard `ArrowRight` increment with a
 * no-op (drop the `commit(next)` call) — the "ArrowRight increments by step"
 * test goes red. Verified red, then reverted; probe trailer recorded on the
 * scaffold commit.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, fireEvent)
 *   - \@testing-library/user-event (keyboard activation)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, vi, beforeEach, afterEach)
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
import { createRef } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Slider } from "./slider"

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
// 3. Default tint is accent (systemBlue, HIG); tint prop drives data-tint
// ---------------------------------------------------------------------------
describe("Slider — tint", () => {
  it("default tint is accent via data-tint (systemBlue fill, unlike Toggle's green)", () => {
    render(labelled())
    expect(screen.getByRole("slider", NAME)).toHaveAttribute("data-tint", "accent")
  })

  const tints = ["blue", "green", "red", "orange", "purple"] as const
  for (const tint of tints) {
    it(`tint="${tint}" sets data-tint="${tint}"`, () => {
      render(labelled({ tint }))
      expect(screen.getByRole("slider", NAME)).toHaveAttribute("data-tint", tint)
    })
  }
})

// ---------------------------------------------------------------------------
// 4. Sizes (spec ## Sizes): small + regular; default regular
// ---------------------------------------------------------------------------
describe("Slider — size", () => {
  it("default size is regular via data-size", () => {
    render(labelled())
    expect(screen.getByRole("slider", NAME)).toHaveAttribute("data-size", "regular")
  })

  const sizes = ["small", "regular"] as const
  for (const size of sizes) {
    it(`size="${size}" sets data-size="${size}"`, () => {
      render(labelled({ size }))
      expect(screen.getByRole("slider", NAME)).toHaveAttribute("data-size", size)
    })
  }
})

// ---------------------------------------------------------------------------
// 5. Uncontrolled — defaultValue seeds, pointer/keyboard move internal state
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
// 6. Controlled — value owns state; onChange fires but value does not move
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

  it("reflects a parent-driven value change", () => {
    const { rerender } = render(<Slider aria-label="Volume" value={0.2} />)
    expect(screen.getByRole("slider", NAME)).toHaveAttribute("aria-valuenow", "0.2")
    rerender(<Slider aria-label="Volume" value={0.7} />)
    expect(screen.getByRole("slider", NAME)).toHaveAttribute("aria-valuenow", "0.7")
  })

  it("clamps a controlled value into [min, max]", () => {
    render(<Slider aria-label="Volume" min={0} max={1} value={5} />)
    expect(screen.getByRole("slider", NAME)).toHaveAttribute("aria-valuenow", "1")
  })
})

// ---------------------------------------------------------------------------
// 7. Keyboard — APG slider pattern (arrows / Home / End / PageUp / PageDown)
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

  it("clamps at max — ArrowRight at the ceiling does not exceed max", async () => {
    const onChange = await press("{ArrowRight}", { min: 0, max: 10, step: 1, defaultValue: 10 })
    expect(onChange).toHaveBeenCalledWith(10)
  })

  it("clamps at min — ArrowLeft at the floor does not drop below min", async () => {
    const onChange = await press("{ArrowLeft}", { min: 0, max: 10, step: 1, defaultValue: 0 })
    expect(onChange).toHaveBeenCalledWith(0)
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
// 8. Step snapping + clamping
// ---------------------------------------------------------------------------
describe("Slider — step snapping + clamping", () => {
  it("snaps a pointer value to the nearest step", () => {
    const onChange = vi.fn()
    render(labelled({ min: 0, max: 10, step: 2, onChange }))
    const slider = screen.getByRole("slider", NAME)
    firePointer(slider, "pointerDown", { clientX: 35 }) // 0.35 → 3.5 → snap to 4
    expect(onChange).toHaveBeenCalledWith(4)
    firePointer(slider, "pointerUp")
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
// 9. className composition + glass surface contract (ADR-0007)
// ---------------------------------------------------------------------------
describe("Slider — glass surface + className", () => {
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

  it("stamps data-glass-material (clear) and data-glass-perf on the track", () => {
    render(labelled())
    const slider = screen.getByRole("slider", NAME)
    expect(slider).toHaveAttribute("data-glass-material", "clear")
    expect(slider).toHaveAttribute("data-glass-perf", "high")
  })

  it("renders a glass thumb (GlassPrimitive) carrying the lq-slider-thumb class", () => {
    const { container } = render(labelled())
    const thumb = container.querySelector(".lq-slider-thumb")
    expect(thumb).toBeInTheDocument()
    expect(thumb).toHaveClass("lq-glass")
  })

  it("lets an explicit perf prop override the Backdrop budget", () => {
    render(
      <Backdrop type="high">
        <Slider aria-label="Volume" perf="low" />
      </Backdrop>,
    )
    expect(screen.getByRole("slider", NAME)).toHaveAttribute("data-glass-perf", "low")
  })

  it("ignores the Material default (the track is fixed to clear)", () => {
    render(
      <Material default="frosted">
        <Slider aria-label="Volume" />
      </Material>,
    )
    expect(screen.getByRole("slider", NAME)).toHaveAttribute("data-glass-material", "clear")
  })
})

// ---------------------------------------------------------------------------
// 10. ref forwarding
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
})

// ---------------------------------------------------------------------------
// 11. disabled suppresses pointer interaction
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
})
