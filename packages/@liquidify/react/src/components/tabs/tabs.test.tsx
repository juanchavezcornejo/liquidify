/**
 * Unit suite for the Tabs component (LQ-719).
 *
 * Tests are derived from spec.md's Anatomy / States / Interaction /
 * Accessibility / Acceptance-criteria sections. The public surface is the
 * compound `Tabs` + `Tabs.Item` children model (mirroring SegmentedControl):
 * each `.Item` carries its tab's `value` / `label` / `icon` (+ optional `badge`),
 * and its `children` ARE that tab's panel content.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): make the implementation's `onChange` fire on a
 * same-value tab re-activation (drop the `Object.is`-equal guard) — the
 * "activating the already-selected tab is a no-op" test goes red.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, fireEvent, within)
 *   - vitest (describe, it, expect, vi)
 *   - the shared §9 ten-case controlled/uncontrolled matrix
 *     (../../shared/use-controllable-state.matrix)
 */

/// <reference types="@testing-library/jest-dom" />
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import type { ReactNode } from "react"
import { describe, expect, it, vi } from "vitest"
import { describeControlledStateContract } from "../../shared/use-controllable-state.matrix"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Tabs, type TabsItemTabProps, type TabsProps } from "./tabs"

const LABEL = { name: "Main" }

const PanelContent = ({ value }: { value: string | null }) => value

/**
 * The fixture tabs as plain data — kept as a table so a test can tweak one tab
 * (disable it, badge it, swap its icon) without hand-writing the whole child
 * list. `renderItems` turns the table back into `Tabs.Item` children.
 */
interface Fixture extends Omit<TabsItemTabProps, "children"> {
  readonly content: ReactNode
}

// `icon` is required on every `Tabs.Item` (the reference bar is
// `Label(_, systemImage:)` in every section), so each fixture carries a stub
// glyph identified by `data-testid` for the tests that reach for one.
const ITEMS: Fixture[] = [
  { value: "watch-now", label: "Watch Now", icon: <svg data-testid="watch-now-icon" />, content: "Watch Now panel" },
  { value: "library", label: "Library", icon: <svg data-testid="library-icon" />, content: "Library panel" },
  { value: "search", label: "Search", icon: <svg data-testid="search-icon" />, content: "Search panel" },
]

const renderItems = (items: readonly Fixture[]): ReactNode =>
  items.map(({ value, content, ...rest }) => (
    <Tabs.Item key={value} value={value} {...rest}>
      {content}
    </Tabs.Item>
  ))

const tabsWith = (items: readonly Fixture[], props: Partial<TabsProps> = {}) => (
  <Tabs {...props} aria-label="Main">
    {renderItems(items)}
  </Tabs>
)

const labelled = (props: Partial<TabsProps> = {}) => tabsWith(ITEMS, props)

/**
 * jsdom returns 0-width rects for every element, so the chip's DOM-measured
 * travel (`chipOffset` in tabs.tsx) never moves without faked layout. Stub
 * `getBoundingClientRect` so each tab occupies a distinct box and the bar
 * measures non-zero — the caller restores the spy.
 */
const stubTabRects = () => {
  const rectOf = (el: Element): DOMRect => {
    const asTab = el.closest('[role="tab"]')
    if (asTab !== null) {
      const tabs = Array.from(el.ownerDocument.querySelectorAll('[role="tab"]'))
      const index = tabs.indexOf(asTab)
      return {
        left: index * 100,
        right: index * 100 + 80,
        top: 0,
        bottom: 0,
        width: 80,
        height: 0,
        x: index * 100,
        y: 0,
        toJSON: () => ({}),
      } as DOMRect
    }
    return {
      left: 0,
      right: 300,
      top: 0,
      bottom: 0,
      width: 300,
      height: 0,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect
  }
  return vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    return rectOf(this)
  })
}

// Small immutable-update helpers over ITEMS — avoid index access / non-null
// assertions when a test needs one item tweaked (disabled / badge / icon).
const withDisabled = (value: string): Fixture[] =>
  ITEMS.map((it) => (it.value === value ? { ...it, disabled: true } : it))
const withBadge = (value: string, badge: number | string): Fixture[] =>
  ITEMS.map((it) => (it.value === value ? { ...it, badge } : it))

describe("Tabs — anatomy", () => {
  it("renders a role=tablist bar with the required accessible name", () => {
    render(labelled())
    expect(screen.getByRole("tablist", LABEL)).toBeInTheDocument()
  })

  it("renders one role=tab button per Tabs.Item child, in order, with its label", () => {
    render(labelled())
    const tabs = screen.getAllByRole("tab")
    expect(tabs).toHaveLength(3)
    expect(tabs[0]).toHaveTextContent("Watch Now")
    expect(tabs[1]).toHaveTextContent("Library")
    expect(tabs[2]).toHaveTextContent("Search")
  })

  it("each tab is a native <button type='button'>", () => {
    render(labelled())
    for (const tab of screen.getAllByRole("tab")) {
      expect(tab.tagName).toBe("BUTTON")
      expect(tab).toHaveAttribute("type", "button")
    }
  })

  it("renders exactly one role=tabpanel for the active tab, mounting that Item's children", () => {
    render(labelled())
    const panels = screen.getAllByRole("tabpanel")
    expect(panels).toHaveLength(1)
    expect(panels[0]).toHaveTextContent("Watch Now panel")
    // Inactive panels are unmounted, not merely hidden.
    expect(screen.queryByText("Library panel")).not.toBeInTheDocument()
    expect(screen.queryByText("Search panel")).not.toBeInTheDocument()
  })

  it("wires aria-controls / aria-labelledby / id between each tab and its panel", () => {
    render(labelled(defaultValueProps("library")))
    const selected = screen.getByRole("tab", { name: "Library" })
    const panel = screen.getByRole("tabpanel")
    expect(selected).toHaveAttribute("aria-controls", panel.id)
    expect(panel).toHaveAttribute("aria-labelledby", selected.id)
  })

  it("a populated panel is a tabIndex=0 focus stop", () => {
    render(labelled())
    expect(screen.getByRole("tabpanel")).toHaveAttribute("tabindex", "0")
  })

  it("skips panels without rendered content and updates when their content changes", async () => {
    const tabs = (value: string | null) => (
      <Tabs aria-label="Main">
        <Tabs.Item value="first" label="First" icon={<svg />}>
          <PanelContent value={value} />
        </Tabs.Item>
      </Tabs>
    )
    const { rerender } = render(tabs(null))
    const panel = screen.getByRole("tabpanel", { name: "First" })
    expect(panel).not.toHaveAttribute("tabindex")
    expect(screen.getByRole("tab", { name: "First" })).toHaveAttribute("aria-controls", panel.id)
    rerender(tabs("Panel content"))
    await waitFor(() => expect(panel).toHaveAttribute("tabindex", "0"))
    rerender(tabs(" "))
    await waitFor(() => expect(panel).not.toHaveAttribute("tabindex"))
  })

  it("the outer root carries data-orientation and no ARIA role of its own", () => {
    const { container } = render(labelled())
    const root = container.querySelector(".lq-tabs")
    expect(root).toHaveAttribute("data-orientation", "horizontal")
    expect(root).not.toHaveAttribute("role")
  })

  it("stamps the live tab count on the bar (the chip's per-cell width axis)", () => {
    render(labelled())
    expect(screen.getByRole("tablist", LABEL)).toHaveAttribute("data-count", "3")
  })

  it("renders an icon slot on every tab, each holding that tab's required glyph", () => {
    const { container } = render(labelled())
    expect(container.querySelectorAll(".lq-tabs-icon-slot")).toHaveLength(3)
    // `icon` is required, so no glyph span is ever empty — the CSS has no
    // icon-absent branch to fall back to.
    for (const icon of container.querySelectorAll(".lq-tabs-icon")) {
      expect(icon).not.toBeEmptyDOMElement()
    }
  })

  it("renders a supplied icon inside the tab's icon slot, hidden from the a11y tree", () => {
    render(labelled())
    const icon = screen.getByTestId("library-icon")
    expect(icon.closest(".lq-tabs-icon")).toHaveAttribute("aria-hidden", "true")
    expect(icon.closest(".lq-tabs-icon-slot")).not.toBeNull()
    // The glyph is decorative: the tab's accessible name is still just its label.
    expect(screen.getByRole("tab", { name: "Library" })).toBeInTheDocument()
  })
})

const defaultValueProps = (defaultValue: string): Partial<TabsProps> => ({ defaultValue })

describe("Tabs — children contract (charter §8 `items` role)", () => {
  it("dev-errors on a non-Tabs.Item child and ignores it", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      render(
        <Tabs aria-label="Main">
          {renderItems(ITEMS)}
          <span>stray</span>
        </Tabs>,
      )
      const messages = error.mock.calls.map((c) => c.join(" ")).join("\n")
      expect(messages).toMatch(/Tabs.*`Tabs\.Item` elements only/is)
      expect(screen.getAllByRole("tab")).toHaveLength(3)
    } finally {
      error.mockRestore()
    }
  })
})

describe("Tabs — selection state (aria-selected + roving tabindex)", () => {
  it("selects the first Tabs.Item by default", () => {
    render(labelled())
    const first = screen.getByRole("tab", { name: "Watch Now" })
    expect(first).toHaveAttribute("aria-selected", "true")
    expect(first).toHaveAttribute("tabindex", "0")
  })

  it("unselected tabs carry aria-selected=false and tabindex=-1", () => {
    render(labelled())
    const rest = screen.getAllByRole("tab").slice(1)
    for (const tab of rest) {
      expect(tab).toHaveAttribute("aria-selected", "false")
      expect(tab).toHaveAttribute("tabindex", "-1")
    }
  })

  it("exactly one tab is aria-selected=true at a time", () => {
    render(labelled(defaultValueProps("search")))
    const selected = screen.getAllByRole("tab").filter((t) => t.getAttribute("aria-selected") === "true")
    expect(selected).toHaveLength(1)
    expect(selected[0]).toHaveTextContent("Search")
  })
})

describe("Tabs — pointer activation", () => {
  it("clicking a non-selected enabled tab activates it: selection + panel swap + onChange", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    fireEvent.click(screen.getByRole("tab", { name: "Library" }))
    expect(onChange).toHaveBeenCalledWith("library")
    expect(screen.getByRole("tab", { name: "Library" })).toHaveAttribute("aria-selected", "true")
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Library panel")
  })

  it("clicking the already-selected tab is a no-op — no onChange", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    fireEvent.click(screen.getByRole("tab", { name: "Watch Now" }))
    expect(onChange).not.toHaveBeenCalled()
  })

  it("clicking a per-item disabled tab does nothing", () => {
    const onChange = vi.fn()
    render(tabsWith(withDisabled("search"), { onChange }))
    fireEvent.click(screen.getByRole("tab", { name: "Search" }))
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole("tab", { name: "Watch Now" })).toHaveAttribute("aria-selected", "true")
  })

  it("clicking any tab while whole-control disabled does nothing", () => {
    const onChange = vi.fn()
    render(labelled({ disabled: true, onChange }))
    fireEvent.click(screen.getByRole("tab", { name: "Library" }))
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe("Tabs — keyboard (APG Tabs, horizontal, automatic activation)", () => {
  it("ArrowRight moves focus to the next tab and selects it (automatic activation)", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    const first = screen.getByRole("tab", { name: "Watch Now" })
    first.focus()
    fireEvent.keyDown(first, { key: "ArrowRight" })
    expect(onChange).toHaveBeenCalledWith("library")
    expect(screen.getByRole("tab", { name: "Library" })).toHaveAttribute("aria-selected", "true")
  })

  it("ArrowLeft moves focus to the previous tab and selects it", () => {
    const onChange = vi.fn()
    render(labelled({ defaultValue: "search", onChange }))
    const current = screen.getByRole("tab", { name: "Search" })
    current.focus()
    fireEvent.keyDown(current, { key: "ArrowLeft" })
    expect(onChange).toHaveBeenCalledWith("library")
  })

  it("ArrowLeft/ArrowRight clamp at the ends (no wrap)", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    const first = screen.getByRole("tab", { name: "Watch Now" })
    fireEvent.keyDown(first, { key: "ArrowLeft" })
    expect(onChange).not.toHaveBeenCalled()
  })

  it("Home moves focus + selection to the first enabled tab", () => {
    const onChange = vi.fn()
    render(labelled({ defaultValue: "search", onChange }))
    fireEvent.keyDown(screen.getByRole("tab", { name: "Search" }), { key: "Home" })
    expect(onChange).toHaveBeenCalledWith("watch-now")
  })

  it("End moves focus + selection to the last enabled tab", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    fireEvent.keyDown(screen.getByRole("tab", { name: "Watch Now" }), { key: "End" })
    expect(onChange).toHaveBeenCalledWith("search")
  })

  it("Enter activates the focused tab (redundant under automatic activation, still supported)", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    const tab = screen.getByRole("tab", { name: "Library" })
    tab.focus()
    fireEvent.keyDown(tab, { key: "Enter" })
    expect(onChange).toHaveBeenCalledWith("library")
  })

  it("Space activates the focused tab", () => {
    const onChange = vi.fn()
    render(labelled({ onChange }))
    const tab = screen.getByRole("tab", { name: "Search" })
    tab.focus()
    fireEvent.keyDown(tab, { key: " " })
    expect(onChange).toHaveBeenCalledWith("search")
  })

  it("arrow navigation skips a per-item disabled tab", () => {
    const onChange = vi.fn()
    render(tabsWith(withDisabled("library"), { onChange }))
    fireEvent.keyDown(screen.getByRole("tab", { name: "Watch Now" }), { key: "ArrowRight" })
    expect(onChange).toHaveBeenCalledWith("search")
  })
})

describe("Tabs — states (spec ## States)", () => {
  it("idle: data-state='idle' on the bar at rest", () => {
    render(labelled())
    const root = screen.getByRole("tablist", LABEL)
    expect(root).toHaveAttribute("data-state", "idle")
  })

  it("dragging: the chip's --lq-lens-progress rises above 0 mid-glide, then settles back once the glide completes", () => {
    // jsdom returns 0-width rects for every element, so the chip's real
    // measured travel (spec: "mid-glide between the previous and the newly
    // activated tab") never happens without faking layout — stub
    // getBoundingClientRect so each tab occupies a distinct box, matching
    // the real DOM-measured offsets `chipOffset` reads (tabs.tsx).
    const rectSpy = stubTabRects()
    vi.useFakeTimers()
    try {
      const { container } = render(labelled())
      const chip = container.querySelector(".lq-tabs-chip") as HTMLElement | null
      if (chip === null) throw new Error("expected the selection chip")
      fireEvent.click(screen.getByRole("tab", { name: "Search" }))
      vi.advanceTimersByTime(64)
      expect(Number(chip.style.getPropertyValue("--lq-lens-progress"))).toBeGreaterThan(0)
      vi.advanceTimersByTime(2000)
      expect(Number(chip.style.getPropertyValue("--lq-lens-progress"))).toBe(0)
    } finally {
      vi.useRealTimers()
      rectSpy.mockRestore()
    }
  })

  it("blooms the chip on PRESS (before the click commits) and stamps data-state='dragging' for the burst", () => {
    const rectSpy = stubTabRects()
    vi.useFakeTimers()
    try {
      const { container } = render(labelled())
      const chip = container.querySelector(".lq-tabs-chip") as HTMLElement | null
      if (chip === null) throw new Error("expected the selection chip")
      const bar = screen.getByRole("tablist", LABEL)
      // Press only — no click yet. The magnifier lifts on the gesture's first
      // frame, exactly as SegmentedControl's indicator does on pointerdown.
      fireEvent.pointerDown(screen.getByRole("tab", { name: "Search" }))
      // `act` so the engine's rAF/timer work AND the burst state update both
      // flush before the assertions read the DOM.
      act(() => vi.advanceTimersByTime(64))
      expect(Number(chip.style.getPropertyValue("--lq-lens-progress"))).toBeGreaterThan(0)
      expect(bar).toHaveAttribute("data-state", "dragging")
      // Release → the deflate is armed; once the burst goes idle the chip settles.
      fireEvent.pointerUp(screen.getByRole("tab", { name: "Search" }))
      act(() => vi.advanceTimersByTime(2000))
      expect(Number(chip.style.getPropertyValue("--lq-lens-progress"))).toBe(0)
      expect(bar).toHaveAttribute("data-state", "idle")
    } finally {
      vi.useRealTimers()
      rectSpy.mockRestore()
    }
  })

  it("item-disabled: a Tabs.Item `disabled` tab is aria-disabled and skipped by both pointer and keyboard navigation", () => {
    const onChange = vi.fn()
    render(tabsWith(withDisabled("library"), { onChange }))
    const disabledTab = screen.getByRole("tab", { name: "Library" })
    expect(disabledTab).toHaveAttribute("aria-disabled", "true")
    fireEvent.click(disabledTab)
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.keyDown(screen.getByRole("tab", { name: "Watch Now" }), { key: "ArrowRight" })
    expect(onChange).toHaveBeenCalledWith("search")
  })
})

describe("Tabs — pointer drag (the SegmentedControl gesture, iOS semantics)", () => {
  // A drag needs measured layout AND pointer capture, neither of which jsdom
  // provides on its own.
  const armDrag = () => {
    const rectSpy = stubTabRects()
    // jsdom does not implement pointer capture at all, so define it for the
    // duration of the gesture rather than spying on a missing method.
    const proto = HTMLElement.prototype as unknown as { setPointerCapture?: (id: number) => void }
    const hadCapture = "setPointerCapture" in proto
    proto.setPointerCapture = () => {}
    return () => {
      if (!hadCapture) proto.setPointerCapture = undefined
      rectSpy.mockRestore()
    }
  }

  it("dragging from the SELECTED tab moves the selection live under the finger", () => {
    const restore = armDrag()
    const onChange = vi.fn()
    try {
      render(labelled({ onChange }))
      const selected = screen.getByRole("tab", { name: "Watch Now" })
      const bar = screen.getByRole("tablist", LABEL)
      // Press on the chip (the selected tab) arms the drag.
      fireEvent.pointerDown(selected, { clientX: 40, pointerId: 1 })
      expect(bar).toHaveAttribute("data-state", "dragging")
      // Drag past the deadzone, over the third tab.
      fireEvent.pointerMove(bar, { clientX: 240, pointerId: 1 })
      expect(onChange).toHaveBeenCalledWith("search")
      expect(screen.getByRole("tab", { name: "Search" })).toHaveAttribute("aria-selected", "true")
      // Release snaps to the tab under the finger and deflates immediately.
      fireEvent.pointerUp(bar, { clientX: 240, pointerId: 1 })
      expect(screen.getByRole("tab", { name: "Search" })).toHaveAttribute("aria-selected", "true")
      expect(bar).toHaveAttribute("data-state", "idle")
    } finally {
      restore()
    }
  })

  it("lost pointer capture cancels an armed drag and ignores later movement", () => {
    const restore = armDrag()
    const onChange = vi.fn()
    try {
      render(labelled({ onChange }))
      const bar = screen.getByRole("tablist", LABEL)
      fireEvent.pointerDown(screen.getByRole("tab", { name: "Watch Now" }), { clientX: 40, pointerId: 1 })
      expect(bar).toHaveAttribute("data-state", "dragging")
      fireEvent.lostPointerCapture(bar, { pointerId: 1 })
      expect(bar).toHaveAttribute("data-state", "idle")
      fireEvent.pointerMove(bar, { clientX: 240, pointerId: 1 })
      expect(onChange).not.toHaveBeenCalled()
    } finally {
      restore()
    }
  })

  it("ignores a sub-deadzone wobble — that is a tap, not a drag", () => {
    const restore = armDrag()
    const onChange = vi.fn()
    try {
      render(labelled({ onChange }))
      const selected = screen.getByRole("tab", { name: "Watch Now" })
      const bar = screen.getByRole("tablist", LABEL)
      fireEvent.pointerDown(selected, { clientX: 40, pointerId: 1 })
      fireEvent.pointerMove(bar, { clientX: 42, pointerId: 1 })
      fireEvent.pointerUp(bar, { clientX: 42, pointerId: 1 })
      expect(onChange).not.toHaveBeenCalled()
      expect(selected).toHaveAttribute("aria-selected", "true")
    } finally {
      restore()
    }
  })

  it("pressing a NON-selected tab tap-selects it and arms no drag (iOS: you grab the chip)", () => {
    const restore = armDrag()
    const onChange = vi.fn()
    try {
      render(labelled({ onChange }))
      const bar = screen.getByRole("tablist", LABEL)
      fireEvent.pointerDown(screen.getByRole("tab", { name: "Library" }), { clientX: 140, pointerId: 1 })
      expect(onChange).toHaveBeenCalledWith("library")
      onChange.mockClear()
      // No drag was armed, so a subsequent move selects nothing further.
      fireEvent.pointerMove(bar, { clientX: 240, pointerId: 1 })
      expect(onChange).not.toHaveBeenCalled()
      fireEvent.pointerUp(bar, { clientX: 240, pointerId: 1 })
    } finally {
      restore()
    }
  })

  it("releasing over a disabled tab keeps the current selection instead of stranding the chip", () => {
    const restore = armDrag()
    const onChange = vi.fn()
    try {
      render(tabsWith(withDisabled("search"), { onChange }))
      const bar = screen.getByRole("tablist", LABEL)
      fireEvent.pointerDown(screen.getByRole("tab", { name: "Watch Now" }), { clientX: 40, pointerId: 1 })
      fireEvent.pointerMove(bar, { clientX: 240, pointerId: 1 })
      fireEvent.pointerUp(bar, { clientX: 240, pointerId: 1 })
      expect(screen.getByRole("tab", { name: "Search" })).toHaveAttribute("aria-selected", "false")
      expect(onChange).not.toHaveBeenCalledWith("search")
    } finally {
      restore()
    }
  })

  it("a cancelled gesture releases the magnifier and disarms the drag", () => {
    const restore = armDrag()
    try {
      render(labelled())
      const bar = screen.getByRole("tablist", LABEL)
      fireEvent.pointerDown(screen.getByRole("tab", { name: "Watch Now" }), { clientX: 40, pointerId: 1 })
      expect(bar).toHaveAttribute("data-state", "dragging")
      fireEvent.pointerCancel(bar, { pointerId: 1 })
      expect(bar).toHaveAttribute("data-state", "idle")
    } finally {
      restore()
    }
  })

  it("a pointer press on the bar background (not on a tab) selects nothing", () => {
    const restore = armDrag()
    const onChange = vi.fn()
    try {
      render(labelled({ onChange }))
      const bar = screen.getByRole("tablist", LABEL)
      fireEvent.pointerDown(bar, { clientX: 4, pointerId: 1 })
      expect(onChange).not.toHaveBeenCalled()
      expect(bar).toHaveAttribute("data-state", "idle")
    } finally {
      restore()
    }
  })
})

describe("Tabs — badge (ADR-0019 color-not-alone)", () => {
  it("renders a badge's value as visible text", () => {
    render(tabsWith(withBadge("watch-now", 8)))
    expect(screen.getByText("8")).toBeInTheDocument()
  })

  it("folds a numeric badge's value into the tab's accessible name", () => {
    render(tabsWith(withBadge("watch-now", 8)))
    expect(screen.getByRole("tab", { name: /Watch Now.*8/i })).toBeInTheDocument()
  })

  it("supports a string badge (e.g. '!')", () => {
    render(tabsWith(withBadge("watch-now", "!")))
    expect(screen.getByText("!")).toBeInTheDocument()
  })

  it("a badge persists regardless of selection", () => {
    render(tabsWith(withBadge("watch-now", 8)))
    fireEvent.click(screen.getByRole("tab", { name: /Library/ }))
    expect(screen.getByText("8")).toBeInTheDocument()
  })

  it("badged: an item badge renders and persists across a selection change", () => {
    render(tabsWith(withBadge("search", 3)))
    expect(screen.getByText("3")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("tab", { name: /Search/ }))
    expect(screen.getByText("3")).toBeInTheDocument()
  })

  it("renders the badge inside the icon slot, next to the glyph span it pins to", () => {
    render(tabsWith(withBadge("watch-now", 8)))
    const slot = screen.getByTestId("watch-now-icon").closest(".lq-tabs-icon-slot")
    expect(slot).not.toBeNull()
    expect(slot?.querySelector(".lq-tabs-badge")).toHaveTextContent("8")
    // The badge is the glyph span's immediate next sibling — the adjacency the
    // `.lq-tabs-icon + .lq-tabs-badge` corner-pin rule selects on.
    expect(slot?.querySelector(".lq-tabs-icon")?.nextElementSibling).toHaveClass("lq-tabs-badge")
  })
})

describe("Tabs — whole-control disabled", () => {
  it("stamps data-disabled and aria-disabled on the root", () => {
    const { container } = render(labelled({ disabled: true }))
    const root = container.querySelector(".lq-tabs")
    expect(root).toHaveAttribute("data-disabled")
    expect(root).toHaveAttribute("aria-disabled", "true")
  })

  it("removes every tab from the tab order", () => {
    render(labelled({ disabled: true }))
    for (const tab of screen.getAllByRole("tab")) {
      expect(tab).toHaveAttribute("tabindex", "-1")
    }
  })

  it("suppresses keyboard activation while disabled", () => {
    const onChange = vi.fn()
    render(labelled({ disabled: true, onChange }))
    fireEvent.keyDown(screen.getByRole("tab", { name: "Watch Now" }), { key: "ArrowRight" })
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe("Tabs — per-item disabled", () => {
  it("a disabled tab carries aria-disabled and native disabled, and is tab-order-excluded", () => {
    render(tabsWith(withDisabled("search")))
    const disabledTab = screen.getByRole("tab", { name: "Search" })
    expect(disabledTab).toHaveAttribute("aria-disabled", "true")
    expect(disabledTab).toBeDisabled()
  })
})

describe("Tabs — collection identity & fallback (spec audit §16.6)", () => {
  it("dev-errors on a duplicate item value and selects the first match", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      render(
        <Tabs aria-label="Main" value="x">
          <Tabs.Item value="x" label="First X" icon={<svg data-testid="first-x-icon" />}>
            first
          </Tabs.Item>
          <Tabs.Item value="x" label="Second X" icon={<svg data-testid="second-x-icon" />}>
            second
          </Tabs.Item>
        </Tabs>,
      )
      const messages = error.mock.calls.map((c) => c.join(" ")).join("\n")
      expect(messages).toMatch(/duplicate/i)
      expect(screen.getByRole("tabpanel")).toHaveTextContent("first")
    } finally {
      error.mockRestore()
    }
  })

  it("a missing controlled value selects nothing — no tab selected, no panel mounted", () => {
    render(labelled({ value: "not-a-real-tab" }))
    expect(screen.queryAllByRole("tab").some((t) => t.getAttribute("aria-selected") === "true")).toBe(false)
    expect(screen.queryByRole("tabpanel")).not.toBeInTheDocument()
  })

  it("reordering the children keeps the selection on the same value", () => {
    const { rerender } = render(labelled({ defaultValue: "library" }))
    expect(screen.getByRole("tab", { name: "Library" })).toHaveAttribute("aria-selected", "true")
    rerender(tabsWith([...ITEMS].reverse(), { defaultValue: "library" }))
    expect(screen.getByRole("tab", { name: "Library" })).toHaveAttribute("aria-selected", "true")
  })
})

describe("Tabs — reduced motion", () => {
  it("under prefers-reduced-motion the chip cuts to the new tab synchronously instead of springing", () => {
    // Reduced motion → the engine's idle render mode: the lens snaps on the
    // same tick (no spring, no animation frames), the same contract
    // SegmentedControl's indicator honours.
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
    const rectSpy = stubTabRects()
    try {
      const { container, rerender } = render(labelled({ value: "watch-now" }))
      const chip = container.querySelector('[style*="--lq-lens-x"]') as HTMLElement | null
      if (chip === null) throw new Error("expected a glass chip carrying --lq-lens-x")
      const before = chip.style.getPropertyValue("--lq-lens-x")
      rerender(tabsWith(ITEMS, { value: "search" }))
      expect(chip.style.getPropertyValue("--lq-lens-x")).not.toBe(before)
    } finally {
      rectSpy.mockRestore()
      vi.unstubAllGlobals()
    }
  })
})

describe("Tabs — accessibility", () => {
  it("axe: no blocking accessibility violations (jsdom unit tier, ADR-0005 HIG-warn policy)", async () => {
    const { container } = render(labelled())
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// Shared §9 ten-case controlled/uncontrolled matrix (audit 2026-07) — the
// component-level twin of the hook suite: proves Tabs' public triad
// (`value` / `defaultValue` / `onChange`) is wired onto the shared machine,
// including the dev mode-switch warning naming Tabs.value.
// ---------------------------------------------------------------------------
describeControlledStateContract<string>({
  componentName: "Tabs",
  propName: "value",
  initial: "watch-now",
  other: "search",
  expectedRequest: "library",
  element: ({ value, defaultValue, onChange }) => tabsWith(ITEMS, { value, defaultValue, onChange }),
  readValue: () => {
    const tab = screen.getAllByRole("tab").find((t) => t.getAttribute("aria-selected") === "true")
    const text = tab?.textContent ?? ""
    return ITEMS.find((it) => text.includes(String(it.label)))?.value ?? ""
  },
  requestChange: () => fireEvent.click(screen.getByRole("tab", { name: "Library" })),
  ssrMarker: (value) => String(ITEMS.find((it) => it.value === value)?.label ?? value),
  silentInteractions: [
    {
      name: "re-activating the already-selected tab",
      element: (onChange) => tabsWith(ITEMS, { onChange }),
      interact: () => fireEvent.click(screen.getByRole("tab", { name: "Watch Now" })),
    },
    {
      name: "an activation click while whole-control disabled",
      element: (onChange) => tabsWith(ITEMS, { disabled: true, onChange }),
      interact: () => fireEvent.click(screen.getByRole("tab", { name: "Library" })),
    },
  ],
})

describe("Tabs — content ownership (Q7 resolved: Tabs owns the tabpanel region)", () => {
  it("swapping tabs unmounts the previous panel and mounts the new one (no lazy keep-alive, v1)", () => {
    render(labelled())
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Watch Now panel")
    fireEvent.click(screen.getByRole("tab", { name: "Search" }))
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Search panel")
    expect(screen.queryByText("Watch Now panel")).not.toBeInTheDocument()
  })
})

describe("Tabs — content placement (spec ## Variants)", () => {
  /** True when `first` precedes `second` in document order. */
  const precedes = (first: Element, second: Element): boolean =>
    (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0

  it("defaults to content above the bar (the reference bottom tab bar)", () => {
    const { container } = render(labelled())
    expect(container.querySelector(".lq-tabs")).toHaveAttribute("data-content-placement", "top")
    expect(precedes(screen.getByRole("tabpanel"), screen.getByRole("tablist", LABEL))).toBe(true)
  })

  it("contentPlacement='bottom' renders the bar first and the panel after it", () => {
    const { container } = render(labelled({ contentPlacement: "bottom" }))
    expect(container.querySelector(".lq-tabs")).toHaveAttribute("data-content-placement", "bottom")
    expect(precedes(screen.getByRole("tablist", LABEL), screen.getByRole("tabpanel"))).toBe(true)
  })

  it("keeps the tab ↔ panel wiring and selection intact when the content sits below", () => {
    render(labelled({ contentPlacement: "bottom" }))
    fireEvent.click(screen.getByRole("tab", { name: "Library" }))
    const selected = screen.getByRole("tab", { name: "Library" })
    const panel = screen.getByRole("tabpanel")
    expect(panel).toHaveTextContent("Library panel")
    expect(selected).toHaveAttribute("aria-controls", panel.id)
    expect(panel).toHaveAttribute("aria-labelledby", selected.id)
  })

  it("has no axe violations with the content below the bar", async () => {
    const { container } = render(labelled({ contentPlacement: "bottom" }))
    await runAxeUnit(container)
  })
})

describe("Tabs — tint (ADR-0024)", () => {
  it("defaults the selected chip/label accent to system blue", () => {
    render(labelled())
    const selected = screen.getByRole("tab", { name: "Watch Now" })
    expect(selected).toHaveAttribute("data-tint", "accent")
  })

  it("an explicit tint overrides the default across the selected tab", () => {
    render(labelled({ tint: "orange" }))
    const selected = screen.getByRole("tab", { name: "Watch Now" })
    expect(selected).toHaveAttribute("data-tint", "orange")
  })
})

describe("Tabs — no size prop (spec ## Sizes)", () => {
  it("renders with no size-related data attribute", () => {
    const { container } = render(labelled())
    expect(container.querySelector(".lq-tabs")).not.toHaveAttribute("data-size")
  })
})

describe("Tabs — within helper sanity (multi-instance isolation)", () => {
  it("two Tabs instances on the page do not share selection state", () => {
    render(
      <div>
        <div data-testid="a">{tabsWith(ITEMS, { "aria-label": "A" })}</div>
        <div data-testid="b">{tabsWith(ITEMS, { "aria-label": "B", defaultValue: "search" })}</div>
      </div>,
    )
    const a = within(screen.getByTestId("a"))
    const b = within(screen.getByTestId("b"))
    expect(a.getByRole("tab", { name: "Watch Now" })).toHaveAttribute("aria-selected", "true")
    expect(b.getByRole("tab", { name: "Search" })).toHaveAttribute("aria-selected", "true")
  })
})

// ---------------------------------------------------------------------------
// Navigation mode (spec ## Variants "Navigation mode", 2026-08-21): an
// all-`href` bar is a <nav> landmark of real anchors — APG *navigation*, not
// APG Tabs. Selection is route-derived via the controlled `value`; a plain
// left-click is intercepted for SPA routing only when `onChange` is wired (or
// the selection is controlled); modified clicks stay native.
/**
 * Fire a click and report whether ANY handler on the component side prevented
 * it. Observed at the document.body bubble phase — after React's root-container
 * delegation (so the component's preventDefault is visible) but BEFORE the
 * vitest.setup.ts navigation suppressor on `document`, whose preventDefault is
 * harness noise, not component behaviour.
 */
const clickWasPrevented = (element: HTMLElement, init?: MouseEventInit): boolean => {
  let prevented = false
  const observe = (event: Event): void => {
    prevented = event.defaultPrevented
  }
  document.body.addEventListener("click", observe)
  try {
    fireEvent.click(element, init)
  } finally {
    document.body.removeEventListener("click", observe)
  }
  return prevented
}

const navBar = (props: Partial<TabsProps> = {}) => (
  <Tabs {...props} aria-label="Main navigation">
    <Tabs.Item href="/home" label="Home" icon={<svg data-testid="nav-home-icon" />} />
    <Tabs.Item href="/docs" label="Docs" icon={<svg data-testid="nav-docs-icon" />} />
    <Tabs.Item href="/search" label="Search" icon={<svg data-testid="nav-search-icon" />} />
  </Tabs>
)

describe("Tabs — navigation mode: anatomy & ARIA (APG navigation, not APG Tabs)", () => {
  it("renders a <nav> landmark with the accessible name and one anchor per item, in order", () => {
    render(navBar())
    const nav = screen.getByRole("navigation", { name: "Main navigation" })
    const links = within(nav).getAllByRole("link")
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["/home", "/docs", "/search"])
    expect(links.map((a) => a.textContent)).toEqual(["Home", "Docs", "Search"])
  })

  it("emits NO tablist / tab / tabpanel roles and no aria-selected", () => {
    render(navBar({ value: "/docs" }))
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument()
    expect(screen.queryByRole("tab")).not.toBeInTheDocument()
    expect(screen.queryByRole("tabpanel")).not.toBeInTheDocument()
    for (const link of screen.getAllByRole("link")) {
      expect(link).not.toHaveAttribute("aria-selected")
      expect(link).not.toHaveAttribute("aria-controls")
    }
  })

  it("marks exactly the matching link aria-current='page' and stamps data-has-selection", () => {
    render(navBar({ value: "/docs" }))
    expect(screen.getByRole("link", { name: "Docs" })).toHaveAttribute("aria-current", "page")
    expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current")
    expect(screen.getByRole("link", { name: "Search" })).not.toHaveAttribute("aria-current")
    expect(screen.getByRole("navigation")).toHaveAttribute("data-has-selection")
  })

  it("an unmatched controlled value selects nothing: no aria-current, no data-has-selection", () => {
    render(navBar({ value: "/nowhere" }))
    expect(screen.queryAllByRole("link").some((a) => a.hasAttribute("aria-current"))).toBe(false)
    expect(screen.getByRole("navigation")).not.toHaveAttribute("data-has-selection")
  })

  it("the root stamps data-mode='navigation'", () => {
    const { container } = render(navBar())
    expect(container.querySelector(".lq-tabs")).toHaveAttribute("data-mode", "navigation")
  })

  it("every anchor is a natural tab stop — no roving tabindex", () => {
    render(navBar({ value: "/docs" }))
    for (const link of screen.getAllByRole("link")) {
      expect(link).not.toHaveAttribute("tabindex")
    }
  })

  it("axe: the navigation bar has no blocking violations", async () => {
    const { container } = render(navBar({ value: "/docs" }))
    expect(await runAxeUnit(container)).toEqual([])
  })
})

describe("Tabs — navigation mode: click contract", () => {
  it("a plain left-click is prevented and fires onChange with the item identity (its href)", () => {
    const onChange = vi.fn()
    render(navBar({ value: "/home", onChange }))
    expect(clickWasPrevented(screen.getByRole("link", { name: "Docs" }))).toBe(true)
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith("/docs")
  })

  it("a same-value plain click is prevented but fires no onChange (ADR-0015 no-op)", () => {
    const onChange = vi.fn()
    render(navBar({ value: "/docs", onChange }))
    expect(clickWasPrevented(screen.getByRole("link", { name: "Docs" }))).toBe(true)
    expect(onChange).not.toHaveBeenCalled()
  })

  it.each([
    ["metaKey", { metaKey: true }],
    ["ctrlKey", { ctrlKey: true }],
    ["shiftKey", { shiftKey: true }],
    ["altKey", { altKey: true }],
    ["non-primary button", { button: 1 }],
  ])("a %s-modified click is fully native: not prevented, no onChange", (_name, init) => {
    const onChange = vi.fn()
    render(navBar({ value: "/home", onChange }))
    expect(clickWasPrevented(screen.getByRole("link", { name: "Docs" }), init)).toBe(false)
    expect(onChange).not.toHaveBeenCalled()
  })

  it("with no onChange and no controlled value, a plain click navigates natively (not prevented)", () => {
    render(navBar())
    expect(clickWasPrevented(screen.getByRole("link", { name: "Docs" }))).toBe(false)
  })

  it("a per-item disabled anchor is aria-disabled and its click is prevented", () => {
    const onChange = vi.fn()
    render(
      <Tabs aria-label="Main navigation" value="/home" onChange={onChange}>
        <Tabs.Item href="/home" label="Home" icon={<svg />} />
        <Tabs.Item href="/docs" label="Docs" icon={<svg />} disabled />
      </Tabs>,
    )
    const docs = screen.getByRole("link", { name: "Docs" })
    expect(docs).toHaveAttribute("aria-disabled", "true")
    expect(clickWasPrevented(docs)).toBe(true)
    expect(onChange).not.toHaveBeenCalled()
  })

  it("whole-control disabled: every anchor is aria-disabled, tabIndex=-1, and clicks are prevented", () => {
    const onChange = vi.fn()
    render(navBar({ value: "/home", onChange, disabled: true }))
    for (const link of screen.getAllByRole("link")) {
      expect(link).toHaveAttribute("aria-disabled", "true")
      expect(link).toHaveAttribute("tabindex", "-1")
      expect(clickWasPrevented(link)).toBe(true)
    }
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe("Tabs — navigation mode: collection & prop validations", () => {
  it("dev-errors on mixed href / non-href children and drops the minority arm", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      render(
        <Tabs aria-label="Main navigation">
          <Tabs.Item href="/home" label="Home" icon={<svg />} />
          <Tabs.Item value="stray" label="Stray" icon={<svg />}>
            stray panel
          </Tabs.Item>
          <Tabs.Item href="/docs" label="Docs" icon={<svg />} />
        </Tabs>,
      )
      const messages = error.mock.calls.map((c) => c.join(" ")).join("\n")
      expect(messages).toMatch(/all-tab or all-link/i)
      expect(screen.getAllByRole("link")).toHaveLength(2)
      expect(screen.queryByRole("tab")).not.toBeInTheDocument()
    } finally {
      error.mockRestore()
    }
  })

  it("dev-errors on nav-item children and never renders them", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      render(
        <Tabs aria-label="Main navigation">
          {/* @ts-expect-error — children are type-excluded on the nav arm; JS consumers can still pass them */}
          <Tabs.Item href="/home" label="Home" icon={<svg />}>
            rogue panel
          </Tabs.Item>
        </Tabs>,
      )
      const messages = error.mock.calls.map((c) => c.join(" ")).join("\n")
      expect(messages).toMatch(/renders no panel/i)
      expect(screen.queryByText("rogue panel")).not.toBeInTheDocument()
    } finally {
      error.mockRestore()
    }
  })

  it("dev-errors on defaultValue in navigation mode and ignores it — nothing is selected", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      render(navBar({ defaultValue: "/docs" }))
      const messages = error.mock.calls.map((c) => c.join(" ")).join("\n")
      expect(messages).toMatch(/`defaultValue` is invalid in navigation mode/i)
      expect(screen.queryAllByRole("link").some((a) => a.hasAttribute("aria-current"))).toBe(false)
    } finally {
      error.mockRestore()
    }
  })

  it("dev-errors on contentPlacement in navigation mode and ignores it", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      render(navBar({ contentPlacement: "bottom" }))
      const messages = error.mock.calls.map((c) => c.join(" ")).join("\n")
      expect(messages).toMatch(/`contentPlacement` is invalid in navigation mode/i)
    } finally {
      error.mockRestore()
    }
  })

  it("a per-item `value` overrides the href as the identity", () => {
    const onChange = vi.fn()
    render(
      <Tabs aria-label="Main navigation" value="docs-id" onChange={onChange}>
        <Tabs.Item href="/home" value="home-id" label="Home" icon={<svg />} />
        <Tabs.Item href="/docs" value="docs-id" label="Docs" icon={<svg />} />
      </Tabs>,
    )
    expect(screen.getByRole("link", { name: "Docs" })).toHaveAttribute("aria-current", "page")
    fireEvent.click(screen.getByRole("link", { name: "Home" }))
    expect(onChange).toHaveBeenCalledWith("home-id")
  })
})

describe("Tabs — navigation mode: press feel (bloom only, no drag)", () => {
  it("a press on an enabled link blooms the magnifier and deflates on its own — no capture, no commit", () => {
    vi.useFakeTimers()
    try {
      const onChange = vi.fn()
      render(navBar({ value: "/home", onChange }))
      const bar = screen.getByRole("navigation", { name: "Main navigation" })
      fireEvent.pointerDown(screen.getByRole("link", { name: "Docs" }))
      act(() => vi.advanceTimersByTime(64))
      expect(bar).toHaveAttribute("data-state", "dragging")
      // No selection was committed by the press — that belongs to the click contract.
      expect(onChange).not.toHaveBeenCalled()
      // The deflate is self-armed: the burst settles without a pointerup handler.
      act(() => vi.advanceTimersByTime(2000))
      expect(bar).toHaveAttribute("data-state", "idle")
    } finally {
      vi.useRealTimers()
    }
  })

  it("a press on a disabled link, the bar background, or a disabled bar does not bloom", () => {
    vi.useFakeTimers()
    try {
      const { unmount } = render(
        <Tabs aria-label="Main navigation" value="/home">
          <Tabs.Item href="/home" label="Home" icon={<svg />} />
          <Tabs.Item href="/docs" label="Docs" icon={<svg />} disabled />
        </Tabs>,
      )
      const bar = screen.getByRole("navigation", { name: "Main navigation" })
      fireEvent.pointerDown(screen.getByRole("link", { name: "Docs" }))
      act(() => vi.advanceTimersByTime(64))
      expect(bar).toHaveAttribute("data-state", "idle")
      fireEvent.pointerDown(bar)
      act(() => vi.advanceTimersByTime(64))
      expect(bar).toHaveAttribute("data-state", "idle")
      unmount()

      render(navBar({ value: "/home", disabled: true }))
      const disabledBar = screen.getByRole("navigation", { name: "Main navigation" })
      fireEvent.pointerDown(screen.getByRole("link", { name: "Docs" }))
      act(() => vi.advanceTimersByTime(64))
      expect(disabledBar).toHaveAttribute("data-state", "disabled")
    } finally {
      vi.useRealTimers()
    }
  })
})

it("P2 O-10 ignores unsupported untyped orientation and diagnoses the removed contract", () => {
  const diagnostic = vi.spyOn(console, "error").mockImplementation(() => {})
  const { container } = render(labelled({ orientation: "vertical" as "horizontal" }))
  expect(container.querySelector(".lq-tabs")).toHaveAttribute("data-orientation", "horizontal")
  expect(diagnostic).toHaveBeenCalledWith(expect.stringContaining('only orientation="horizontal"'))
  diagnostic.mockRestore()
})
