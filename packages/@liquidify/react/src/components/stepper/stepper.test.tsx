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
import { cleanup, createEvent, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef, StrictMode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { describeControlledStateContract } from "../../shared/use-controllable-state.matrix"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Text } from "../text/text"
import { Stepper, type StepperCallbackProps, type StepperValueProps } from "./stepper"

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
const labelled = (extra?: Record<string, unknown>) => (
  <Stepper
    incrementLabel={`${LABEL}, Increment`}
    decrementLabel={`${LABEL}, Decrement`}
    {...extra}
    aria-label={LABEL}
  />
)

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
        <Stepper
          incrementLabel={"Increment"}
          decrementLabel={"Decrement"}
          aria-labelledby="lbl"
          min={0}
          max={10}
          defaultValue={3}
        />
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

  it.each([
    [{ max: -5 }, "-5"],
    [{ min: 9, max: -5 }, "9"],
    [{ min: Number.NaN, max: -5 }, "-5"],
    [{ max: 5 }, "0"],
  ] as const)("exposes the omitted seed within the normalized bounds %o", (bounds, expected) => {
    render(labelled(bounds))
    expect(screen.getByRole("spinbutton", { name: LABEL })).toHaveAttribute("aria-valuenow", expected)
  })

  it("forwards an explicit aria-valuetext", () => {
    render(labelled({ min: 0, max: 10, defaultValue: 3, "aria-valuetext": "3 guests" }))
    expect(screen.getByRole("spinbutton", { name: LABEL })).toHaveAttribute("aria-valuetext", "3 guests")
  })

  it("omits value attributes in callback mode — inferred from onIncrement/onDecrement, no variant prop exists", () => {
    const onIncrement = vi.fn()
    const onDecrement = vi.fn()
    render(
      <Stepper
        incrementLabel={`${LABEL}, Increment`}
        decrementLabel={`${LABEL}, Decrement`}
        aria-label={LABEL}
        onIncrement={onIncrement}
        onDecrement={onDecrement}
      />,
    )
    const sb = screen.getByRole("group", { name: LABEL })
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

  it("uses complete action names independently of a referenced group name", () => {
    render(
      <>
        <span id="lbl">Guests</span>
        <Stepper
          incrementLabel={"Increment"}
          decrementLabel={"Decrement"}
          aria-labelledby="lbl"
          min={0}
          max={10}
          defaultValue={3}
        />
      </>,
    )
    // getByRole with a `name` matcher fails to find the element outright if the
    // computed accessible name is the malformed ", Decrement"/", Increment"
    // string — this alone proves no leading-comma-only name is produced.
    expect(screen.getByRole("button", { name: "Decrement" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Increment" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /^,/ })).toBeNull()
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
    expect(onChange).toHaveBeenCalledTimes(1)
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
    render(
      <Stepper
        incrementLabel={`${LABEL}, Increment`}
        decrementLabel={`${LABEL}, Decrement`}
        aria-label={LABEL}
        min={0}
        max={10}
        value={5}
        onChange={onChange}
      />,
    )
    fireEvent.click(screen.getByRole("button", { name: `${LABEL}, Increment` }))
    expect(onChange).toHaveBeenCalledWith(6)
    // Controlled: the value does not move until the parent passes a new prop.
    expect(screen.getByRole("spinbutton", { name: LABEL })).toHaveAttribute("aria-valuenow", "5")
  })

  it("reflects a parent-driven value change", () => {
    const { rerender } = render(
      <Stepper
        incrementLabel={`${LABEL}, Increment`}
        decrementLabel={`${LABEL}, Decrement`}
        aria-label={LABEL}
        min={0}
        max={10}
        value={5}
      />,
    )
    expect(screen.getByRole("spinbutton", { name: LABEL })).toHaveAttribute("aria-valuenow", "5")
    rerender(
      <Stepper
        incrementLabel={`${LABEL}, Increment`}
        decrementLabel={`${LABEL}, Decrement`}
        aria-label={LABEL}
        min={0}
        max={10}
        value={7}
      />,
    )
    expect(screen.getByRole("spinbutton", { name: LABEL })).toHaveAttribute("aria-valuenow", "7")
  })

  it("clamps a controlled value into [min, max]", () => {
    render(
      <Stepper
        incrementLabel={`${LABEL}, Increment`}
        decrementLabel={`${LABEL}, Decrement`}
        aria-label={LABEL}
        min={0}
        max={10}
        value={15}
      />,
    )
    expect(screen.getByRole("spinbutton", { name: LABEL })).toHaveAttribute("aria-valuenow", "10")
  })

  it("defaultValue is ignored once controlled (§8 controlled matrix)", () => {
    render(
      <Stepper
        incrementLabel={`${LABEL}, Increment`}
        decrementLabel={`${LABEL}, Decrement`}
        aria-label={LABEL}
        min={0}
        max={10}
        value={5}
        defaultValue={2}
      />,
    )
    expect(screen.getByRole("spinbutton", { name: LABEL })).toHaveAttribute("aria-valuenow", "5")
  })
})

// ---------------------------------------------------------------------------
// 6. Callback-only mode
// ---------------------------------------------------------------------------
describe("Stepper — callback-only mode", () => {
  it("has no blocking axe violations as a named callback group (C-002)", async () => {
    const { container } = render(
      <Stepper
        incrementLabel={`${LABEL}, Increment`}
        decrementLabel={`${LABEL}, Decrement`}
        aria-label={LABEL}
        onIncrement={vi.fn()}
        onDecrement={vi.fn()}
      />,
    )
    expect(await runAxeUnit(container)).toEqual([])
  })

  it("exposes a labelled group with native keyboard actions (C-002)", async () => {
    const onIncrement = vi.fn()
    const onDecrement = vi.fn()
    const ref = createRef<HTMLDivElement>()
    render(
      <Stepper
        incrementLabel={`${LABEL}, Increment`}
        decrementLabel={`${LABEL}, Decrement`}
        ref={ref}
        aria-label={LABEL}
        onIncrement={onIncrement}
        onDecrement={onDecrement}
      />,
    )
    const group = screen.getByRole("group", { name: LABEL })
    expect(ref.current).toBe(group)
    expect(group).toHaveAttribute("tabindex", "-1")
    expect(group).not.toHaveAttribute("aria-valuenow")
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument()
    await userEvent.tab()
    expect(screen.getByRole("button", { name: `${LABEL}, Decrement` })).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    expect(onDecrement).toHaveBeenCalledTimes(1)
    await userEvent.tab()
    expect(screen.getByRole("button", { name: `${LABEL}, Increment` })).toHaveFocus()
    await userEvent.keyboard(" ")
    expect(onIncrement).toHaveBeenCalledTimes(1)
    expect(onDecrement).toHaveBeenCalledTimes(1)
  })

  it.each(["Increment", "Decrement"] as const)("only tabs to an available %s callback (C-002)", async (action) => {
    const callback = vi.fn()
    const props = action === "Increment" ? { onIncrement: callback } : { onDecrement: callback }
    render(
      <>
        <Stepper
          incrementLabel={`${LABEL}, Increment`}
          decrementLabel={`${LABEL}, Decrement`}
          {...props}
          aria-label={LABEL}
        />
        <button type="button">After</button>
      </>,
    )
    const absent = action === "Increment" ? "Decrement" : "Increment"
    expect(screen.getByRole("button", { name: `${LABEL}, ${absent}` })).toBeDisabled()
    await userEvent.tab()
    expect(screen.getByRole("button", { name: `${LABEL}, ${action}` })).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    expect(callback).toHaveBeenCalledTimes(1)
    await userEvent.tab()
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus()
  })

  it("disabled callback mode has no keyboard action (C-002)", async () => {
    const onIncrement = vi.fn()
    const onDecrement = vi.fn()
    render(
      <>
        <Stepper
          incrementLabel={`${LABEL}, Increment`}
          decrementLabel={`${LABEL}, Decrement`}
          aria-label={LABEL}
          disabled
          onIncrement={onIncrement}
          onDecrement={onDecrement}
        />
        <button type="button">After</button>
      </>,
    )
    expect(screen.getByRole("group", { name: LABEL })).toHaveAttribute("tabindex", "-1")
    expect(screen.getByRole("button", { name: `${LABEL}, Decrement` })).toBeDisabled()
    expect(screen.getByRole("button", { name: `${LABEL}, Increment` })).toBeDisabled()
    await userEvent.tab()
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus()
    expect(onIncrement).not.toHaveBeenCalled()
    expect(onDecrement).not.toHaveBeenCalled()
  })

  it("pressing + fires onIncrement (not onChange)", () => {
    const onIncrement = vi.fn()
    const onDecrement = vi.fn()
    render(
      <Stepper
        incrementLabel={`${LABEL}, Increment`}
        decrementLabel={`${LABEL}, Decrement`}
        aria-label={LABEL}
        onIncrement={onIncrement}
        onDecrement={onDecrement}
      />,
    )
    fireEvent.click(screen.getByRole("button", { name: `${LABEL}, Increment` }))
    expect(onIncrement).toHaveBeenCalledTimes(1)
    expect(onDecrement).not.toHaveBeenCalled()
  })

  it("pressing − fires onDecrement (not onChange)", () => {
    const onIncrement = vi.fn()
    const onDecrement = vi.fn()
    render(
      <Stepper
        incrementLabel={`${LABEL}, Increment`}
        decrementLabel={`${LABEL}, Decrement`}
        aria-label={LABEL}
        onIncrement={onIncrement}
        onDecrement={onDecrement}
      />,
    )
    fireEvent.click(screen.getByRole("button", { name: `${LABEL}, Decrement` }))
    expect(onDecrement).toHaveBeenCalledTimes(1)
    expect(onIncrement).not.toHaveBeenCalled()
  })

  it("in callback mode both segments are always active (never at-min/at-max)", () => {
    const onIncrement = vi.fn()
    const onDecrement = vi.fn()
    render(
      <Stepper
        incrementLabel={`${LABEL}, Increment`}
        decrementLabel={`${LABEL}, Decrement`}
        aria-label={LABEL}
        onIncrement={onIncrement}
        onDecrement={onDecrement}
      />,
    )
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

  it("fires false on decrement pointerup and increment pointercancel (mirror handlers)", () => {
    // The behavioural tests above exercise increment-pointerup and
    // decrement-pointercancel; the mirror handlers (stepper.tsx:415, 438) need
    // decrement-pointerup and increment-pointercancel to settle editing state.
    const onEditingChanged = vi.fn()
    render(labelled({ min: 0, max: 10, defaultValue: 5, onEditingChanged }))
    const dec = screen.getByRole("button", { name: `${LABEL}, Decrement` })
    fireEvent.pointerDown(dec)
    fireEvent.pointerUp(dec)
    expect(onEditingChanged).toHaveBeenLastCalledWith(false)

    const inc = screen.getByRole("button", { name: `${LABEL}, Increment` })
    fireEvent.pointerDown(inc)
    fireEvent.pointerCancel(inc)
    expect(onEditingChanged).toHaveBeenLastCalledWith(false)
  })

  it("teardown: pointerdown then unmount does not throw, and a fresh remount does not leak a residual editing state", () => {
    const onEditingChanged = vi.fn()
    const { unmount } = render(labelled({ min: 0, max: 10, defaultValue: 5, onEditingChanged }))
    const inc = screen.getByRole("button", { name: `${LABEL}, Increment` })
    fireEvent.pointerDown(inc)
    expect(onEditingChanged).toHaveBeenLastCalledWith(true)
    expect(() => unmount()).not.toThrow()

    // StrictMode remount: a fresh instance re-arms cleanly with no leaked
    // "true" editing state from the torn-down instance above.
    const onEditingChanged2 = vi.fn()
    render(
      <StrictMode>{labelled({ min: 0, max: 10, defaultValue: 5, onEditingChanged: onEditingChanged2 })}</StrictMode>,
    )
    expect(onEditingChanged2).not.toHaveBeenCalled()
    const inc2 = screen.getByRole("button", { name: `${LABEL}, Increment` })
    fireEvent.pointerDown(inc2)
    expect(onEditingChanged2).toHaveBeenLastCalledWith(true)
    fireEvent.pointerUp(inc2)
    expect(onEditingChanged2).toHaveBeenLastCalledWith(false)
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

  it("Home/End resolve against coerced-finite bounds — a non-finite min/max never yields -Infinity/NaN (audit 6.10)", async () => {
    const user = userEvent.setup()
    render(labelled({ min: Number.NaN, max: Number.NaN, defaultValue: 5 }))
    const sb = screen.getByRole("spinbutton", { name: LABEL })
    sb.focus()
    await user.keyboard("{Home}")
    let now = sb.getAttribute("aria-valuenow")
    expect(now).not.toBe("-Infinity")
    expect(now).not.toBe("NaN")
    expect(Number.isFinite(Number(now))).toBe(true)
    await user.keyboard("{End}")
    now = sb.getAttribute("aria-valuenow")
    expect(now).not.toBe("Infinity")
    expect(now).not.toBe("NaN")
    expect(Number.isFinite(Number(now))).toBe(true)
  })

  it("Home is a no-op when min is undefined (unbounded axis)", async () => {
    const onChange = await press("{Home}", { min: undefined })
    expect(onChange).not.toHaveBeenCalled()
  })

  it("End is a no-op when max is undefined (unbounded axis)", async () => {
    const onChange = await press("{End}", { max: undefined })
    expect(onChange).not.toHaveBeenCalled()
  })

  it("dedupe commit vs keyboard tail (§7): a controlled out-of-bounds value reconciles once via ArrowUp", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <Stepper
        incrementLabel={`${LABEL}, Increment`}
        decrementLabel={`${LABEL}, Decrement`}
        aria-label={LABEL}
        min={0}
        max={10}
        value={15}
        onChange={onChange}
      />,
    )
    screen.getByRole("spinbutton", { name: LABEL }).focus()
    await user.keyboard("{ArrowUp}")
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(10)
  })

  it("dedupe commit vs keyboard tail (§7): a controlled in-bounds value at max stays a no-op via ArrowUp", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <Stepper
        incrementLabel={`${LABEL}, Increment`}
        decrementLabel={`${LABEL}, Decrement`}
        aria-label={LABEL}
        min={0}
        max={10}
        value={10}
        onChange={onChange}
      />,
    )
    screen.getByRole("spinbutton", { name: LABEL }).focus()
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
    render(
      <Stepper
        incrementLabel={`${LABEL}, Increment`}
        decrementLabel={`${LABEL}, Decrement`}
        aria-label={LABEL}
        min={0}
        max={10}
        defaultValue={5}
        ref={ref}
      />,
    )
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(ref.current).toHaveAttribute("role", "spinbutton")
  })

  it("supports a callback ref", () => {
    let node: HTMLElement | null = null
    render(
      <Stepper
        incrementLabel={`${LABEL}, Increment`}
        decrementLabel={`${LABEL}, Decrement`}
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

  it("rejects a negative step — it coerces to the default 1 and does NOT reverse direction (§7)", () => {
    const onChange = vi.fn()
    render(labelled({ step: -5, defaultValue: 4, min: 0, max: 10, onChange }))
    fireEvent.click(screen.getByRole("button", { name: `${LABEL}, Increment` }))
    expect(onChange).toHaveBeenCalledWith(5) // + moves UP by the coerced step of 1, not down
    fireEvent.click(screen.getByRole("button", { name: `${LABEL}, Decrement` }))
    expect(onChange).toHaveBeenCalledWith(4) // − moves DOWN by 1 from the now-current 5
  })

  it("a NaN controlled value respects the no-op guard instead of defeating it (§7)", () => {
    const onChange = vi.fn()
    render(labelled({ value: Number.NaN, min: 0, max: 10, onChange }))
    // NaN coerces to the min (0) — a genuine at-min no-op.
    fireEvent.click(screen.getByRole("button", { name: `${LABEL}, Decrement` }))
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole("button", { name: `${LABEL}, Increment` }))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(1)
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
    render(
      <Stepper incrementLabel={`${LABEL}, Increment`} decrementLabel={`${LABEL}, Decrement`} aria-label={LABEL}>
        Quantity
      </Stepper>,
    )
    const label = screen.getByText("Quantity")
    expect(label).toHaveClass("lq-stepper-label")
    expect(label).toHaveClass("lq-text")
    expect(label).toHaveAttribute("data-variant", "body")
    expect(label).toHaveAttribute("data-color", "primary")
  })

  it("renders no label element when no children are given", () => {
    const { container } = render(
      <Stepper incrementLabel={`${LABEL}, Increment`} decrementLabel={`${LABEL}, Decrement`} aria-label={LABEL} />,
    )
    expect(container.querySelector(".lq-stepper-label")).toBeNull()
  })

  it("forwards labelProps to the internal Text (consumer override wins)", () => {
    render(
      <Stepper
        incrementLabel={`${LABEL}, Increment`}
        decrementLabel={`${LABEL}, Decrement`}
        aria-label={LABEL}
        labelProps={{ color: "secondary", weight: "medium" }}
      >
        Quantity
      </Stepper>,
    )
    const label = screen.getByText("Quantity")
    expect(label).toHaveAttribute("data-color", "secondary")
    expect(label).toHaveAttribute("data-weight", "medium")
  })

  it("does not double-wrap a consumer-supplied Text label (one .lq-text)", () => {
    render(
      <Stepper incrementLabel={`${LABEL}, Increment`} decrementLabel={`${LABEL}, Decrement`} aria-label={LABEL}>
        <Text variant="footnote">Own</Text>
      </Stepper>,
    )
    const label = screen.getByText("Own")
    expect(label).toHaveAttribute("data-variant", "footnote")
    expect(document.querySelectorAll(".lq-text")).toHaveLength(1)
  })
})

// ---------------------------------------------------------------------------
// 12. Type contracts (charter §4/§6) — compile-time, enforced by
//     `pnpm run typecheck` (tsc --noEmit). A `@ts-expect-error` line fails
//     typecheck if the guarded error stops occurring (the contract regressed).
// ---------------------------------------------------------------------------
describe("Stepper — type contracts", () => {
  it("value mode rejects onIncrement/onDecrement — mixing a value binding with callback props is a compile error (charter §6)", () => {
    const bad: StepperValueProps = {
      "aria-label": LABEL,
      value: 5,
      // @ts-expect-error — `onIncrement` is typed `never` on the value arm.
      onIncrement: () => {},
    }
    expect(bad).toBeDefined()
  })

  it("callback mode rejects a value binding — mixing callback props with `value` is a compile error (charter §6)", () => {
    const bad: StepperCallbackProps = {
      "aria-label": LABEL,
      onIncrement: () => {},
      // @ts-expect-error — `value` is typed `never` on the callback arm.
      value: 5,
    }
    expect(bad).toBeDefined()
  })

  it("ref narrows to HTMLDivElement — a ref typed for a different element is a compile error (charter §4)", () => {
    const bad: StepperValueProps = {
      "aria-label": LABEL,
      // @ts-expect-error — `ref` must target `HTMLDivElement`, not `HTMLSpanElement`.
      ref: createRef<HTMLSpanElement>(),
    }
    expect(bad).toBeDefined()
  })
})

// ---------------------------------------------------------------------------
// 13. Shared controlled/uncontrolled contract (§9 ten-case matrix) — proves
//     Stepper delegates the `value` triad to the shared useControllableState
//     machine through its real DOM surface (mode-switch warning, StrictMode,
//     SSR, same-value/disabled no-ops).
// ---------------------------------------------------------------------------
describeControlledStateContract<number>({
  componentName: "Stepper",
  propName: "value",
  initial: 5,
  other: 8,
  expectedRequest: 6, // ArrowUp increments by 1 from 5
  element: ({ value, defaultValue, onChange }) => (
    <Stepper
      incrementLabel={`${LABEL}, Increment`}
      decrementLabel={`${LABEL}, Decrement`}
      aria-label={LABEL}
      min={0}
      max={10}
      value={value}
      defaultValue={defaultValue}
      onChange={onChange}
    />
  ),
  readValue: () => Number(screen.getByRole("spinbutton", { name: LABEL }).getAttribute("aria-valuenow")),
  requestChange: () => fireEvent.keyDown(screen.getByRole("spinbutton", { name: LABEL }), { key: "ArrowUp" }),
  ssrMarker: (value) => `aria-valuenow="${value}"`,
  silentInteractions: [
    {
      name: "an increment pinned at the ceiling (same-value request)",
      element: (onChange) => (
        <Stepper
          incrementLabel={`${LABEL}, Increment`}
          decrementLabel={`${LABEL}, Decrement`}
          aria-label={LABEL}
          min={0}
          max={10}
          defaultValue={10}
          onChange={onChange}
        />
      ),
      interact: () => fireEvent.keyDown(screen.getByRole("spinbutton", { name: LABEL }), { key: "ArrowUp" }),
    },
    {
      name: "a disabled increment",
      element: (onChange) => (
        <Stepper
          incrementLabel={`${LABEL}, Increment`}
          decrementLabel={`${LABEL}, Decrement`}
          aria-label={LABEL}
          min={0}
          max={10}
          defaultValue={5}
          disabled
          onChange={onChange}
        />
      ),
      interact: () => fireEvent.click(screen.getByRole("button", { name: `${LABEL}, Increment` })),
    },
  ],
})

describe("P2 Stepper editing lifecycle", () => {
  it("balances an edit on unmount using the latest callback", () => {
    const first = vi.fn(),
      latest = vi.fn()
    const view = render(labelled({ defaultValue: 5, onEditingChanged: first }))
    const inc = screen.getByRole("button", { name: /Increment/ })
    fireEvent.pointerDown(inc, { pointerId: 1 })
    view.rerender(labelled({ defaultValue: 5, onEditingChanged: latest }))
    view.unmount()
    expect(first.mock.calls).toEqual([[true]])
    expect(latest.mock.calls).toEqual([[false]])
  })
  it("ends once on disable and ignores idle end edges", () => {
    const edit = vi.fn()
    const view = render(labelled({ defaultValue: 5, onEditingChanged: edit }))
    const inc = screen.getByRole("button", { name: /Increment/ })
    fireEvent.pointerUp(inc, { pointerId: 1 })
    expect(edit).not.toHaveBeenCalled()
    fireEvent.pointerDown(inc, { pointerId: 1 })
    view.rerender(labelled({ defaultValue: 5, disabled: true, onEditingChanged: edit }))
    fireEvent.pointerCancel(inc, { pointerId: 1 })
    expect(edit.mock.calls).toEqual([[true], [false]])
  })
})

describe("P2 approved interrupted Stepper press cancellation", () => {
  it.each([false, true])(
    "cancels a stale native click after disable/re-enable (callback=%s), then accepts a fresh press",
    (callback) => {
      const change = vi.fn(),
        edit = vi.fn()
      const props = callback ? { onIncrement: change } : { defaultValue: 5, onChange: change }
      const view = render(
        <Stepper
          incrementLabel={"Quantity, Increment"}
          decrementLabel={"Quantity, Decrement"}
          {...props}
          aria-label="Quantity"
          onEditingChanged={edit}
        />,
      )
      const increment = screen.getByRole("button", { name: "Quantity, Increment" })
      fireEvent.pointerDown(increment, { pointerId: 1 })
      view.rerender(
        <Stepper
          incrementLabel={"Quantity, Increment"}
          decrementLabel={"Quantity, Decrement"}
          {...props}
          aria-label="Quantity"
          disabled
          onEditingChanged={edit}
        />,
      )
      view.rerender(
        <Stepper
          incrementLabel={"Quantity, Increment"}
          decrementLabel={"Quantity, Decrement"}
          {...props}
          aria-label="Quantity"
          onEditingChanged={edit}
        />,
      )
      fireEvent.pointerUp(increment, { pointerId: 1 })
      const interruptedClick = createEvent.click(increment, { detail: 1 })
      Object.defineProperty(interruptedClick, "pointerId", { value: 1 })
      fireEvent(increment, interruptedClick)
      expect(change).not.toHaveBeenCalled()
      expect(edit.mock.calls).toEqual([[true], [false]])
      fireEvent.pointerDown(increment, { pointerId: 1 })
      fireEvent.pointerUp(increment, { pointerId: 1 })
      fireEvent.click(increment, { detail: 1 })
      expect(change).toHaveBeenCalledTimes(1)
      expect(edit.mock.calls).toEqual([[true], [false], [true], [false]])
    },
  )
  it.each([false, true])(
    "preserves keyboard activation while an interrupted pointer remains held (callback=%s)",
    async (callback) => {
      const user = userEvent.setup(),
        change = vi.fn()
      const props = callback ? { onIncrement: change } : { defaultValue: 5, onChange: change }
      const view = render(
        <Stepper
          incrementLabel={"Quantity, Increment"}
          decrementLabel={"Quantity, Decrement"}
          {...props}
          aria-label="Quantity"
        />,
      )
      const increment = screen.getByRole("button", { name: "Quantity, Increment" })
      fireEvent.pointerDown(increment, { pointerId: 1 })
      view.rerender(
        <Stepper
          incrementLabel={"Quantity, Increment"}
          decrementLabel={"Quantity, Decrement"}
          {...props}
          aria-label="Quantity"
          disabled
        />,
      )
      view.rerender(
        <Stepper
          incrementLabel={"Quantity, Increment"}
          decrementLabel={"Quantity, Decrement"}
          {...props}
          aria-label="Quantity"
        />,
      )
      increment.focus()
      await user.keyboard("{Enter}")
      expect(change).toHaveBeenCalledTimes(1)
      fireEvent.pointerUp(increment, { pointerId: 1 })
      fireEvent.click(increment, { detail: 1 })
      expect(change).toHaveBeenCalledTimes(1)
    },
  )
})

describe("P3 finite Stepper overflow", () => {
  it.each([
    [1e308, "ArrowUp"],
    [-1e308, "ArrowDown"],
    [1e308, "PageUp"],
    [-1e308, "PageDown"],
  ])("keeps an unbounded overflow request at %s for %s", (value, key) => {
    const change = vi.fn()
    render(
      <Stepper
        incrementLabel={"Extreme, Increment"}
        decrementLabel={"Extreme, Decrement"}
        aria-label="Extreme"
        defaultValue={value as number}
        step={1e308}
        onChange={change}
      />,
    )
    const stepper = screen.getByRole("spinbutton", { name: "Extreme" })
    fireEvent.keyDown(stepper, { key })
    expect(change).not.toHaveBeenCalled()
    expect(Number(stepper.getAttribute("aria-valuenow"))).toBe(value)
  })
  it.each([
    [0, 1.5e308, 1e308, "PageUp", 1.5e308],
    [-1.5e308, 0, -1e308, "PageDown", -1.5e308],
  ])("saturates overflow toward the finite directional bound", (min, max, value, key, expected) => {
    const change = vi.fn()
    render(
      <Stepper
        incrementLabel={"Extreme, Increment"}
        decrementLabel={"Extreme, Decrement"}
        aria-label="Extreme"
        min={min as number}
        max={max as number}
        defaultValue={value as number}
        step={1e308}
        onChange={change}
      />,
    )
    fireEvent.keyDown(screen.getByRole("spinbutton", { name: "Extreme" }), { key })
    expect(change).toHaveBeenCalledExactlyOnceWith(expected)
  })
})

describe("Stepper localized action labels", () => {
  it.each([false, true])("localizes both naming paths (callback=%s)", (callback) => {
    const increment = vi.fn()
    const decrement = vi.fn()
    const mode = callback
      ? { onIncrement: increment, onDecrement: decrement }
      : { defaultValue: 3, onChange: increment }
    const view = render(
      <Stepper {...mode} aria-label="Quantité" incrementLabel="Augmenter" decrementLabel="Diminuer" />,
    )
    fireEvent.click(screen.getByRole("button", { name: "Augmenter" }))
    expect(increment).toHaveBeenCalledTimes(1)
    if (!callback) expect(increment).toHaveBeenLastCalledWith(4)
    fireEvent.click(screen.getByRole("button", { name: "Diminuer" }))
    if (callback) expect(decrement).toHaveBeenCalledTimes(1)
    else expect(increment).toHaveBeenLastCalledWith(3)

    view.rerender(
      <>
        <span id="quantity-label">عدد النسخ</span>
        <Stepper {...mode} aria-labelledby="quantity-label" incrementLabel="زيادة" decrementLabel="تقليل" />
      </>,
    )
    expect(screen.getByRole("button", { name: "زيادة" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "تقليل" })).toBeInTheDocument()
  })

  it.each([undefined, "", "   "])("rejects missing or blank action text (%s)", (label) => {
    // @ts-expect-error Invalid JavaScript callers are checked at runtime too.
    expect(() => render(<Stepper aria-label="Quantity" incrementLabel={label} decrementLabel={label} />)).toThrow(
      /Stepper.incrementLabel/,
    )
  })

  it("preserves root aria-labelledby precedence without changing complete action names", () => {
    render(
      <>
        <span id="external-name">Guests</span>
        <Stepper
          aria-labelledby="external-name"
          aria-label="Quantity"
          incrementLabel="Augmenter"
          decrementLabel="Diminuer"
        />
      </>,
    )
    expect(screen.getByRole("spinbutton", { name: "Guests" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Augmenter" })).not.toHaveAttribute("aria-labelledby")
  })

  it("updates action names on rerender without replacing the root", () => {
    const view = render(
      <Stepper
        incrementLabel={"Quantity, Increment"}
        decrementLabel={"Quantity, Decrement"}
        aria-label="Quantity"
        defaultValue={3}
      />,
    )
    const root = screen.getByRole("spinbutton", { name: "Quantity" })
    root.focus()
    view.rerender(<Stepper aria-label="Quantity" defaultValue={3} incrementLabel="زيادة" decrementLabel="تقليل" />)
    expect(screen.getByRole("spinbutton", { name: "Quantity" })).toBe(root)
    expect(root).toHaveFocus()
    expect(screen.getByRole("button", { name: "زيادة" })).toBeInTheDocument()
    expect(root).toHaveAttribute("aria-valuenow", "3")
  })

  it("preserves bounds and disabled suppression with localized names", () => {
    const change = vi.fn()
    const view = render(
      <Stepper
        aria-label="Quantité"
        defaultValue={1}
        min={0}
        max={1}
        incrementLabel="Plus"
        decrementLabel="Moins"
        onChange={change}
      />,
    )
    expect(screen.getByRole("button", { name: "Plus" })).toHaveAttribute("aria-disabled", "true")
    fireEvent.click(screen.getByRole("button", { name: "Plus" }))
    expect(change).not.toHaveBeenCalled()
    view.rerender(
      <Stepper aria-label="Quantité" disabled incrementLabel="Plus" decrementLabel="Moins" onChange={change} />,
    )
    fireEvent.click(screen.getByRole("button", { name: "Moins" }))
    expect(change).not.toHaveBeenCalled()
  })

  it("accepts only string action names in both public modes", () => {
    const value: StepperValueProps = { value: 2, incrementLabel: "Plus", decrementLabel: "Moins" }
    const callback: StepperCallbackProps = { onIncrement: () => {}, incrementLabel: "Plus", decrementLabel: "Moins" }
    // @ts-expect-error action names are strings, never rendered React nodes
    const element: StepperValueProps = { incrementLabel: <span>Plus</span> }
    // @ts-expect-error action names are not render callbacks
    const fn: StepperCallbackProps = { onIncrement: () => {}, decrementLabel: () => "Moins" }
    // @ts-expect-error action names reject numeric React nodes
    const number: StepperValueProps = { incrementLabel: 1 }
    // @ts-expect-error action names reject objects
    const object: StepperCallbackProps = { onDecrement: () => {}, decrementLabel: { text: "Moins" } }
    expect([value, callback, element, fn, number, object]).toHaveLength(6)
  })
})
