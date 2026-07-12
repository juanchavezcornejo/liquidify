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
import { createRef } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Icon } from "../../icon"
import { describeControlledStateContract } from "../../shared/use-controllable-state.matrix"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Text } from "../text/text"
import { Toggle } from "./toggle"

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

  it("a pointer tap (down/up, no move) flips", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    const sw = screen.getByRole("switch", NAME)
    firePointer(sw, "pointerDown", { clientX: 4 })
    firePointer(sw, "pointerUp")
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

  it("a move within the deadzone is not treated as a drag (still a tap flip)", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    const sw = screen.getByRole("switch", NAME)
    firePointer(sw, "pointerDown", { clientX: 4 })
    firePointer(sw, "pointerMove", { clientX: 6 }) // ~0.02, under the deadzone
    firePointer(sw, "pointerUp")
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
