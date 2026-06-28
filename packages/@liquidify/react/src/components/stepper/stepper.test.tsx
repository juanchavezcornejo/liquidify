/**
 * Failing-first unit suite for the Stepper component (LQ-713).
 *
 * Tests are derived from spec.md and the WAI-ARIA spinbutton pattern.
 * Every test is RED against the scaffold stub (stepper.tsx renders nothing
 * usable); the implementation makes them green.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): flip `step = 1` to `step = 2` in the
 * stepper.tsx default arg — the "increment increases value by step" test
 * goes red. Verified red, then reverted; probe trailer recorded on this
 * commit.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, fireEvent)
 *   - \@testing-library/user-event (keyboard activation)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, vi, beforeEach, afterEach)
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Text } from "../text/text"
import { Stepper } from "./stepper"

// ---------------------------------------------------------------------------
// jsdom shims — pointer capture (Stepper uses buttons, but glass may trigger it)
// ---------------------------------------------------------------------------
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
})

afterEach(() => {
  document.documentElement.removeAttribute("data-platform")
  Reflect.deleteProperty(HTMLElement.prototype, "setPointerCapture")
  Reflect.deleteProperty(HTMLElement.prototype, "releasePointerCapture")
  cleanup()
  vi.restoreAllMocks()
})

const LABEL = "Quantity"
const labelled = (extra?: Record<string, unknown>) => <Stepper aria-label={LABEL} {...extra} />

// ---------------------------------------------------------------------------
// 1. ARIA spinbutton contract — <div role="spinbutton"> + value attributes
// ---------------------------------------------------------------------------
describe("Stepper — ARIA spinbutton contract", () => {
  it("renders a <div> with role='spinbutton'", () => {
    render(labelled({ min: 0, max: 10, defaultValue: 5 }))
    const sb = screen.getByRole("spinbutton", { name: LABEL })
    expect(sb.tagName).toBe("DIV")
  })

  it("uses aria-label as the accessible name", () => {
    render(labelled({ min: 0, max: 10, defaultValue: 5 }))
    expect(screen.getByRole("spinbutton", { name: LABEL })).toBeInTheDocument()
  })

  it("supports aria-labelledby for the accessible name", () => {
    render(
      <>
        <span id="lbl">Guests</span>
        <Stepper aria-labelledby="lbl" min={0} max={10} defaultValue={3} />
      </>,
    )
    expect(screen.getByRole("spinbutton", { name: "Guests" })).toBeInTheDocument()
  })

  it("carries aria-valuenow / aria-valuemin / aria-valuemax in value mode", () => {
    render(labelled({ min: 0, max: 10, defaultValue: 5 }))
    const sb = screen.getByRole("spinbutton", { name: LABEL })
    expect(sb).toHaveAttribute("aria-valuenow", "5")
    expect(sb).toHaveAttribute("aria-valuemin", "0")
    expect(sb).toHaveAttribute("aria-valuemax", "10")
  })

  it("is focusable (tabindex=0) when enabled", () => {
    render(labelled({ min: 0, max: 10, defaultValue: 3 }))
    const sb = screen.getByRole("spinbutton", { name: LABEL })
    expect(sb).toHaveAttribute("tabindex", "0")
    sb.focus()
    expect(sb).toHaveFocus()
  })

  it("forwards an explicit aria-valuetext", () => {
    render(labelled({ min: 0, max: 10, defaultValue: 3, "aria-valuetext": "3 guests" }))
    expect(screen.getByRole("spinbutton", { name: LABEL })).toHaveAttribute("aria-valuetext", "3 guests")
  })

  it("omits value attributes in callback-only mode", () => {
    const onIncrement = vi.fn()
    const onDecrement = vi.fn()
    render(<Stepper aria-label={LABEL} variant="callback" onIncrement={onIncrement} onDecrement={onDecrement} />)
    const sb = screen.getByRole("spinbutton", { name: LABEL })
    expect(sb).not.toHaveAttribute("aria-valuenow")
    expect(sb).not.toHaveAttribute("aria-valuemin")
    expect(sb).not.toHaveAttribute("aria-valuemax")
  })

  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(labelled({ min: 0, max: 10, defaultValue: 5 }))
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 2. Segment buttons — accessible names derived from label + suffix
// ---------------------------------------------------------------------------
describe("Stepper — segment buttons", () => {
  it("renders decrement button with aria-label '<label>, Decrement'", () => {
    render(labelled({ min: 0, max: 10, defaultValue: 5 }))
    expect(screen.getByRole("button", { name: `${LABEL}, Decrement` })).toBeInTheDocument()
  })

  it("renders increment button with aria-label '<label>, Increment'", () => {
    render(labelled({ min: 0, max: 10, defaultValue: 5 }))
    expect(screen.getByRole("button", { name: `${LABEL}, Increment` })).toBeInTheDocument()
  })

  it("renders a glass capsule element with lq-stepper-capsule class", () => {
    const { container } = render(labelled({ min: 0, max: 10, defaultValue: 5 }))
    expect(container.querySelector(".lq-stepper-capsule")).toBeInTheDocument()
    // The capsule must be a GlassPrimitive (carries lq-glass)
    expect(container.querySelector(".lq-stepper-capsule")).toHaveClass("lq-glass")
  })

  it("renders a divider element that is aria-hidden", () => {
    const { container } = render(labelled({ min: 0, max: 10, defaultValue: 5 }))
    const divider = container.querySelector(".lq-stepper-divider")
    expect(divider).toBeInTheDocument()
    expect(divider).toHaveAttribute("aria-hidden", "true")
  })
})

// ---------------------------------------------------------------------------
// 3. States — idle / at-min / at-max / at-both / disabled
// ---------------------------------------------------------------------------
describe("Stepper — states", () => {
  it("idle: data-state='idle' when value is between bounds", () => {
    render(labelled({ min: 0, max: 10, defaultValue: 5 }))
    expect(screen.getByRole("spinbutton", { name: LABEL })).toHaveAttribute("data-state", "idle")
  })

  it("at-min: data-at-min on root and decrement button when at lower bound", () => {
    render(labelled({ min: 0, max: 10, defaultValue: 0 }))
    const sb = screen.getByRole("spinbutton", { name: LABEL })
    expect(sb).toHaveAttribute("data-at-min")
    const dec = screen.getByRole("button", { name: `${LABEL}, Decrement` })
    expect(dec).toHaveAttribute("data-at-min")
  })

  it("at-max: data-at-max on root and increment button when at upper bound", () => {
    render(labelled({ min: 0, max: 10, defaultValue: 10 }))
    const sb = screen.getByRole("spinbutton", { name: LABEL })
    expect(sb).toHaveAttribute("data-at-max")
    const inc = screen.getByRole("button", { name: `${LABEL}, Increment` })
    expect(inc).toHaveAttribute("data-at-max")
  })

  it("at-both: both data-at-min and data-at-max when min === max", () => {
    render(labelled({ min: 5, max: 5, defaultValue: 5 }))
    const sb = screen.getByRole("spinbutton", { name: LABEL })
    expect(sb).toHaveAttribute("data-at-min")
    expect(sb).toHaveAttribute("data-at-max")
  })

  it("disabled: data-disabled on root; aria-disabled on root; tabindex=-1", () => {
    render(labelled({ min: 0, max: 10, defaultValue: 5, disabled: true }))
    const sb = screen.getByRole("spinbutton", { name: LABEL })
    expect(sb).toHaveAttribute("data-disabled")
    expect(sb).toHaveAttribute("aria-disabled", "true")
    expect(sb).toHaveAttribute("tabindex", "-1")
  })

  it("disabled: both segment buttons carry the disabled attribute", () => {
    render(labelled({ min: 0, max: 10, defaultValue: 5, disabled: true }))
    const dec = screen.getByRole("button", { name: `${LABEL}, Decrement` })
    const inc = screen.getByRole("button", { name: `${LABEL}, Increment` })
    expect(dec).toBeDisabled()
    expect(inc).toBeDisabled()
  })

  it("focused: the spinbutton is focusable and receives keyboard focus", () => {
    render(labelled({ min: 0, max: 10, defaultValue: 5 }))
    const sb = screen.getByRole("spinbutton", { name: LABEL })
    sb.focus()
    expect(sb).toHaveFocus()
  })
})

// ---------------------------------------------------------------------------
// 4. Uncontrolled — defaultValue seeds; increment/decrement update internal state
// ---------------------------------------------------------------------------
describe("Stepper — uncontrolled", () => {
  it("seeds from defaultValue", () => {
    render(labelled({ min: 0, max: 10, defaultValue: 7 }))
    expect(screen.getByRole("spinbutton", { name: LABEL })).toHaveAttribute("aria-valuenow", "7")
  })

  it("seeds from min when no defaultValue is given (bounded)", () => {
    render(labelled({ min: 2, max: 8 }))
    expect(screen.getByRole("spinbutton", { name: LABEL })).toHaveAttribute("aria-valuenow", "2")
  })

  it("increment increases value by step (mutation probe: step default=1)", () => {
    const onChange = vi.fn()
    render(labelled({ min: 0, max: 10, defaultValue: 5, onChange }))
    const inc = screen.getByRole("button", { name: `${LABEL}, Increment` })
    fireEvent.click(inc)
    expect(onChange).toHaveBeenCalledWith(6)
    expect(screen.getByRole("spinbutton", { name: LABEL })).toHaveAttribute("aria-valuenow", "6")
  })

  it("decrement decreases value by step", () => {
    const onChange = vi.fn()
    render(labelled({ min: 0, max: 10, defaultValue: 5, onChange }))
    const dec = screen.getByRole("button", { name: `${LABEL}, Decrement` })
    fireEvent.click(dec)
    expect(onChange).toHaveBeenCalledWith(4)
    expect(screen.getByRole("spinbutton", { name: LABEL })).toHaveAttribute("aria-valuenow", "4")
  })

  it("clamps increment at max — pressing + at max is a no-op", () => {
    const onChange = vi.fn()
    render(labelled({ min: 0, max: 10, defaultValue: 10, onChange }))
    fireEvent.click(screen.getByRole("button", { name: `${LABEL}, Increment` }))
    expect(onChange).not.toHaveBeenCalled()
  })

  it("clamps decrement at min — pressing − at min is a no-op", () => {
    const onChange = vi.fn()
    render(labelled({ min: 0, max: 10, defaultValue: 0, onChange }))
    fireEvent.click(screen.getByRole("button", { name: `${LABEL}, Decrement` }))
    expect(onChange).not.toHaveBeenCalled()
  })

  it("increment sets data-at-max when value reaches max", () => {
    render(labelled({ min: 0, max: 10, defaultValue: 9 }))
    fireEvent.click(screen.getByRole("button", { name: `${LABEL}, Increment` }))
    const sb = screen.getByRole("spinbutton", { name: LABEL })
    expect(sb).toHaveAttribute("data-at-max")
  })

  it("decrement sets data-at-min when value reaches min", () => {
    render(labelled({ min: 0, max: 10, defaultValue: 1 }))
    fireEvent.click(screen.getByRole("button", { name: `${LABEL}, Decrement` }))
    const sb = screen.getByRole("spinbutton", { name: LABEL })
    expect(sb).toHaveAttribute("data-at-min")
  })

  it("respects a custom step", () => {
    const onChange = vi.fn()
    render(labelled({ min: 0, max: 10, defaultValue: 4, step: 2, onChange }))
    fireEvent.click(screen.getByRole("button", { name: `${LABEL}, Increment` }))
    expect(onChange).toHaveBeenCalledWith(6)
  })
})

// ---------------------------------------------------------------------------
// 5. Controlled — value owns state; onChange fires but value does not move
// ---------------------------------------------------------------------------
describe("Stepper — controlled", () => {
  it("ignores internal state: pressing + fires onChange but aria-valuenow stays put", () => {
    const onChange = vi.fn()
    render(<Stepper aria-label={LABEL} min={0} max={10} value={5} onChange={onChange} />)
    fireEvent.click(screen.getByRole("button", { name: `${LABEL}, Increment` }))
    expect(onChange).toHaveBeenCalledWith(6)
    // Controlled: the value does not move until the parent passes a new prop.
    expect(screen.getByRole("spinbutton", { name: LABEL })).toHaveAttribute("aria-valuenow", "5")
  })

  it("reflects a parent-driven value change", () => {
    const { rerender } = render(<Stepper aria-label={LABEL} min={0} max={10} value={5} />)
    expect(screen.getByRole("spinbutton", { name: LABEL })).toHaveAttribute("aria-valuenow", "5")
    rerender(<Stepper aria-label={LABEL} min={0} max={10} value={7} />)
    expect(screen.getByRole("spinbutton", { name: LABEL })).toHaveAttribute("aria-valuenow", "7")
  })

  it("clamps a controlled value into [min, max]", () => {
    render(<Stepper aria-label={LABEL} min={0} max={10} value={15} />)
    expect(screen.getByRole("spinbutton", { name: LABEL })).toHaveAttribute("aria-valuenow", "10")
  })
})

// ---------------------------------------------------------------------------
// 6. Callback-only mode
// ---------------------------------------------------------------------------
describe("Stepper — callback-only mode", () => {
  it("pressing + fires onIncrement (not onChange)", () => {
    const onIncrement = vi.fn()
    const onDecrement = vi.fn()
    render(<Stepper aria-label={LABEL} variant="callback" onIncrement={onIncrement} onDecrement={onDecrement} />)
    fireEvent.click(screen.getByRole("button", { name: `${LABEL}, Increment` }))
    expect(onIncrement).toHaveBeenCalledTimes(1)
    expect(onDecrement).not.toHaveBeenCalled()
  })

  it("pressing − fires onDecrement (not onChange)", () => {
    const onIncrement = vi.fn()
    const onDecrement = vi.fn()
    render(<Stepper aria-label={LABEL} variant="callback" onIncrement={onIncrement} onDecrement={onDecrement} />)
    fireEvent.click(screen.getByRole("button", { name: `${LABEL}, Decrement` }))
    expect(onDecrement).toHaveBeenCalledTimes(1)
    expect(onIncrement).not.toHaveBeenCalled()
  })

  it("in callback mode both segments are always active (never at-min/at-max)", () => {
    const onIncrement = vi.fn()
    const onDecrement = vi.fn()
    render(<Stepper aria-label={LABEL} variant="callback" onIncrement={onIncrement} onDecrement={onDecrement} />)
    const dec = screen.getByRole("button", { name: `${LABEL}, Decrement` })
    const inc = screen.getByRole("button", { name: `${LABEL}, Increment` })
    expect(dec).not.toHaveAttribute("aria-disabled")
    expect(inc).not.toHaveAttribute("aria-disabled")
    expect(dec).not.toBeDisabled()
    expect(inc).not.toBeDisabled()
  })
})

// ---------------------------------------------------------------------------
// 7. onEditingChanged — fires true on press start, false on release
// ---------------------------------------------------------------------------
describe("Stepper — onEditingChanged", () => {
  it("fires true on segment pointerdown and false on pointerup", () => {
    const onEditingChanged = vi.fn()
    render(labelled({ min: 0, max: 10, defaultValue: 5, onEditingChanged }))
    const inc = screen.getByRole("button", { name: `${LABEL}, Increment` })
    fireEvent.pointerDown(inc)
    expect(onEditingChanged).toHaveBeenLastCalledWith(true)
    fireEvent.pointerUp(inc)
    expect(onEditingChanged).toHaveBeenLastCalledWith(false)
  })

  it("fires false on pointercancel", () => {
    const onEditingChanged = vi.fn()
    render(labelled({ min: 0, max: 10, defaultValue: 5, onEditingChanged }))
    const dec = screen.getByRole("button", { name: `${LABEL}, Decrement` })
    fireEvent.pointerDown(dec)
    fireEvent.pointerCancel(dec)
    expect(onEditingChanged).toHaveBeenLastCalledWith(false)
  })
})

// ---------------------------------------------------------------------------
// 8. Keyboard — APG spinbutton pattern (arrows / Home / End / PageUp / PageDown)
// ---------------------------------------------------------------------------
describe("Stepper — keyboard", () => {
  const press = async (key: string, extra?: Record<string, unknown>): Promise<ReturnType<typeof vi.fn>> => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(labelled({ min: 0, max: 10, defaultValue: 5, onChange, ...extra }))
    screen.getByRole("spinbutton", { name: LABEL }).focus()
    await user.keyboard(key)
    return onChange
  }

  it("ArrowUp increments by step", async () => {
    const onChange = await press("{ArrowUp}")
    expect(onChange).toHaveBeenCalledWith(6)
  })

  it("ArrowDown decrements by step", async () => {
    const onChange = await press("{ArrowDown}")
    expect(onChange).toHaveBeenCalledWith(4)
  })

  it("Home jumps to min", async () => {
    const onChange = await press("{Home}", { defaultValue: 7 })
    expect(onChange).toHaveBeenCalledWith(0)
  })

  it("End jumps to max", async () => {
    const onChange = await press("{End}", { defaultValue: 3 })
    expect(onChange).toHaveBeenCalledWith(10)
  })

  it("PageUp increments by step × 10", async () => {
    const onChange = await press("{PageUp}", { defaultValue: 3 })
    expect(onChange).toHaveBeenCalledWith(10) // clamped at max=10
  })

  it("PageDown decrements by step × 10", async () => {
    const onChange = await press("{PageDown}", { defaultValue: 7 })
    expect(onChange).toHaveBeenCalledWith(0) // clamped at min=0
  })

  it("clamps at max — ArrowUp at ceiling does not exceed max", async () => {
    const onChange = await press("{ArrowUp}", { defaultValue: 10 })
    expect(onChange).not.toHaveBeenCalled() // already at max → no-op
  })

  it("clamps at min — ArrowDown at floor does not drop below min", async () => {
    const onChange = await press("{ArrowDown}", { defaultValue: 0 })
    expect(onChange).not.toHaveBeenCalled() // already at min → no-op
  })

  it("ignores an unhandled key", async () => {
    const onChange = await press("a")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("disabled: keyboard does nothing", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(labelled({ min: 0, max: 10, defaultValue: 5, disabled: true, onChange }))
    const sb = screen.getByRole("spinbutton", { name: LABEL })
    sb.focus()
    await user.keyboard("{ArrowUp}")
    expect(onChange).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 9. className composition + glass capsule contract
// ---------------------------------------------------------------------------
describe("Stepper — glass surface + className", () => {
  it("applies the lq-stepper class and no literal 'undefined'", () => {
    render(labelled({ min: 0, max: 10, defaultValue: 5 }))
    const sb = screen.getByRole("spinbutton", { name: LABEL })
    expect(sb.className).toContain("lq-stepper")
    expect(sb.className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards a consumer className", () => {
    render(labelled({ min: 0, max: 10, defaultValue: 5, className: "custom-x" }))
    const classes = screen.getByRole("spinbutton", { name: LABEL }).className.split(/\s+/)
    expect(classes).toContain("lq-stepper")
    expect(classes).toContain("custom-x")
  })

  it("the root is NOT a glass surface (no data-glass-* on the root)", () => {
    render(labelled({ min: 0, max: 10, defaultValue: 5 }))
    const sb = screen.getByRole("spinbutton", { name: LABEL })
    expect(sb).not.toHaveAttribute("data-glass-material")
    expect(sb).not.toHaveAttribute("data-glass-perf")
  })

  it("stamps data-glass-material='regular' on the capsule", () => {
    const { container } = render(labelled({ min: 0, max: 10, defaultValue: 5 }))
    const capsule = container.querySelector(".lq-stepper-capsule")
    expect(capsule).toHaveAttribute("data-glass-material", "regular")
  })
})

// ---------------------------------------------------------------------------
// 10. ref forwarding
// ---------------------------------------------------------------------------
describe("Stepper — ref", () => {
  it("forwards a ref to the rendered <div>", () => {
    const ref = createRef<HTMLDivElement>()
    render(<Stepper aria-label={LABEL} min={0} max={10} defaultValue={5} ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(ref.current).toHaveAttribute("role", "spinbutton")
  })

  it("supports a callback ref", () => {
    let node: HTMLElement | null = null
    render(
      <Stepper
        aria-label={LABEL}
        min={0}
        max={10}
        defaultValue={5}
        ref={(n) => {
          node = n
        }}
      />,
    )
    expect(node).toBeInstanceOf(HTMLDivElement)
  })
})

// ---------------------------------------------------------------------------
// 11. disabled suppresses interaction
// ---------------------------------------------------------------------------
describe("Stepper — disabled suppresses interaction", () => {
  it("does not fire onChange when pressing + while disabled", () => {
    const onChange = vi.fn()
    render(labelled({ min: 0, max: 10, defaultValue: 5, disabled: true, onChange }))
    fireEvent.click(screen.getByRole("button", { name: `${LABEL}, Increment` }))
    expect(onChange).not.toHaveBeenCalled()
  })

  it("does not fire onChange when pressing − while disabled", () => {
    const onChange = vi.fn()
    render(labelled({ min: 0, max: 10, defaultValue: 5, disabled: true, onChange }))
    fireEvent.click(screen.getByRole("button", { name: `${LABEL}, Decrement` }))
    expect(onChange).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// Numeric robustness (A9) — non-finite props never reach aria/state
// ---------------------------------------------------------------------------
describe("Stepper — numeric robustness (A9)", () => {
  it("coerces a non-finite controlled value to a finite aria-valuenow", () => {
    render(labelled({ value: Number.NaN, min: 0, max: 10 }))
    const now = screen.getByRole("spinbutton", { name: LABEL }).getAttribute("aria-valuenow")
    expect(now).not.toBe("NaN")
    expect(Number.isFinite(Number(now))).toBe(true)
  })

  it("treats a NaN step as the default 1", () => {
    const onChange = vi.fn()
    render(labelled({ step: Number.NaN, defaultValue: 3, min: 0, max: 10, onChange }))
    fireEvent.click(screen.getByRole("button", { name: `${LABEL}, Increment` }))
    expect(onChange).toHaveBeenCalledWith(4)
    expect(screen.getByRole("spinbutton", { name: LABEL })).toHaveAttribute("aria-valuenow", "4")
  })

  it("repairs inverted bounds (min > max) by swapping", () => {
    render(labelled({ min: 10, max: 0, defaultValue: 5 }))
    const sb = screen.getByRole("spinbutton", { name: LABEL })
    expect(sb).toHaveAttribute("aria-valuemin", "0")
    expect(sb).toHaveAttribute("aria-valuemax", "10")
  })
})

// ---------------------------------------------------------------------------
// Bound reconciliation (A8) — a controlled out-of-bounds value still emits
// ---------------------------------------------------------------------------
describe("Stepper — bound reconciliation (A8)", () => {
  it("a controlled value out of bounds emits the clamped value on press", () => {
    const onChange = vi.fn()
    render(labelled({ min: 0, max: 10, value: 15, onChange }))
    fireEvent.click(screen.getByRole("button", { name: `${LABEL}, Increment` }))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(10)
  })

  it("an in-bounds value at max stays a no-op on increment", () => {
    const onChange = vi.fn()
    render(labelled({ min: 0, max: 10, value: 10, onChange }))
    fireEvent.click(screen.getByRole("button", { name: `${LABEL}, Increment` }))
    expect(onChange).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// Visible label — routed through the Text primitive (ADR-0028)
// ---------------------------------------------------------------------------
describe("Stepper — visible label via Text", () => {
  it("renders a string label through Text with the HIG default (body / primary)", () => {
    render(<Stepper aria-label={LABEL}>Quantity</Stepper>)
    const label = screen.getByText("Quantity")
    expect(label).toHaveClass("lq-stepper-label")
    expect(label).toHaveClass("lq-text")
    expect(label).toHaveAttribute("data-variant", "body")
    expect(label).toHaveAttribute("data-color", "primary")
  })

  it("renders no label element when no children are given", () => {
    const { container } = render(<Stepper aria-label={LABEL} />)
    expect(container.querySelector(".lq-stepper-label")).toBeNull()
  })

  it("forwards labelProps to the internal Text (consumer override wins)", () => {
    render(
      <Stepper aria-label={LABEL} labelProps={{ color: "secondary", weight: "medium" }}>
        Quantity
      </Stepper>,
    )
    const label = screen.getByText("Quantity")
    expect(label).toHaveAttribute("data-color", "secondary")
    expect(label).toHaveAttribute("data-weight", "medium")
  })

  it("does not double-wrap a consumer-supplied Text label (one .lq-text)", () => {
    render(
      <Stepper aria-label={LABEL}>
        <Text variant="footnote">Own</Text>
      </Stepper>,
    )
    const label = screen.getByText("Own")
    expect(label).toHaveAttribute("data-variant", "footnote")
    expect(document.querySelectorAll(".lq-text")).toHaveLength(1)
  })
})
