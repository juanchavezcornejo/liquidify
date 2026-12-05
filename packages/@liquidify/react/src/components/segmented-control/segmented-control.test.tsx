/**
 * Unit suite for the SegmentedControl component (LQ-712), Phase-3 migration.
 *
 * Tests are derived from spec.md and the WAI-ARIA radiogroup pattern. The
 * Phase-3 additions (controlled matrix, collection identity, callback truth,
 * ref narrowing, teardown) are failing-first against the pre-migration
 * implementation and are driven green by adopting the shared
 * `use-controllable-state` + `collection` primitives.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): replace `resolveActiveId`'s missing-value
 * `undefined` return with `0` — the "a missing controlled value selects
 * nothing" test goes red (a bogus value would silently check the first
 * segment again). Verified red, then reverted; probe trailer recorded on the
 * test commit.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, fireEvent, within)
 *   - \@testing-library/user-event (keyboard navigation)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, vi, beforeEach, afterEach)
 *
 * jsdom note: jsdom implements neither `setPointerCapture` /
 * `releasePointerCapture` nor a non-zero `getBoundingClientRect`; both are
 * stubbed in beforeEach (removed in afterEach) so the pointer/drag paths run
 * deterministically (the 0..300 track box, 3 equal 100px segments, maps clientX
 * → segment index directly). The liquid-lens controller itself runs under jsdom
 * (it is CSS-custom-property only), so its grab/moveTo/release calls are real.
 */

/// <reference types="@testing-library/jest-dom" />
import { Backdrop, Material } from "@liquidify/glass"
import { cleanup, createEvent, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef, StrictMode } from "react"
import { renderToString } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { Icon } from "../../icon"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { describeSegmentedControlContract } from "../../test-utils/segmented-control-contract.matrix"
import { Text } from "../text/text"
import { SegmentedControl } from "./segmented-control"

// The reactified surface is a compound component: segments are
// `<SegmentedControl.Item value>label</SegmentedControl.Item>` children, not an
// `items` array prop. Tests describe their fixtures as plain rows and map them
// to Item children via `segs()` (mirrors segmented-control.stories.tsx).
type Segment = { value: string; label: string; disabled?: boolean }
const segs = (rows: readonly Segment[]) =>
  rows.map((row) => (
    <SegmentedControl.Item key={row.value} value={row.value} disabled={row.disabled}>
      {row.label}
    </SegmentedControl.Item>
  ))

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
// jsdom shims — pointer capture + a measurable track rect (left 0, width 300,
// so clientX maps to one of three 100px segments).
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
    right: 300,
    bottom: 32,
    width: 300,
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

const ITEMS: readonly Segment[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
]

const NAME = { name: "View" }
const labelled = (extra?: Record<string, unknown>) => (
  <SegmentedControl {...extra} aria-label="View">
    {segs(ITEMS)}
  </SegmentedControl>
)

const radios = () => screen.getAllByRole("radio")

// ---------------------------------------------------------------------------
// 1. ARIA radiogroup contract — <div role="radiogroup"> + radio children
// ---------------------------------------------------------------------------
describe("SegmentedControl — ARIA radiogroup contract", () => {
  it("renders a <div> with role='radiogroup'", () => {
    render(labelled())
    const group = screen.getByRole("radiogroup", NAME)
    expect(group.tagName).toBe("DIV")
  })

  it("uses aria-label as the accessible name", () => {
    render(labelled())
    expect(screen.getByRole("radiogroup", NAME)).toBeInTheDocument()
  })

  it("supports aria-labelledby for the accessible name", () => {
    render(
      <>
        <span id="lbl">Period</span>
        <SegmentedControl aria-labelledby="lbl">{segs(ITEMS)}</SegmentedControl>
      </>,
    )
    expect(screen.getByRole("radiogroup", { name: "Period" })).toBeInTheDocument()
  })

  it("renders one role='radio' per item with its label", () => {
    render(labelled())
    expect(radios()).toHaveLength(3)
    expect(screen.getByRole("radio", { name: "Day" })).toBeInTheDocument()
    expect(screen.getByRole("radio", { name: "Week" })).toBeInTheDocument()
    expect(screen.getByRole("radio", { name: "Month" })).toBeInTheDocument()
  })

  it("marks aria-checked on the selected segment only", () => {
    render(labelled({ defaultValue: "week" }))
    expect(screen.getByRole("radio", { name: "Day" })).toHaveAttribute("aria-checked", "false")
    expect(screen.getByRole("radio", { name: "Week" })).toHaveAttribute("aria-checked", "true")
    expect(screen.getByRole("radio", { name: "Month" })).toHaveAttribute("aria-checked", "false")
  })

  it("defaults the selection to the first item when no value is given", () => {
    render(labelled())
    expect(screen.getByRole("radio", { name: "Day" })).toHaveAttribute("aria-checked", "true")
  })

  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(labelled())
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 2. Roving tabindex — exactly one segment is tab-stoppable (the selected one)
// ---------------------------------------------------------------------------
describe("SegmentedControl — roving tabindex", () => {
  it("only the selected segment is tabbable; the rest are tabindex=-1", () => {
    render(labelled({ defaultValue: "week" }))
    expect(screen.getByRole("radio", { name: "Day" })).toHaveAttribute("tabindex", "-1")
    expect(screen.getByRole("radio", { name: "Week" })).toHaveAttribute("tabindex", "0")
    expect(screen.getByRole("radio", { name: "Month" })).toHaveAttribute("tabindex", "-1")
  })

  it("moves the tab stop with the selection", () => {
    render(labelled())
    const day = screen.getByRole("radio", { name: "Day" })
    expect(day).toHaveAttribute("tabindex", "0")
    fireEvent.click(screen.getByRole("radio", { name: "Month" }))
    expect(screen.getByRole("radio", { name: "Month" })).toHaveAttribute("tabindex", "0")
    expect(day).toHaveAttribute("tabindex", "-1")
  })
})

// ---------------------------------------------------------------------------
// 3. States table (spec ## States): idle, dragging, focused, disabled
// ---------------------------------------------------------------------------
describe("SegmentedControl — states", () => {
  it("idle: data-state='idle' at rest", () => {
    render(labelled())
    expect(screen.getByRole("radiogroup", NAME)).toHaveAttribute("data-state", "idle")
  })

  it("dragging: a drag on the active pill sets data-state='dragging', release returns to idle", () => {
    render(labelled())
    const group = screen.getByRole("radiogroup", NAME)
    firePointer(group, "pointerDown", { clientX: 40 }) // within the active (first) segment
    firePointer(group, "pointerMove", { clientX: 120 }) // past the deadzone
    expect(group).toHaveAttribute("data-state", "dragging")
    firePointer(group, "pointerUp")
    expect(group).toHaveAttribute("data-state", "idle")
  })

  it("disabled: aria-disabled + data-disabled + group removed from tab order", () => {
    render(labelled({ disabled: true }))
    const group = screen.getByRole("radiogroup", NAME)
    expect(group).toHaveAttribute("aria-disabled", "true")
    expect(group).toHaveAttribute("data-disabled")
    for (const r of radios()) expect(r).toHaveAttribute("tabindex", "-1")
  })

  it("focused: the selected segment is focusable and receives keyboard focus", () => {
    render(labelled())
    const day = screen.getByRole("radio", { name: "Day" })
    day.focus()
    expect(day).toHaveFocus()
  })
})

// ---------------------------------------------------------------------------
// 4. No tint axis (owner change): SegmentedControl exposes no `tint` and writes no
//    data-tint — the indicator is always neutral glass (HIG).
// ---------------------------------------------------------------------------
describe("SegmentedControl — no tint axis", () => {
  it("writes no data-tint attribute (SegmentedControl has no tint axis)", () => {
    render(labelled())
    expect(screen.getByRole("radiogroup", NAME)).not.toHaveAttribute("data-tint")
  })
})

// ---------------------------------------------------------------------------
// 5. Sizes (spec ## Sizes, owner change): all FIVE — mini · small · regular ·
//    large · xlarge; default regular. Across the five sizes only the box scales
//    while the label font-size is a SINGLE constant token (not keyed by
//    data-size) — the component stamps data-size but never a per-size label hook.
// ---------------------------------------------------------------------------
describe("SegmentedControl — size", () => {
  it("default size is regular via data-size", () => {
    render(labelled())
    expect(screen.getByRole("radiogroup", NAME)).toHaveAttribute("data-size", "regular")
  })

  const sizes = ["mini", "small", "regular", "large", "xlarge"] as const
  for (const size of sizes) {
    it(`size="${size}" sets data-size="${size}"`, () => {
      render(labelled({ size }))
      expect(screen.getByRole("radiogroup", NAME)).toHaveAttribute("data-size", size)
    })
  }

  it("the box scales by data-size only — no per-size label hook is emitted", () => {
    // The label font-size is a single constant CSS token
    // (`--lq-segmented-control-label-size`, NOT keyed by data-size): the component
    // conveys size purely through `data-size` on the root (the CSS scales the
    // box off it), and never writes a per-size attribute or class onto the
    // segment labels. Assert the labels carry no size-derived hook so the
    // constant-label intent stays observable from the DOM contract.
    const { container } = render(labelled({ size: "xlarge" }))
    expect(screen.getByRole("radiogroup", NAME)).toHaveAttribute("data-size", "xlarge")
    for (const label of container.querySelectorAll(".lq-segmented-control-label")) {
      expect(label).not.toHaveAttribute("data-size")
      expect(label.className).not.toContain("xlarge")
    }
  })
})

// ---------------------------------------------------------------------------
// 6. Uncontrolled — defaultValue seeds, a tap moves internal selection
// ---------------------------------------------------------------------------
describe("SegmentedControl — uncontrolled", () => {
  it("seeds from defaultValue", () => {
    render(labelled({ defaultValue: "month" }))
    expect(screen.getByRole("radio", { name: "Month" })).toHaveAttribute("aria-checked", "true")
  })

  it("a pointer tap on a segment selects it and fires onChange(value)", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    const week = screen.getByRole("radio", { name: "Week" })
    firePointer(week, "pointerDown", { clientX: 150 })
    firePointer(week, "pointerUp")
    fireEvent.click(week)
    expect(onChange).toHaveBeenCalledWith("week")
    expect(week).toHaveAttribute("aria-checked", "true")
  })

  it("clicking a segment selects it (synthetic activation)", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    fireEvent.click(screen.getByRole("radio", { name: "Month" }))
    expect(onChange).toHaveBeenLastCalledWith("month")
    expect(screen.getByRole("radio", { name: "Month" })).toHaveAttribute("aria-checked", "true")
  })
})

// ---------------------------------------------------------------------------
// 7. Controlled — value owns selection; onChange fires but value does not move
//    unless the parent re-renders with a new `value`
// ---------------------------------------------------------------------------
describe("SegmentedControl — controlled", () => {
  it("ignores internal state: a tap fires onChange but aria-checked stays put", () => {
    const onChange = vi.fn()
    render(
      <SegmentedControl aria-label="View" value="day" onChange={onChange}>
        {segs(ITEMS)}
      </SegmentedControl>,
    )
    fireEvent.click(screen.getByRole("radio", { name: "Month" }))
    expect(onChange).toHaveBeenCalledWith("month")
    // Controlled: the value does not move until the parent passes a new prop.
    expect(screen.getByRole("radio", { name: "Day" })).toHaveAttribute("aria-checked", "true")
    expect(screen.getByRole("radio", { name: "Month" })).toHaveAttribute("aria-checked", "false")
  })

  it("reflects a parent-driven value change", () => {
    const { rerender } = render(
      <SegmentedControl aria-label="View" value="day">
        {segs(ITEMS)}
      </SegmentedControl>,
    )
    expect(screen.getByRole("radio", { name: "Day" })).toHaveAttribute("aria-checked", "true")
    rerender(
      <SegmentedControl aria-label="View" value="week">
        {segs(ITEMS)}
      </SegmentedControl>,
    )
    expect(screen.getByRole("radio", { name: "Week" })).toHaveAttribute("aria-checked", "true")
  })

  it("glides the indicator pill lens on a parent-driven change — not frozen (A2)", () => {
    // Reduced motion → idle render mode: the lens snaps synchronously (no spring).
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
      const { container, rerender } = render(
        <SegmentedControl aria-label="View" value="day">
          {segs(ITEMS)}
        </SegmentedControl>,
      )
      const lensEl = container.querySelector('[style*="--lq-lens-x"]') as HTMLElement | null
      if (lensEl === null) throw new Error("expected a glass lens element carrying --lq-lens-x")
      const before = lensEl.style.getPropertyValue("--lq-lens-x")
      rerender(
        <SegmentedControl aria-label="View" value="month">
          {segs(ITEMS)}
        </SegmentedControl>,
      )
      expect(lensEl.style.getPropertyValue("--lq-lens-x")).not.toBe(before)
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

// ---------------------------------------------------------------------------
// 8. Keyboard — APG radiogroup: arrows move AND select, Home/End, clamp at ends
// ---------------------------------------------------------------------------
describe("SegmentedControl — keyboard", () => {
  const focusAndPress = async (start: string, key: string): Promise<ReturnType<typeof vi.fn>> => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(labelled({ defaultValue: start, onChange }))
    screen.getByRole("radio", { name: start === "day" ? "Day" : start === "week" ? "Week" : "Month" }).focus()
    await user.keyboard(key)
    return onChange
  }

  it("ArrowRight moves and selects the next segment", async () => {
    const onChange = await focusAndPress("day", "{ArrowRight}")
    expect(onChange).toHaveBeenCalledWith("week")
    expect(screen.getByRole("radio", { name: "Week" })).toHaveAttribute("aria-checked", "true")
  })

  it("ArrowDown also moves to the next segment", async () => {
    const onChange = await focusAndPress("day", "{ArrowDown}")
    expect(onChange).toHaveBeenCalledWith("week")
  })

  it("ArrowLeft moves and selects the previous segment", async () => {
    const onChange = await focusAndPress("week", "{ArrowLeft}")
    expect(onChange).toHaveBeenCalledWith("day")
  })

  it("ArrowUp also moves to the previous segment", async () => {
    const onChange = await focusAndPress("week", "{ArrowUp}")
    expect(onChange).toHaveBeenCalledWith("day")
  })

  it("Home jumps to the first segment", async () => {
    const onChange = await focusAndPress("month", "{Home}")
    expect(onChange).toHaveBeenCalledWith("day")
  })

  it("End jumps to the last segment", async () => {
    const onChange = await focusAndPress("day", "{End}")
    expect(onChange).toHaveBeenCalledWith("month")
  })

  it("clamps at the start — ArrowLeft on the first segment is a no-op", async () => {
    const onChange = await focusAndPress("day", "{ArrowLeft}")
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole("radio", { name: "Day" })).toHaveAttribute("aria-checked", "true")
  })

  it("clamps at the end — ArrowRight on the last segment is a no-op", async () => {
    const onChange = await focusAndPress("month", "{ArrowRight}")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("ignores an unhandled key (no onChange)", async () => {
    const onChange = await focusAndPress("day", "a")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("disabled: keyboard does nothing", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(labelled({ disabled: true, onChange }))
    const day = screen.getByRole("radio", { name: "Day" })
    day.focus()
    await user.keyboard("{ArrowRight}")
    expect(onChange).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 9. Disabled-segment skipping
// ---------------------------------------------------------------------------
describe("SegmentedControl — disabled segment", () => {
  const WITH_DISABLED: readonly Segment[] = [
    { value: "a", label: "A" },
    { value: "b", label: "B", disabled: true },
    { value: "c", label: "C" },
  ]

  it("marks a disabled segment aria-disabled", () => {
    render(<SegmentedControl aria-label="ABC">{segs(WITH_DISABLED)}</SegmentedControl>)
    expect(screen.getByRole("radio", { name: "B" })).toHaveAttribute("aria-disabled", "true")
  })

  it("a tap on a disabled segment is ignored", () => {
    const onChange = vi.fn()
    render(
      <SegmentedControl aria-label="ABC" onChange={onChange}>
        {segs(WITH_DISABLED)}
      </SegmentedControl>,
    )
    fireEvent.click(screen.getByRole("radio", { name: "B" }))
    expect(onChange).not.toHaveBeenCalled()
  })

  it("keyboard navigation skips a disabled segment", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <SegmentedControl aria-label="ABC" onChange={onChange}>
        {segs(WITH_DISABLED)}
      </SegmentedControl>,
    )
    screen.getByRole("radio", { name: "A" }).focus()
    await user.keyboard("{ArrowRight}") // A → (skip B) → C
    expect(onChange).toHaveBeenCalledWith("c")
    expect(screen.getByRole("radio", { name: "C" })).toHaveAttribute("aria-checked", "true")
  })

  it("clamps when only a disabled segment lies ahead", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const items: readonly Segment[] = [
      { value: "a", label: "A" },
      { value: "b", label: "B", disabled: true },
    ]
    render(
      <SegmentedControl aria-label="AB" onChange={onChange}>
        {segs(items)}
      </SegmentedControl>,
    )
    screen.getByRole("radio", { name: "A" }).focus()
    await user.keyboard("{ArrowRight}") // nothing selectable ahead → no-op
    expect(onChange).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 10. Drag — the active pill follows the pointer; release snaps to the segment
// ---------------------------------------------------------------------------
describe("SegmentedControl — drag the active pill", () => {
  it("dragging the selected segment reports the new value before pointer release", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    const group = screen.getByRole("radiogroup", NAME)
    firePointer(group, "pointerDown", { clientX: 40 }) // on the active (first) segment
    firePointer(group, "pointerMove", { clientX: 250 })
    expect(onChange.mock.calls).toEqual([["month"]])
    expect(screen.getByRole("radio", { name: "Month" })).toHaveAttribute("aria-checked", "true")
    firePointer(group, "pointerUp")
    expect(onChange.mock.calls).toEqual([["month"]])
  })

  it("a press on a NON-active segment is not a drag (no capture, no state change)", () => {
    render(labelled())
    const group = screen.getByRole("radiogroup", NAME)
    firePointer(group, "pointerDown", { clientX: 250 }) // third segment, not active
    firePointer(group, "pointerMove", { clientX: 150 })
    expect(group).toHaveAttribute("data-state", "idle") // never entered drag
    firePointer(group, "pointerUp")
  })

  it("a move within the deadzone is not a drag (stays idle)", () => {
    render(labelled())
    const group = screen.getByRole("radiogroup", NAME)
    firePointer(group, "pointerDown", { clientX: 40 })
    firePointer(group, "pointerMove", { clientX: 42 }) // under the deadzone
    expect(group).toHaveAttribute("data-state", "idle")
    firePointer(group, "pointerUp")
  })

  it("a pointer move with no active drag is a no-op", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    const group = screen.getByRole("radiogroup", NAME)
    firePointer(group, "pointerMove", { clientX: 150 })
    firePointer(group, "pointerUp")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("a drag-release over a disabled segment snaps the pill back, no orphan (A8)", () => {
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
      const items = [
        { value: "a", label: "A" },
        { value: "b", label: "B", disabled: true },
        { value: "c", label: "C" },
      ]
      const { container } = render(
        <SegmentedControl aria-label="View" defaultValue="a" onChange={onChange}>
          {segs(items)}
        </SegmentedControl>,
      )
      const group = screen.getByRole("radiogroup", { name: "View" })
      const lensEl = container.querySelector('[style*="--lq-lens-x"]') as HTMLElement | null
      if (lensEl === null) throw new Error("expected a glass lens element carrying --lq-lens-x")
      firePointer(group, "pointerDown", { clientX: 20 }) // on the active A pill
      firePointer(group, "pointerMove", { clientX: 150 }) // drag onto B (disabled, segment 1)
      firePointer(group, "pointerUp")
      expect(onChange).not.toHaveBeenCalled()
      // pill re-seated on A (index 0 → 0px), not stranded over the disabled B
      expect(lensEl.style.getPropertyValue("--lq-lens-x")).toBe("0.00px")
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it("a cancelled gesture returns to idle without throwing", () => {
    render(labelled())
    const group = screen.getByRole("radiogroup", NAME)
    firePointer(group, "pointerDown", { clientX: 40 })
    firePointer(group, "pointerCancel")
    expect(group).toHaveAttribute("data-state", "idle")
  })

  it("disabled: a pointer-down does nothing", () => {
    const onChange = vi.fn()
    render(labelled({ disabled: true, onChange }))
    const group = screen.getByRole("radiogroup", NAME)
    firePointer(group, "pointerDown", { clientX: 40 })
    firePointer(group, "pointerMove", { clientX: 250 })
    firePointer(group, "pointerUp")
    expect(onChange).not.toHaveBeenCalled()
    expect(group).toHaveAttribute("data-state", "idle")
  })
})

// ---------------------------------------------------------------------------
// 11. The tap-select inflate→glide→deflate sequence (timer-driven): the pill
//     actually moves and the bloom actually deflates, not just "doesn't throw".
// ---------------------------------------------------------------------------
describe("SegmentedControl — glide motion", () => {
  it("runs the delayed glide after a tap-select and moves the lens to the pressed segment", () => {
    vi.useFakeTimers()
    try {
      const onChange = vi.fn()
      const { container } = render(labelled({ onChange }))
      const lensEl = container.querySelector('[style*="--lq-lens-x"]') as HTMLElement | null
      if (lensEl === null) throw new Error("expected a glass lens element carrying --lq-lens-x")
      const before = lensEl.style.getPropertyValue("--lq-lens-x")
      fireEvent.click(screen.getByRole("radio", { name: "Week" })) // grab + scheduled moveTo/release
      vi.advanceTimersByTime(200) // let the soft glide spring settle toward its target
      expect(onChange).toHaveBeenCalledWith("week")
      expect(lensEl.style.getPropertyValue("--lq-lens-x")).not.toBe(before)
    } finally {
      vi.useRealTimers()
    }
  })

  it("deflates the lens after the full hold: --lq-lens-progress returns to 0 (resting pill)", () => {
    vi.useFakeTimers()
    try {
      const { container } = render(labelled())
      const lensEl = container.querySelector('[style*="--lq-lens-x"]') as HTMLElement | null
      if (lensEl === null) throw new Error("expected a glass lens element carrying --lq-lens-x")
      fireEvent.click(screen.getByRole("radio", { name: "Week" })) // grab: blooms the lens open
      // The spring's first animation frame primes the clock (dt=0); it starts
      // moving on the second, so advance past a couple of frames.
      vi.advanceTimersByTime(32)
      expect(Number(lensEl.style.getPropertyValue("--lq-lens-progress"))).toBeGreaterThan(0)
      // GLIDE_DEFLATE_MS (300) after the last move, release() fires and the bloom
      // spring relaxes back toward 0 (the resting, unmagnified pill).
      vi.advanceTimersByTime(300 + 500)
      expect(Number(lensEl.style.getPropertyValue("--lq-lens-progress"))).toBe(0)
    } finally {
      vi.useRealTimers()
    }
  })
})

// ---------------------------------------------------------------------------
// 12. className composition + glass surface contract (ADR-0007)
// ---------------------------------------------------------------------------
describe("SegmentedControl — glass surface + className", () => {
  it("applies the lq-segmented-control class and no literal 'undefined'", () => {
    render(labelled())
    const group = screen.getByRole("radiogroup", NAME)
    expect(group.className).toContain("lq-segmented-control")
    expect(group.className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards a consumer className", () => {
    render(labelled({ className: "custom-x" }))
    const classes = screen.getByRole("radiogroup", NAME).className.split(/\s+/)
    expect(classes).toContain("lq-segmented-control")
    expect(classes).toContain("custom-x")
  })

  it("stamps the default track glass surface (material=regular, perf=low) outside any provider", () => {
    render(labelled())
    const group = screen.getByRole("radiogroup", NAME)
    expect(group).toHaveAttribute("data-glass-material", "regular")
    expect(group).toHaveAttribute("data-glass-perf", "low")
  })

  it("renders a glass indicator pill (GlassPrimitive) carrying the lq-segmented-control-indicator class", () => {
    const { container } = render(labelled())
    const pill = container.querySelector(".lq-segmented-control-indicator")
    expect(pill).toBeInTheDocument()
    expect(pill).toHaveClass("lq-glass")
  })

  it("the track perf follows the ambient Backdrop budget (like Button; not a prop)", () => {
    // SegmentedControl exposes no `perf` prop: the track is a plain useGlass
    // surface, so its perf derives from the enclosing <Backdrop> just like Button.
    render(
      <Backdrop type="high">
        <SegmentedControl aria-label="View">{segs(ITEMS)}</SegmentedControl>
      </Backdrop>,
    )
    expect(screen.getByRole("radiogroup", NAME)).toHaveAttribute("data-glass-perf", "high")
  })

  it("the track material follows the ambient Material default (like Button; not a prop)", () => {
    render(
      <Material default="frosted">
        <SegmentedControl aria-label="View">{segs(ITEMS)}</SegmentedControl>
      </Material>,
    )
    expect(screen.getByRole("radiogroup", NAME)).toHaveAttribute("data-glass-material", "frosted")
  })
})

// ---------------------------------------------------------------------------
// 13. ref forwarding
// ---------------------------------------------------------------------------
describe("SegmentedControl — ref", () => {
  it("forwards a ref to the rendered <div>", () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <SegmentedControl aria-label="View" ref={ref}>
        {segs(ITEMS)}
      </SegmentedControl>,
    )
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(ref.current).toHaveAttribute("role", "radiogroup")
  })

  it("supports a callback ref", () => {
    let node: HTMLElement | null = null
    render(
      <SegmentedControl
        aria-label="View"
        ref={(n) => {
          node = n
        }}
      >
        {segs(ITEMS)}
      </SegmentedControl>,
    )
    expect(node).toBeInstanceOf(HTMLDivElement)
  })
})

// ---------------------------------------------------------------------------
// 14. distribution prop — fill-width (fill) vs hug-content (fit) (§8a)
// ---------------------------------------------------------------------------
describe("SegmentedControl — distribution prop", () => {
  it('default: data-distribution="fill" (fill-width mode)', () => {
    render(labelled())
    expect(screen.getByRole("radiogroup", NAME)).toHaveAttribute("data-distribution", "fill")
  })

  it('distribution="fit": hug-content mode', () => {
    render(labelled({ distribution: "fit" }))
    expect(screen.getByRole("radiogroup", NAME)).toHaveAttribute("data-distribution", "fit")
  })

  it('distribution="fill": fill-width mode', () => {
    render(labelled({ distribution: "fill" }))
    expect(screen.getByRole("radiogroup", NAME)).toHaveAttribute("data-distribution", "fill")
  })
})

// ---------------------------------------------------------------------------
// Segment labels via the Text primitive (ADR-0028)
// ---------------------------------------------------------------------------
describe("SegmentedControl — labels via Text", () => {
  it("wraps a string segment label in Text (body, colour inherited from the segment)", () => {
    render(labelled())
    const label = screen.getByText("Day")
    expect(label).toHaveClass("lq-text")
    expect(label).toHaveAttribute("data-variant", "body")
    // color="inherit" so the segment's gray-1/primary colour drives, not a label role.
    expect(label).toHaveAttribute("data-color", "inherit")
  })

  it("keeps the radio accessible name from the label text", () => {
    render(labelled())
    expect(screen.getByRole("radio", { name: "Day" })).toBeInTheDocument()
  })

  it("forwards labelProps to the segment Text", () => {
    render(labelled({ labelProps: { weight: "semibold", variant: "footnote" } }))
    const label = screen.getByText("Day")
    expect(label).toHaveAttribute("data-weight", "semibold")
    expect(label).toHaveAttribute("data-variant", "footnote")
  })

  it("passes an <Icon> segment label through unwrapped (icon stays a direct label child)", () => {
    render(
      <SegmentedControl aria-label="View" defaultValue="grid">
        <SegmentedControl.Item value="grid">
          <Icon name="square-grid-2x2" />
        </SegmentedControl.Item>
        <SegmentedControl.Item value="list">
          <Icon name="list-bullet" />
        </SegmentedControl.Item>
      </SegmentedControl>,
    )
    // No typography wrapper around the icon.
    expect(document.querySelector(".lq-segmented-control-label .lq-text")).toBeNull()
    expect(document.querySelector('.lq-segmented-control-label > [data-icon="square-grid-2x2"]')).toBeInTheDocument()
  })

  it("does not double-wrap a consumer-supplied Text segment label", () => {
    render(
      <SegmentedControl aria-label="View" defaultValue="a">
        <SegmentedControl.Item value="a">
          <Text variant="caption">A</Text>
        </SegmentedControl.Item>
        <SegmentedControl.Item value="b">B</SegmentedControl.Item>
      </SegmentedControl>,
    )
    expect(screen.getByText("A")).toHaveAttribute("data-variant", "caption")
    // One Text for "A" (consumer's) + one for "B" (wrapped) = 2 total.
    expect(document.querySelectorAll(".lq-text")).toHaveLength(2)
  })
})

// GLIDE_DEFLATE_MS in the implementation (the beat after the last move before
// the magnifier releases). Mirrored here as a local literal so the teardown /
// timer assertions read against the same delay without exporting an internal.
const GLIDE_DEFLATE_MS = 300

// ---------------------------------------------------------------------------
// 15. Controlled matrix (§8) — the shared useControllableState triad: the seed
//     is read once, a mode switch warns in dev, a parent-driven change and a
//     no-op re-selection fire nothing, StrictMode fires once, SSR does not throw.
// ---------------------------------------------------------------------------
describe("SegmentedControl — controlled matrix", () => {
  it("ignores a later defaultValue change after mount (seed read once)", () => {
    const { rerender } = render(labelled({ defaultValue: "day" }))
    expect(screen.getByRole("radio", { name: "Day" })).toHaveAttribute("aria-checked", "true")
    rerender(
      <SegmentedControl aria-label="View" defaultValue="month">
        {segs(ITEMS)}
      </SegmentedControl>,
    )
    // A new defaultValue does not move the selection — the seed is read once.
    expect(screen.getByRole("radio", { name: "Day" })).toHaveAttribute("aria-checked", "true")
  })

  it("warns in dev when switching controlled → uncontrolled after mount", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    const { rerender } = render(
      <SegmentedControl aria-label="View" value="day">
        {segs(ITEMS)}
      </SegmentedControl>,
    )
    rerender(<SegmentedControl aria-label="View">{segs(ITEMS)}</SegmentedControl>)
    expect(spy.mock.calls.map((c) => String(c[0])).join("\n")).toMatch(/controlled to uncontrolled/i)
    spy.mockRestore()
  })

  it("warns in dev when switching uncontrolled → controlled after mount", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    const { rerender } = render(<SegmentedControl aria-label="View">{segs(ITEMS)}</SegmentedControl>)
    rerender(
      <SegmentedControl aria-label="View" value="week">
        {segs(ITEMS)}
      </SegmentedControl>,
    )
    expect(spy.mock.calls.map((c) => String(c[0])).join("\n")).toMatch(/uncontrolled to controlled/i)
    spy.mockRestore()
  })

  it("a parent-driven controlled value change does NOT invoke onChange", () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <SegmentedControl aria-label="View" value="day" onChange={onChange}>
        {segs(ITEMS)}
      </SegmentedControl>,
    )
    rerender(
      <SegmentedControl aria-label="View" value="week" onChange={onChange}>
        {segs(ITEMS)}
      </SegmentedControl>,
    )
    expect(onChange).not.toHaveBeenCalled()
  })

  it("re-selecting the already-selected segment emits no onChange", () => {
    const onChange = vi.fn()
    render(labelled({ defaultValue: "week", onChange }))
    fireEvent.click(screen.getByRole("radio", { name: "Week" }))
    expect(onChange).not.toHaveBeenCalled()
  })

  it("StrictMode: one tap fires onChange once and the deflate timer stays clean", () => {
    vi.useFakeTimers()
    try {
      const onChange = vi.fn()
      render(
        <StrictMode>
          <SegmentedControl aria-label="View" onChange={onChange}>
            {segs(ITEMS)}
          </SegmentedControl>
        </StrictMode>,
      )
      fireEvent.click(screen.getByRole("radio", { name: "Week" }))
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(() => vi.advanceTimersByTime(GLIDE_DEFLATE_MS + 500)).not.toThrow()
    } finally {
      vi.useRealTimers()
    }
  })

  it("SSR: renderToString does not throw with no measured rect", () => {
    expect(() =>
      renderToString(
        <SegmentedControl aria-label="View" defaultValue="week">
          {segs(ITEMS)}
        </SegmentedControl>,
      ),
    ).not.toThrow()
  })
})

// ---------------------------------------------------------------------------
// 16. Collection identity (§8) — value IS the stable consumer key resolved
//     through shared/collection: a missing value selects NOTHING (never index
//     0), duplicate values are a dev error (first wins), non-Item children are a
//     dev error (filtered), and remove/reorder re-resolve by value.
// ---------------------------------------------------------------------------
describe("SegmentedControl — collection identity", () => {
  it("a missing controlled value selects nothing (never index 0)", () => {
    render(
      <SegmentedControl aria-label="View" value="zzz">
        {segs(ITEMS)}
      </SegmentedControl>,
    )
    for (const r of radios()) expect(r).toHaveAttribute("aria-checked", "false")
    expect(document.querySelector(".lq-segmented-control-label[data-selected]")).toBeNull()
    // Roving entry falls to the first enabled segment.
    expect(screen.getByRole("radio", { name: "Day" })).toHaveAttribute("tabindex", "0")
    expect(screen.getByRole("radio", { name: "Week" })).toHaveAttribute("tabindex", "-1")
    expect(screen.getByRole("radio", { name: "Month" })).toHaveAttribute("tabindex", "-1")
  })

  it("a bogus uncontrolled defaultValue selects nothing", () => {
    render(labelled({ defaultValue: "zzz" }))
    for (const r of radios()) expect(r).toHaveAttribute("aria-checked", "false")
    expect(document.querySelector(".lq-segmented-control-label[data-selected]")).toBeNull()
  })

  it("duplicate .Item value logs a dev error and renders only the first", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    render(
      <SegmentedControl aria-label="View" defaultValue="day">
        <SegmentedControl.Item value="day">Day</SegmentedControl.Item>
        <SegmentedControl.Item value="day">Day 2</SegmentedControl.Item>
        <SegmentedControl.Item value="week">Week</SegmentedControl.Item>
      </SegmentedControl>,
    )
    expect(spy.mock.calls.map((c) => String(c[0])).join("\n")).toMatch(/day/)
    // Only the first "day" survives; the duplicate is dropped.
    expect(screen.queryByRole("radio", { name: "Day 2" })).toBeNull()
    expect(radios()).toHaveLength(2)
    spy.mockRestore()
  })

  it("duplicate visible labels with distinct values are independently selectable", () => {
    const onChange = vi.fn()
    render(
      <SegmentedControl aria-label="View" onChange={onChange}>
        <SegmentedControl.Item value="a">Same</SegmentedControl.Item>
        <SegmentedControl.Item value="b">Same</SegmentedControl.Item>
      </SegmentedControl>,
    )
    const both = screen.getAllByRole("radio", { name: "Same" })
    expect(both).toHaveLength(2)
    // Seed is "a" (first item); tapping it is a no-op, tapping "b" then back to "a" moves.
    fireEvent.click(both[1] as HTMLElement)
    expect(onChange).toHaveBeenLastCalledWith("b")
    fireEvent.click(both[0] as HTMLElement)
    expect(onChange).toHaveBeenLastCalledWith("a")
  })

  it("non-Item children log a dev error and are filtered out", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    render(
      <SegmentedControl aria-label="View" defaultValue="day">
        <SegmentedControl.Item value="day">Day</SegmentedControl.Item>
        <div>stray</div>
        {"loose text"}
        <SegmentedControl.Item value="week">Week</SegmentedControl.Item>
      </SegmentedControl>,
    )
    expect(spy).toHaveBeenCalled()
    // Only the two real Items render; the wrapper div and stray text are dropped.
    expect(radios()).toHaveLength(2)
    expect(screen.queryByText("stray")).toBeNull()
    spy.mockRestore()
  })

  it("seeds an initially empty collection with the empty string", () => {
    const { rerender } = render(<SegmentedControl aria-label="View">{[]}</SegmentedControl>)
    expect(screen.queryAllByRole("radio")).toHaveLength(0)
    rerender(
      <SegmentedControl aria-label="View">
        <SegmentedControl.Item value="day">Day</SegmentedControl.Item>
        <SegmentedControl.Item value="">All</SegmentedControl.Item>
      </SegmentedControl>,
    )
    expect(screen.getByRole("radio", { name: "Day" })).toHaveAttribute("aria-checked", "false")
    expect(screen.getByRole("radio", { name: "All" })).toHaveAttribute("aria-checked", "true")
  })

  it("single item: arrow / Home / End are no-ops", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <SegmentedControl aria-label="View" onChange={onChange}>
        <SegmentedControl.Item value="only">Only</SegmentedControl.Item>
      </SegmentedControl>,
    )
    screen.getByRole("radio", { name: "Only" }).focus()
    await user.keyboard("{ArrowRight}{ArrowLeft}{Home}{End}")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("all-disabled: nothing selected, no tabbable segment, keyboard is a no-op", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const items: readonly Segment[] = [
      { value: "a", label: "A", disabled: true },
      { value: "b", label: "B", disabled: true },
    ]
    render(
      <SegmentedControl aria-label="View" onChange={onChange}>
        {segs(items)}
      </SegmentedControl>,
    )
    for (const r of radios()) {
      expect(r).toHaveAttribute("aria-checked", "false")
      expect(r).toHaveAttribute("tabindex", "-1")
    }
    ;(radios()[0] as HTMLElement).focus()
    await user.keyboard("{ArrowRight}")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("removing the selected uncontrolled item re-resolves selection to nothing", () => {
    const { rerender } = render(labelled({ defaultValue: "week" }))
    expect(screen.getByRole("radio", { name: "Week" })).toHaveAttribute("aria-checked", "true")
    rerender(
      <SegmentedControl aria-label="View" defaultValue="week">
        <SegmentedControl.Item value="day">Day</SegmentedControl.Item>
        <SegmentedControl.Item value="month">Month</SegmentedControl.Item>
      </SegmentedControl>,
    )
    for (const r of radios()) expect(r).toHaveAttribute("aria-checked", "false")
  })

  it("reordering items keeps the selection keyed to value, not position", () => {
    const { rerender } = render(labelled({ defaultValue: "month" }))
    expect(screen.getByRole("radio", { name: "Month" })).toHaveAttribute("aria-checked", "true")
    rerender(
      <SegmentedControl aria-label="View" defaultValue="month">
        {segs([...ITEMS].reverse())}
      </SegmentedControl>,
    )
    expect(screen.getByRole("radio", { name: "Month" })).toHaveAttribute("aria-checked", "true")
  })

  it("rapid taps settle on the final value with exactly one selection", () => {
    render(labelled())
    fireEvent.click(screen.getByRole("radio", { name: "Week" }))
    fireEvent.click(screen.getByRole("radio", { name: "Month" }))
    fireEvent.click(screen.getByRole("radio", { name: "Day" }))
    const checked = radios().filter((r) => r.getAttribute("aria-checked") === "true")
    expect(checked).toHaveLength(1)
    expect(screen.getByRole("radio", { name: "Day" })).toHaveAttribute("aria-checked", "true")
  })
})

// ---------------------------------------------------------------------------
// 17. Callback truth (§8) — assert real emission counts and that a cancelled
//     gesture clears the pending deflate timer.
// ---------------------------------------------------------------------------
describe("SegmentedControl — callback truth", () => {
  it("each ArrowRight fires onChange exactly once", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(labelled({ defaultValue: "day", onChange }))
    screen.getByRole("radio", { name: "Day" }).focus()
    await user.keyboard("{ArrowRight}")
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith("week")
  })

  it("pointerCancel resets state and clears the pending deflate timer", () => {
    vi.useFakeTimers()
    try {
      const { container } = render(labelled())
      const group = screen.getByRole("radiogroup", NAME)
      const lensEl = container.querySelector('[style*="--lq-lens-x"]') as HTMLElement | null
      if (lensEl === null) throw new Error("expected a glass lens element carrying --lq-lens-x")
      firePointer(group, "pointerDown", { clientX: 40 })
      firePointer(group, "pointerCancel")
      expect(() => vi.advanceTimersByTime(GLIDE_DEFLATE_MS + 500)).not.toThrow()
      expect(Number(lensEl.style.getPropertyValue("--lq-lens-progress"))).toBe(0)
    } finally {
      vi.useRealTimers()
    }
  })
})

// ---------------------------------------------------------------------------
// 18. Ref type narrowing (charter §4) — the public `ref` is Ref<HTMLDivElement>
//     (the radiogroup root), rejecting a foreign-element ref at compile time.
// ---------------------------------------------------------------------------
describe("SegmentedControl — ref type narrowing", () => {
  it("accepts a Ref<HTMLDivElement> and type-rejects a foreign-element ref", () => {
    const divRef = createRef<HTMLDivElement>()
    const ok = (
      <SegmentedControl aria-label="View" ref={divRef}>
        {segs(ITEMS)}
      </SegmentedControl>
    )
    // A foreign HTML element ref (`HTMLButtonElement` is not structurally a
    // `<div>` — it lacks the deprecated `align`, unlike input/img) is a compile
    // error against the narrowed `ref?: Ref<HTMLDivElement>`.
    const buttonRef = createRef<HTMLButtonElement>()
    const bad = (
      // @ts-expect-error — ref must be Ref<HTMLDivElement>, not Ref<HTMLButtonElement> (charter §4 rule 1)
      <SegmentedControl aria-label="View" ref={buttonRef}>
        {segs(ITEMS)}
      </SegmentedControl>
    )
    expect(ok).toBeTruthy()
    expect(bad).toBeTruthy()
  })
})

// ---------------------------------------------------------------------------
// 19. Teardown (§8) — unmount mid-glide / mid-drag clears timers, no throw.
// ---------------------------------------------------------------------------
describe("SegmentedControl — teardown", () => {
  it("unmount mid-glide clears the deflate timer (no throw)", () => {
    vi.useFakeTimers()
    try {
      const { unmount } = render(labelled())
      fireEvent.click(screen.getByRole("radio", { name: "Week" })) // schedules the deflate
      unmount()
      expect(() => vi.advanceTimersByTime(GLIDE_DEFLATE_MS + 500)).not.toThrow()
    } finally {
      vi.useRealTimers()
    }
  })

  it("unmount mid-drag does not throw", () => {
    const { unmount } = render(labelled())
    const group = screen.getByRole("radiogroup", NAME)
    firePointer(group, "pointerDown", { clientX: 40 })
    firePointer(group, "pointerMove", { clientX: 120 })
    expect(() => unmount()).not.toThrow()
  })
})

// ---------------------------------------------------------------------------
// Coverage — early-return guards not reached by the behavioural suites above.
// ---------------------------------------------------------------------------
describe("SegmentedControl — guard coverage", () => {
  it("renders SegmentedControl.Item in isolation as null (segmented-control.tsx:151)", () => {
    // Item is a declarative marker: the parent reads its props via Children and
    // never mounts it. Rendered directly it must produce no DOM.
    const { container } = render(<SegmentedControl.Item value="solo">Solo</SegmentedControl.Item>)
    expect(container).toBeEmptyDOMElement()
  })

  it("ignores keyboard navigation while disabled (segmented-control.tsx:527)", () => {
    const onChange = vi.fn()
    render(labelled({ disabled: true, defaultValue: "day", onChange }))
    const group = screen.getByRole("radiogroup", NAME)
    fireEvent.keyDown(group, { key: "ArrowRight" })
    expect(onChange).not.toHaveBeenCalled()
  })

  it("ignores a pointer press that lands on a disabled segment (segmented-control.tsx:563)", () => {
    const onChange = vi.fn()
    render(
      <SegmentedControl aria-label="View" defaultValue="day" onChange={onChange}>
        {segs([
          { value: "day", label: "Day" },
          { value: "week", label: "Week", disabled: true },
          { value: "month", label: "Month" },
        ])}
      </SegmentedControl>,
    )
    const group = screen.getByRole("radiogroup", NAME)
    // The 300px track splits into three 100px segments; 150 lands in the
    // middle (disabled) one — the press must be ignored.
    firePointer(group, "pointerDown", { clientX: 150 })
    firePointer(group, "pointerUp", { clientX: 150 })
    expect(onChange).not.toHaveBeenCalled()
  })

  it("suppresses the input onChange while a pointer gesture is active (segmented-control.tsx:651)", () => {
    const onChange = vi.fn()
    render(labelled({ defaultValue: "day", onChange }))
    const group = screen.getByRole("radiogroup", NAME)
    // A pointerdown flags the gesture active (never released here), so a
    // subsequent radio change event is owned by the pointer path and ignored.
    firePointer(group, "pointerDown", { clientX: 40 })
    fireEvent.click(screen.getByRole("radio", { name: "Month" }))
    expect(onChange).not.toHaveBeenCalledWith("month")
  })
})

describeSegmentedControlContract("SegmentedControl", ({ items, ...props }) => (
  <SegmentedControl {...props} aria-label="Shared segments">
    {items.map((item) => (
      <SegmentedControl.Item key={item.value} value={item.value} disabled={item.disabled}>
        {item.label}
      </SegmentedControl.Item>
    ))}
  </SegmentedControl>
))
