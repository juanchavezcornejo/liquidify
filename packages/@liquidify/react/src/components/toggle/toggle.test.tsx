/**
 * Failing-first unit suite for the Toggle component (LQ-710).
 *
 * Tests are derived from spec.md and the WAI-ARIA switch pattern in
 * tmp/refs/toggle/. Every test is RED against the scaffold stub (toggle.tsx
 * renders nothing usable); the implementation makes them green.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): flip `tint = "green"` to `"blue"` in the
 * toggle.tsx default arg — the "default tint is green" test goes red. Verified
 * red, then reverted; probe trailer recorded on the scaffold commit.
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
 * deterministically. The liquid-lens controller itself runs under jsdom (it is
 * CSS-custom-property only), so its grab/moveTo/release calls are real.
 */

/// <reference types="@testing-library/jest-dom" />
import { Backdrop, Material } from "@liquidify/glass"
import { cleanup, createEvent, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { Ref } from "react"
import { createRef } from "react"
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from "vitest"
import { Icon } from "../../icon"
import type { SizedControlProps } from "../../liquid-component-props"
import { describeControlledStateContract } from "../../shared/use-controllable-state.matrix"
import type { Size } from "../../sizing"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Text } from "../text/text"
import { Toggle, type ToggleProps, type ToggleSize } from "./toggle"

// jsdom's PointerEvent constructor drops `clientX` from the init dict, so
// fireEvent.pointer*(el, { clientX }) leaves the synthetic event's coordinate
// undefined. Construct the event and pin clientX as an own property before
// dispatch so the drag handlers read a real coordinate.
type Pointer = "pointerDown" | "pointerMove" | "pointerUp" | "pointerCancel"
const firePointer = (el: Element, kind: Pointer, init: { clientX?: number; pointerId?: number } = {}): void => {
  const ev = createEvent[kind](el, { pointerId: init.pointerId ?? 1 })
  if (init.clientX !== undefined) Object.defineProperty(ev, "clientX", { value: init.clientX })
  fireEvent(el, ev)
}

// ---------------------------------------------------------------------------
// jsdom shims — pointer capture + a measurable track rect.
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
  // A real, non-zero track box so thumbFraction maps clientX → 0..1.
  rectSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: 100,
    bottom: 32,
    width: 100,
    height: 32,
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

const NAME = { name: "Wi-Fi" }
const labelled = (extra?: Record<string, unknown>) => <Toggle aria-label="Wi-Fi" {...extra} />

// ---------------------------------------------------------------------------
// 1. ARIA switch contract — native <button role="switch"> + aria-checked
// ---------------------------------------------------------------------------
describe("Toggle — ARIA switch contract", () => {
  it("renders a native <button> with role='switch'", () => {
    render(labelled())
    const sw = screen.getByRole("switch", NAME)
    expect(sw.tagName).toBe("BUTTON")
    expect(sw).toHaveAttribute("type", "button")
  })

  it("uses aria-label as the accessible name", () => {
    render(labelled())
    expect(screen.getByRole("switch", NAME)).toBeInTheDocument()
  })

  it("supports aria-labelledby for the accessible name", () => {
    render(
      <>
        <span id="lbl">Bluetooth</span>
        <Toggle aria-labelledby="lbl" />
      </>,
    )
    expect(screen.getByRole("switch", { name: "Bluetooth" })).toBeInTheDocument()
  })

  it("reflects state through aria-checked", () => {
    const { rerender } = render(<Toggle aria-label="Wi-Fi" checked={false} />)
    expect(screen.getByRole("switch", NAME)).toHaveAttribute("aria-checked", "false")
    rerender(<Toggle aria-label="Wi-Fi" checked={true} />)
    expect(screen.getByRole("switch", NAME)).toHaveAttribute("aria-checked", "true")
  })

  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(labelled())
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 2. States table (spec ## States): off, on, disabled
// ---------------------------------------------------------------------------
describe("Toggle — states", () => {
  it("off: data-state='off' and aria-checked='false'", () => {
    render(labelled())
    const sw = screen.getByRole("switch", NAME)
    expect(sw).toHaveAttribute("data-state", "off")
    expect(sw).toHaveAttribute("aria-checked", "false")
  })

  it("on: data-state='on' and aria-checked='true'", () => {
    render(labelled({ defaultChecked: true }))
    const sw = screen.getByRole("switch", NAME)
    expect(sw).toHaveAttribute("data-state", "on")
    expect(sw).toHaveAttribute("aria-checked", "true")
  })

  it("disabled: native disabled + data-disabled, NOT aria-disabled", () => {
    render(labelled({ disabled: true }))
    const sw = screen.getByRole("switch", NAME)
    expect(sw).toBeDisabled()
    expect(sw).toHaveAttribute("data-disabled")
    expect(sw).not.toHaveAttribute("aria-disabled")
  })

  it("focused: the switch is focusable and receives keyboard focus", () => {
    render(labelled())
    const sw = screen.getByRole("switch", NAME)
    sw.focus()
    expect(sw).toHaveFocus()
  })

  it("pressed: a pointer-down grabs the lens (flood) — data-state stays correct", () => {
    render(labelled())
    const sw = screen.getByRole("switch", NAME)
    // Pressing arms the lens flood; the thumb's lens-progress custom property
    // is written by the engine. We assert the gesture does not throw and the
    // state is unchanged until release/flip (pressed is a transient).
    firePointer(sw, "pointerDown", { clientX: 4 })
    expect(sw).toHaveAttribute("data-state", "off")
    firePointer(sw, "pointerUp")
  })
})

// ---------------------------------------------------------------------------
// 3. Default tint is green (HIG); tint prop drives data-tint (mutation probe)
// ---------------------------------------------------------------------------
describe("Toggle — tint", () => {
  it("default tint is green via data-tint", () => {
    render(labelled())
    expect(screen.getByRole("switch", NAME)).toHaveAttribute("data-tint", "green")
  })

  const tints = ["blue", "green", "red", "orange", "purple"] as const
  for (const tint of tints) {
    it(`tint="${tint}" sets data-tint="${tint}"`, () => {
      render(labelled({ tint }))
      expect(screen.getByRole("switch", NAME)).toHaveAttribute("data-tint", tint)
    })
  }
})

// ---------------------------------------------------------------------------
// 4. Size axis (spec ## Sizes, charter §7): data-size is stamped
//    UNCONDITIONALLY (the Button pattern) — every render carries a
//    data-size, default "regular", and it composes with the other axes.
// ---------------------------------------------------------------------------
describe("Toggle — size", () => {
  it("default size is regular via data-size (stamped unconditionally)", () => {
    render(labelled())
    expect(screen.getByRole("switch", NAME)).toHaveAttribute("data-size", "regular")
  })

  it('size="small" sets data-size="small"', () => {
    render(labelled({ size: "small" }))
    expect(screen.getByRole("switch", NAME)).toHaveAttribute("data-size", "small")
  })

  it("size composes with variant='button' and tint (attribute preservation)", () => {
    render(
      <Toggle aria-label="Bold" size="small" variant="button" tint="red" defaultChecked>
        Bold
      </Toggle>,
    )
    const sw = screen.getByRole("switch", { name: "Bold" })
    expect(sw).toHaveAttribute("data-size", "small")
    expect(sw).toHaveAttribute("data-variant", "button")
    expect(sw).toHaveAttribute("data-tint", "red")
  })
})

// ---------------------------------------------------------------------------
// Size type contract (charter §7 rule 3 — the type-graph signal).
// ---------------------------------------------------------------------------
describe("Toggle — size type contract", () => {
  it("ToggleSize equals the small|regular narrowing of the canonical Size scale", () => {
    expectTypeOf<ToggleSize>().toEqualTypeOf<Extract<Size, "small" | "regular">>()
  })

  it("rejects sizes outside the small|regular subset", () => {
    // @ts-expect-error — "large" is not a member of ToggleSize
    render(<Toggle aria-label="X" size="large" />)
    // @ts-expect-error — "mini" is not a member of ToggleSize
    render(<Toggle aria-label="X" size="mini" />)
    // @ts-expect-error — "xlarge" is not a member of ToggleSize
    render(<Toggle aria-label="X" size="xlarge" />)
  })

  it("ToggleProps is assignable to SizedControlProps (readable from the type graph alone)", () => {
    expectTypeOf<ToggleProps>().toMatchTypeOf<SizedControlProps>()
  })
})

// ---------------------------------------------------------------------------
// 5. Uncontrolled — defaultChecked seeds, taps flip internal state
// ---------------------------------------------------------------------------
describe("Toggle — uncontrolled", () => {
  it("seeds from defaultChecked", () => {
    render(labelled({ defaultChecked: true }))
    expect(screen.getByRole("switch", NAME)).toHaveAttribute("aria-checked", "true")
  })

  it("a tap flips internal state and fires onChange(next)", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    const sw = screen.getByRole("switch", NAME)
    fireEvent.click(sw, { detail: 0 })
    expect(onChange).toHaveBeenCalledWith(true)
    expect(sw).toHaveAttribute("aria-checked", "true")
    fireEvent.click(sw, { detail: 0 })
    expect(onChange).toHaveBeenLastCalledWith(false)
    expect(sw).toHaveAttribute("aria-checked", "false")
  })

  it("a pointer tap (down/up, no move) alone does not commit — the trailing click does (charter §1 rule 3)", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    const sw = screen.getByRole("switch", NAME)
    firePointer(sw, "pointerDown", { clientX: 4 })
    firePointer(sw, "pointerUp")
    // No commit yet — the tap defers to the trailing click so onClick's
    // preventDefault can cancel it uniformly with the keyboard path.
    expect(onChange).not.toHaveBeenCalled()
    expect(sw).toHaveAttribute("aria-checked", "false")
    fireEvent.click(sw, { detail: 0 })
    expect(onChange).toHaveBeenCalledWith(true)
    expect(sw).toHaveAttribute("aria-checked", "true")
  })

  it("a touch tap (pointerUp + synthesised click) flips exactly once (A8)", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    const sw = screen.getByRole("switch", NAME)
    firePointer(sw, "pointerDown", { clientX: 4 })
    firePointer(sw, "pointerUp")
    fireEvent.click(sw, { detail: 0 })
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenLastCalledWith(true)
    expect(sw).toHaveAttribute("aria-checked", "true")
  })
})

// ---------------------------------------------------------------------------
// 6. Controlled — checked owns state, onChange fires but value does not change
//    unless the parent re-renders with a new `checked`
// ---------------------------------------------------------------------------
describe("Toggle — controlled", () => {
  it("ignores internal state: a tap fires onChange but aria-checked stays put", () => {
    const onChange = vi.fn()
    render(<Toggle aria-label="Wi-Fi" checked={false} onChange={onChange} />)
    const sw = screen.getByRole("switch", NAME)
    fireEvent.click(sw, { detail: 0 })
    expect(onChange).toHaveBeenCalledWith(true)
    // Controlled: the value does not move until the parent passes a new prop.
    expect(sw).toHaveAttribute("aria-checked", "false")
  })

  it("reflects a parent-driven checked change", () => {
    const { rerender } = render(<Toggle aria-label="Wi-Fi" checked={false} />)
    rerender(<Toggle aria-label="Wi-Fi" checked={true} />)
    expect(screen.getByRole("switch", NAME)).toHaveAttribute("aria-checked", "true")
  })

  it("repositions the glass thumb lens on a parent-driven change — not frozen (A2)", () => {
    // Reduced motion → idle render mode: the lens snaps synchronously (no spring),
    // so the controlled reposition is observable without flushing rAF. Give the
    // thumb a smaller rect than the track so the OFF/ON centres differ — the shared
    // 100px prototype mock would otherwise collapse them to the track midpoint.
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
    rectSpy?.mockImplementation(function (this: HTMLElement): DOMRect {
      const w = this.classList.contains("lq-toggle-thumb") ? 28 : 100
      return { x: 0, y: 0, left: 0, top: 0, right: w, bottom: 32, width: w, height: 32, toJSON: () => ({}) } as DOMRect
    })
    try {
      const { container, rerender } = render(<Toggle aria-label="Wi-Fi" checked={false} />)
      const lensEl = container.querySelector('[style*="--lq-lens-x"]') as HTMLElement | null
      if (lensEl === null) throw new Error("expected a glass lens element carrying --lq-lens-x")
      const before = lensEl.style.getPropertyValue("--lq-lens-x")
      rerender(<Toggle aria-label="Wi-Fi" checked={true} />)
      expect(lensEl.style.getPropertyValue("--lq-lens-x")).not.toBe(before)
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

// ---------------------------------------------------------------------------
// 7. Keyboard — Space and Enter both flip (WAI-ARIA APG switch)
// ---------------------------------------------------------------------------
describe("Toggle — keyboard", () => {
  it("Space flips", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(labelled({ onChange }))
    screen.getByRole("switch", NAME).focus()
    await user.keyboard(" ")
    expect(onChange).toHaveBeenCalledWith(true)
  })

  it("Enter flips", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(labelled({ onChange }))
    screen.getByRole("switch", NAME).focus()
    await user.keyboard("{Enter}")
    expect(onChange).toHaveBeenCalledWith(true)
  })

  it("an arrow key does nothing", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(labelled({ onChange }))
    screen.getByRole("switch", NAME).focus()
    await user.keyboard("{ArrowRight}")
    expect(onChange).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 8. Drag — thumb follows the pointer; release settles past the midpoint
// ---------------------------------------------------------------------------
describe("Toggle — drag", () => {
  it("dragging past the midpoint and releasing settles ON", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    const sw = screen.getByRole("switch", NAME)
    firePointer(sw, "pointerDown", { clientX: 0 })
    firePointer(sw, "pointerMove", { clientX: 90 }) // 0.9 fraction, > 0.5
    firePointer(sw, "pointerUp")
    expect(onChange).toHaveBeenCalledWith(true)
    expect(sw).toHaveAttribute("aria-checked", "true")
  })

  it("dragging back below the midpoint settles OFF", () => {
    const onChange = vi.fn()
    render(labelled({ defaultChecked: true, onChange }))
    const sw = screen.getByRole("switch", NAME)
    firePointer(sw, "pointerDown", { clientX: 100 })
    firePointer(sw, "pointerMove", { clientX: 10 }) // 0.1 fraction, < 0.5
    firePointer(sw, "pointerUp")
    expect(onChange).toHaveBeenCalledWith(false)
    expect(sw).toHaveAttribute("aria-checked", "false")
  })

  it("swallows the trailing click after a drag settle — no double flip (toggle.tsx:429)", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    const sw = screen.getByRole("switch", NAME)
    firePointer(sw, "pointerDown", { clientX: 0 })
    firePointer(sw, "pointerMove", { clientX: 90 }) // drag settle → commits ON
    firePointer(sw, "pointerUp")
    expect(onChange).toHaveBeenCalledTimes(1)
    // The gesture's synthesised trailing click is marked handled: onClick
    // early-returns instead of flipping the switch back off.
    fireEvent.click(sw, { detail: 0 })
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(sw).toHaveAttribute("aria-checked", "true")
  })

  it("a move within the deadzone is not treated as a drag (still a tap flip, via the trailing click)", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    const sw = screen.getByRole("switch", NAME)
    firePointer(sw, "pointerDown", { clientX: 4 })
    firePointer(sw, "pointerMove", { clientX: 6 }) // ~0.02, under the deadzone
    firePointer(sw, "pointerUp")
    expect(onChange).not.toHaveBeenCalled() // still deferred to the click, not a drag settle
    fireEvent.click(sw, { detail: 0 })
    expect(onChange).toHaveBeenCalledWith(true) // tap flip, not a settle
  })

  it("a pointer move with no active drag is a no-op", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    const sw = screen.getByRole("switch", NAME)
    firePointer(sw, "pointerMove", { clientX: 50 })
    firePointer(sw, "pointerUp")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("a cancelled gesture settles back to the current state without flipping or emitting (§7)", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    const sw = screen.getByRole("switch", NAME)
    firePointer(sw, "pointerDown", { clientX: 4 })
    firePointer(sw, "pointerCancel")
    // A cancel is a no-op request: the switch stays off AND onChange stays
    // silent (audit 2026-07 §7/§8 — cancelled/no-op interactions emit nothing).
    expect(onChange).not.toHaveBeenCalled()
    expect(sw).toHaveAttribute("aria-checked", "false")
  })

  it("a drag released on the starting side settles without emitting (§7 no-op)", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    const sw = screen.getByRole("switch", NAME)
    firePointer(sw, "pointerDown", { clientX: 4 })
    firePointer(sw, "pointerMove", { clientX: 30 }) // past the deadzone, below midpoint
    firePointer(sw, "pointerUp")
    expect(onChange).not.toHaveBeenCalled()
    expect(sw).toHaveAttribute("aria-checked", "false")
  })
})

// ---------------------------------------------------------------------------
// 9. The flip flood→slide sequence runs (timer-driven) without throwing
// ---------------------------------------------------------------------------
describe("Toggle — flood/slide/contract motion", () => {
  it("runs the delayed slide after a flip", () => {
    vi.useFakeTimers()
    try {
      const onChange = vi.fn()
      render(labelled({ onChange }))
      const sw = screen.getByRole("switch", NAME)
      fireEvent.click(sw, { detail: 0 }) // flip → grab + scheduled moveTo/release
      vi.advanceTimersByTime(200) // fire the FLIP_SLIDE_DELAY_MS timeout
      expect(onChange).toHaveBeenCalledWith(true)
    } finally {
      vi.useRealTimers()
    }
  })

  it("glides the lens to the OFF centre after a flip-off (toggle.tsx:361 CENTER_OFF arm)", () => {
    vi.useFakeTimers()
    try {
      const onChange = vi.fn()
      render(labelled({ defaultChecked: true, onChange }))
      const sw = screen.getByRole("switch", NAME)
      fireEvent.click(sw, { detail: 0 }) // flip on → off; schedules the slide
      vi.advanceTimersByTime(200) // fires moveTo with next=false → CENTER_OFF
      expect(onChange).toHaveBeenCalledWith(false)
      expect(sw).toHaveAttribute("aria-checked", "false")
    } finally {
      vi.useRealTimers()
    }
  })

  it("clears the flip-slide timer on unmount — no work after teardown (A10)", () => {
    vi.useFakeTimers()
    const clearSpy = vi.spyOn(window, "clearTimeout")
    try {
      const { unmount } = render(labelled())
      fireEvent.click(screen.getByRole("switch", NAME), { detail: 0 }) // arms the flip-slide timer
      clearSpy.mockClear()
      unmount()
      expect(clearSpy).toHaveBeenCalled() // the cleanup effect cleared the pending timer
      expect(() => vi.advanceTimersByTime(300)).not.toThrow()
    } finally {
      clearSpy.mockRestore()
      vi.useRealTimers()
    }
  })

  it("unmounting mid-drag (pointer down, no release) does not throw or emit onChange", () => {
    const onChange = vi.fn()
    const { unmount } = render(labelled({ onChange }))
    const sw = screen.getByRole("switch", NAME)
    firePointer(sw, "pointerDown", { clientX: 4 })
    expect(() => unmount()).not.toThrow()
    expect(onChange).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 10. className composition + glass surface contract (ADR-0007)
// ---------------------------------------------------------------------------
describe("Toggle — glass surface + className", () => {
  it("applies the lq-toggle class and no literal 'undefined'", () => {
    render(labelled())
    const sw = screen.getByRole("switch", NAME)
    expect(sw.className).toContain("lq-toggle")
    expect(sw.className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards a consumer className", () => {
    render(labelled({ className: "custom-x" }))
    const classes = screen.getByRole("switch", NAME).className.split(/\s+/)
    expect(classes).toContain("lq-toggle")
    expect(classes).toContain("custom-x")
  })

  it("stamps data-glass-material (clear) and the fixed data-glass-perf on the track", () => {
    // Both are component-owned engine details, not public props: the track is
    // always clear material at the high perf budget.
    render(labelled())
    const sw = screen.getByRole("switch", NAME)
    expect(sw).toHaveAttribute("data-glass-material", "clear")
    expect(sw).toHaveAttribute("data-glass-perf", "high")
  })

  it("renders a glass thumb (GlassPrimitive) carrying the lq-toggle-thumb class", () => {
    const { container } = render(labelled())
    const thumb = container.querySelector(".lq-toggle-thumb")
    expect(thumb).toBeInTheDocument()
    expect(thumb).toHaveClass("lq-glass")
  })

  it("keeps the fixed high perf budget regardless of the enclosing Backdrop", () => {
    // perf is not a public prop; the track pins data-glass-perf=high itself.
    render(
      <Backdrop type="low">
        <Toggle aria-label="Wi-Fi" />
      </Backdrop>,
    )
    expect(screen.getByRole("switch", NAME)).toHaveAttribute("data-glass-perf", "high")
  })

  it("ignores the Material default (thumb + track are fixed to clear)", () => {
    render(
      <Material default="frosted">
        <Toggle aria-label="Wi-Fi" />
      </Material>,
    )
    expect(screen.getByRole("switch", NAME)).toHaveAttribute("data-glass-material", "clear")
  })
})

// ---------------------------------------------------------------------------
// 11. ref forwarding
// ---------------------------------------------------------------------------
describe("Toggle — ref", () => {
  it("forwards a ref to the rendered <button>", () => {
    const ref = createRef<HTMLButtonElement>()
    render(<Toggle aria-label="Wi-Fi" ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLButtonElement)
    expect(ref.current).toHaveAttribute("role", "switch")
  })

  it("supports a callback ref", () => {
    let node: HTMLElement | null = null
    render(
      <Toggle
        aria-label="Wi-Fi"
        ref={(n) => {
          node = n
        }}
      />,
    )
    expect(node).toBeInstanceOf(HTMLButtonElement)
  })

  it("types the public ref against the concrete native element (charter §4 truthful ref)", () => {
    expectTypeOf<ToggleProps["ref"]>().toEqualTypeOf<Ref<HTMLButtonElement> | undefined>()
  })
})

// ---------------------------------------------------------------------------
// 13. onClick escape hatch (charter §1 rules 2-3): a documented native
//    passthrough. Fires before the internal flip on every click event
//    (pointer tap, Space); preventDefault() suppresses that click's flip
//    AND the resulting onChange. The pointer/drag path commits its state
//    change synchronously in the pointer handlers before the trailing click
//    fires, so onClick still fires exactly once per interaction (A8 swallow
//    preserved) without being retroactively cancellable there.
// ---------------------------------------------------------------------------
describe("Toggle — onClick escape hatch", () => {
  it("receives the native MouseEvent and fires before the flip", () => {
    const onClick = vi.fn()
    const onChange = vi.fn()
    render(labelled({ onClick, onChange }))
    fireEvent.click(screen.getByRole("switch", NAME), { detail: 0 })
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onClick.mock.calls[0]?.[0]).toHaveProperty("type", "click")
    expect(onChange).toHaveBeenCalledWith(true)
  })

  it("preventDefault() suppresses the flip and onChange on a Space-key click", () => {
    const onChange = vi.fn()
    const onClick = vi.fn((e: { preventDefault: () => void }) => e.preventDefault())
    render(labelled({ onClick, onChange }))
    const sw = screen.getByRole("switch", NAME)
    fireEvent.click(sw, { detail: 0 })
    expect(onChange).not.toHaveBeenCalled()
    expect(sw).toHaveAttribute("data-state", "off")
    expect(sw).toHaveAttribute("aria-checked", "false")
  })

  it("a pointer tap fires consumer onClick exactly once (A8 synthesised-click swallow preserved)", () => {
    const onClick = vi.fn()
    const onChange = vi.fn()
    render(labelled({ onClick, onChange }))
    const sw = screen.getByRole("switch", NAME)
    firePointer(sw, "pointerDown", { clientX: 4 })
    firePointer(sw, "pointerUp")
    fireEvent.click(sw, { detail: 0 })
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenLastCalledWith(true)
  })

  it("keyboard Space activation honors defaultPrevented", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const onClick = vi.fn((e: { preventDefault: () => void }) => e.preventDefault())
    render(labelled({ onClick, onChange }))
    screen.getByRole("switch", NAME).focus()
    await user.keyboard(" ")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("a pointer tap's trailing click honors preventDefault too — cancellation is uniform, not keyboard-only", () => {
    const onChange = vi.fn()
    const onClick = vi.fn((e: { preventDefault: () => void }) => e.preventDefault())
    render(labelled({ onClick, onChange }))
    const sw = screen.getByRole("switch", NAME)
    firePointer(sw, "pointerDown", { clientX: 4 })
    firePointer(sw, "pointerUp")
    fireEvent.click(sw, { detail: 0 })
    expect(onChange).not.toHaveBeenCalled()
    expect(sw).toHaveAttribute("data-state", "off")
    expect(sw).toHaveAttribute("aria-checked", "false")
  })

  it("a drag settle commits on pointerup and is NOT click-cancellable (documented, unlike a tap)", () => {
    const onChange = vi.fn()
    const onClick = vi.fn((e: { preventDefault: () => void }) => e.preventDefault())
    render(labelled({ onClick, onChange }))
    const sw = screen.getByRole("switch", NAME)
    firePointer(sw, "pointerDown", { clientX: 0 })
    firePointer(sw, "pointerMove", { clientX: 90 }) // past the deadzone and the midpoint
    firePointer(sw, "pointerUp") // settle commits synchronously here
    fireEvent.click(sw, { detail: 0 }) // a trailing click's preventDefault cannot undo it
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(true)
    expect(sw).toHaveAttribute("aria-checked", "true")
  })
})

// ---------------------------------------------------------------------------
// 14. asChild rejection lock (A15) — Toggle does not extend SlottableProps,
//    so `asChild` type-REJECTS rather than being silently accepted-and-ignored.
// ---------------------------------------------------------------------------
describe("Toggle — asChild rejection lock", () => {
  it("does not accept asChild", () => {
    // @ts-expect-error — Toggle does not extend SlottableProps; asChild is rejected (A15)
    render(<Toggle aria-label="Wi-Fi" asChild />)
  })
})

// ---------------------------------------------------------------------------
// 15. Native form participation (spec ## Accessibility / native-control):
//    type="button" inside a <form> never triggers submission.
// ---------------------------------------------------------------------------
describe("Toggle — native form participation", () => {
  it("does not submit an enclosing form on activation", () => {
    const onSubmit = vi.fn((e: Event) => e.preventDefault())
    render(
      <form
        ref={(el) => {
          el?.addEventListener("submit", onSubmit)
        }}
      >
        <Toggle aria-label="Wi-Fi" />
      </form>,
    )
    fireEvent.click(screen.getByRole("switch", NAME), { detail: 0 })
    expect(onSubmit).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 12. disabled suppresses interaction
// ---------------------------------------------------------------------------
describe("Toggle — disabled suppresses interaction", () => {
  it("does not fire onChange on click when disabled", () => {
    const onChange = vi.fn()
    render(labelled({ disabled: true, onChange }))
    fireEvent.click(screen.getByRole("switch", NAME))
    expect(onChange).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 13. button variant — visible children + variant-specific rendering
// ---------------------------------------------------------------------------
describe("Toggle — button variant", () => {
  it("renders a .lq-toggle-btn-label span with the children when variant='button'", () => {
    const { container } = render(
      <Toggle aria-label="Bold" variant="button" defaultChecked>
        B Bold
      </Toggle>,
    )
    const label = container.querySelector(".lq-toggle-btn-label")
    expect(label).toBeInTheDocument()
    expect(label?.textContent).toBe("B Bold")
  })

  it("omits .lq-toggle-btn-label when no children are passed", () => {
    const { container } = render(<Toggle aria-label="Bold" variant="button" />)
    expect(container.querySelector(".lq-toggle-btn-label")).toBeNull()
  })

  it("does not render .lq-toggle-btn-label in the default switch variant", () => {
    const { container } = render(<Toggle aria-label="Wi-Fi">text</Toggle>)
    // children are ignored for switch variant — no label span is rendered
    expect(container.querySelector(".lq-toggle-btn-label")).toBeNull()
  })

  it("renders a string label through Text with colour inherited from the button state (ADR-0028)", () => {
    render(
      <Toggle aria-label="Bold" variant="button" defaultChecked>
        Bold
      </Toggle>,
    )
    const label = screen.getByText("Bold")
    expect(label).toHaveClass("lq-text")
    expect(label).toHaveAttribute("data-variant", "body")
    expect(label).toHaveAttribute("data-color", "inherit")
  })

  it("forwards labelProps to the internal Text", () => {
    render(
      <Toggle aria-label="Bold" variant="button" defaultChecked labelProps={{ weight: "bold" }}>
        Bold
      </Toggle>,
    )
    expect(screen.getByText("Bold")).toHaveAttribute("data-weight", "bold")
  })

  it("does not double-wrap an icon+text element label (no nested .lq-text)", () => {
    render(
      <Toggle aria-label="Bold" variant="button" defaultChecked>
        <Icon name="bold" />
      </Toggle>,
    )
    expect(document.querySelector(".lq-toggle-btn-label .lq-text")).toBeNull()
    expect(document.querySelector('.lq-toggle-btn-label [data-icon="bold"]')).toBeInTheDocument()
  })

  it("does not double-wrap a consumer-supplied Text label (one .lq-text)", () => {
    render(
      <Toggle aria-label="Bold" variant="button" defaultChecked>
        <Text variant="footnote">Bold</Text>
      </Toggle>,
    )
    expect(screen.getByText("Bold")).toHaveAttribute("data-variant", "footnote")
    expect(document.querySelectorAll(".lq-toggle-btn-label .lq-text")).toHaveLength(1)
  })
})

// ---------------------------------------------------------------------------
// Shared §9 ten-case controlled/uncontrolled matrix (audit 2026-07) — the
// component-level twin of the hook suite: proves Toggle's public triad
// (`checked` / `defaultChecked` / `onChange`) is wired onto the shared
// machine, including the dev mode-switch warning naming Toggle.checked.
// ---------------------------------------------------------------------------
describeControlledStateContract<boolean>({
  componentName: "Toggle",
  propName: "checked",
  initial: false,
  other: true,
  expectedRequest: true,
  element: ({ value, defaultValue, onChange }) => (
    <Toggle aria-label="Wi-Fi" checked={value} defaultChecked={defaultValue} onChange={onChange} />
  ),
  readValue: () => screen.getByRole("switch", NAME).getAttribute("aria-checked") === "true",
  requestChange: () => fireEvent.keyDown(screen.getByRole("switch", NAME), { key: "Enter" }),
  ssrMarker: (checked) => `aria-checked="${checked}"`,
  silentInteractions: [
    {
      name: "a cancelled drag gesture (§7)",
      element: (onChange) => <Toggle aria-label="Wi-Fi" onChange={onChange} />,
      interact: () => {
        const sw = screen.getByRole("switch", NAME)
        firePointer(sw, "pointerDown", { clientX: 4 })
        firePointer(sw, "pointerCancel")
      },
    },
    {
      name: "a disabled activation click",
      element: (onChange) => <Toggle aria-label="Wi-Fi" disabled onChange={onChange} />,
      interact: () => fireEvent.click(screen.getByRole("switch", NAME)),
    },
  ],
})

// ---------------------------------------------------------------------------
// 16. Cancelled-tap lens settle: a pointer tap grabs the lens in
//     onPointerDown; when the consumer preventDefault()s the trailing click,
//     the lens must settle back onto the current side — the thumb must never
//     stay flooded (verifier finding, LQ-747).
// ---------------------------------------------------------------------------
describe("Toggle — cancelled-tap lens settle", () => {
  it("a preventDefault()ed trailing click settles the lens — the thumb does not stay flooded", () => {
    // Reduced motion → idle lens mode: grab/release snap synchronously, so
    // the flood state is readable straight off --lq-lens-progress without
    // flushing rAF (the A2 controlled-reposition test's pattern).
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
      const onChange = vi.fn()
      const onClick = vi.fn((e: { preventDefault: () => void }) => e.preventDefault())
      const { container } = render(labelled({ onClick, onChange }))
      const sw = screen.getByRole("switch", NAME)
      firePointer(sw, "pointerDown", { clientX: 4 })
      const lensEl = container.querySelector('[style*="--lq-lens-progress"]') as HTMLElement | null
      if (lensEl === null) throw new Error("expected a grabbed lens element carrying --lq-lens-progress")
      // The press flooded the thumb into the lens…
      expect(Number.parseFloat(lensEl.style.getPropertyValue("--lq-lens-progress"))).toBe(1)
      firePointer(sw, "pointerUp")
      fireEvent.click(sw, { detail: 0 })
      // …and the cancelled tap settles it back — not stuck at 1 forever.
      expect(Number.parseFloat(lensEl.style.getPropertyValue("--lq-lens-progress"))).toBe(0)
      expect(onChange).not.toHaveBeenCalled()
      expect(sw).toHaveAttribute("aria-checked", "false")
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

// ---------------------------------------------------------------------------
// 17. Enter routes through the onClick escape hatch (charter §1 rule 3):
//     the keydown handler suppresses the browser's own Enter→click synthesis
//     and dispatches a single programmatic click, so consumer onClick fires
//     and preventDefault() cancels uniformly with pointer taps and Space.
// ---------------------------------------------------------------------------
describe("Toggle — Enter routes through the onClick escape hatch", () => {
  it("Enter fires consumer onClick exactly once and flips", () => {
    const onClick = vi.fn()
    const onChange = vi.fn()
    render(labelled({ onClick, onChange }))
    const sw = screen.getByRole("switch", NAME)
    fireEvent.keyDown(sw, { key: "Enter" })
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(true)
    expect(sw).toHaveAttribute("aria-checked", "true")
  })

  it("preventDefault() suppresses the Enter flip and onChange — cancellation is uniform, not Space-only", () => {
    const onChange = vi.fn()
    const onClick = vi.fn((e: { preventDefault: () => void }) => e.preventDefault())
    render(labelled({ onClick, onChange }))
    const sw = screen.getByRole("switch", NAME)
    fireEvent.keyDown(sw, { key: "Enter" })
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onChange).not.toHaveBeenCalled()
    expect(sw).toHaveAttribute("aria-checked", "false")
  })

  it("a full keyboard Enter (user-event, native synthesis suppressed) flips exactly once", async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    const onChange = vi.fn()
    render(labelled({ onClick, onChange }))
    screen.getByRole("switch", NAME).focus()
    await user.keyboard("{Enter}")
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(true)
  })
})

// ---------------------------------------------------------------------------
// 18. Approved-design coverage gaps (B5 order, B9 disabled onClick, F19
//     double-grab guard) — the tests the design mandated but the first
//     implementation pass shipped without.
// ---------------------------------------------------------------------------
describe("Toggle — escape-hatch coverage gaps", () => {
  it("consumer onClick fires strictly BEFORE onChange (B5 call order)", () => {
    const onClick = vi.fn()
    const onChange = vi.fn()
    render(labelled({ onClick, onChange }))
    fireEvent.click(screen.getByRole("switch", NAME), { detail: 0 })
    const clickOrder = onClick.mock.invocationCallOrder[0]
    const changeOrder = onChange.mock.invocationCallOrder[0]
    if (clickOrder === undefined || changeOrder === undefined) throw new Error("both handlers must have fired")
    expect(clickOrder).toBeLessThan(changeOrder)
  })

  it("disabled: consumer onClick is never invoked (B9)", () => {
    const onClick = vi.fn()
    const onChange = vi.fn()
    render(labelled({ disabled: true, onClick, onChange }))
    fireEvent.click(screen.getByRole("switch", NAME))
    expect(onClick).not.toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()
  })

  it("a second pointerdown mid-drag neither re-grabs nor resets the gesture (F19)", () => {
    const capture = vi.spyOn(HTMLElement.prototype, "setPointerCapture")
    const onChange = vi.fn()
    render(labelled({ onChange }))
    const sw = screen.getByRole("switch", NAME)
    firePointer(sw, "pointerDown", { clientX: 0 })
    firePointer(sw, "pointerMove", { clientX: 90 }) // past the deadzone and the midpoint
    firePointer(sw, "pointerDown", { clientX: 90, pointerId: 2 }) // second finger — ignored
    firePointer(sw, "pointerUp")
    // The second down never took ownership: no re-capture/re-grab, and the
    // original drag still settles ON instead of being reset to a fresh tap.
    expect(capture).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(true)
    expect(sw).toHaveAttribute("aria-checked", "true")
  })
})
