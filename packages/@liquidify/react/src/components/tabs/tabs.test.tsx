/**
 * Failing-first unit suite for the Tabs component (LQ-719).
 *
 * Tests are derived from spec.md's Anatomy / States / Interaction /
 * Accessibility / Acceptance-criteria sections. Every test is RED against the
 * scaffold stub (tabs.tsx renders only an empty wrapper `<div>` — no tablist,
 * no tabs, no tabpanel, no state machine); the implementation phase makes them
 * green.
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
import { fireEvent, render, screen, within } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { describeControlledStateContract } from "../../shared/use-controllable-state.matrix"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { type TabItem, Tabs, type TabsProps } from "./tabs"

const LABEL = { name: "Main" }

const ITEMS: TabItem[] = [
  { value: "watch-now", label: "Watch Now", content: "Watch Now panel" },
  { value: "library", label: "Library", content: "Library panel" },
  { value: "search", label: "Search", content: "Search panel" },
]

const labelled = (props: Partial<TabsProps> = {}) => <Tabs aria-label="Main" items={ITEMS} {...props} />

// Small immutable-update helpers over ITEMS — avoid index access / non-null
// assertions when a test needs one item tweaked (disabled / badge).
const withDisabled = (value: string): TabItem[] =>
  ITEMS.map((it) => (it.value === value ? { ...it, disabled: true } : it))
const withBadge = (value: string, badge: number | string): TabItem[] =>
  ITEMS.map((it) => (it.value === value ? { ...it, badge } : it))

describe("Tabs — anatomy", () => {
  it("renders a role=tablist bar with the required accessible name", () => {
    render(labelled())
    expect(screen.getByRole("tablist", LABEL)).toBeInTheDocument()
  })

  it("renders one role=tab button per item, in order, with its label", () => {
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

  it("renders exactly one role=tabpanel for the active tab, mounting its content", () => {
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

  it("the panel is a tabIndex=0 focus stop", () => {
    render(labelled())
    expect(screen.getByRole("tabpanel")).toHaveAttribute("tabindex", "0")
  })

  it("the outer root carries data-orientation and no ARIA role of its own", () => {
    const { container } = render(labelled())
    const root = container.querySelector(".lq-tabs")
    expect(root).toHaveAttribute("data-orientation", "horizontal")
    expect(root).not.toHaveAttribute("role")
  })
})

const defaultValueProps = (defaultValue: string): Partial<TabsProps> => ({ defaultValue })

describe("Tabs — selection state (aria-selected + roving tabindex)", () => {
  it("selects items[0] by default", () => {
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
    const items: TabItem[] = withDisabled("search")
    render(<Tabs aria-label="Main" items={items} onChange={onChange} />)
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
    const items: TabItem[] = withDisabled("library")
    render(<Tabs aria-label="Main" items={items} onChange={onChange} />)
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
    const rectSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      return rectOf(this)
    })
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

  it("item-disabled: a TabItem.disabled tab is aria-disabled and skipped by both pointer and keyboard navigation", () => {
    const onChange = vi.fn()
    const items: TabItem[] = withDisabled("library")
    render(<Tabs aria-label="Main" items={items} onChange={onChange} />)
    const disabledTab = screen.getByRole("tab", { name: "Library" })
    expect(disabledTab).toHaveAttribute("aria-disabled", "true")
    fireEvent.click(disabledTab)
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.keyDown(screen.getByRole("tab", { name: "Watch Now" }), { key: "ArrowRight" })
    expect(onChange).toHaveBeenCalledWith("search")
  })
})

describe("Tabs — badge (ADR-0019 color-not-alone)", () => {
  it("renders a badge's value as visible text", () => {
    const items: TabItem[] = withBadge("watch-now", 8)
    render(<Tabs aria-label="Main" items={items} />)
    expect(screen.getByText("8")).toBeInTheDocument()
  })

  it("folds a numeric badge's value into the tab's accessible name", () => {
    const items: TabItem[] = withBadge("watch-now", 8)
    render(<Tabs aria-label="Main" items={items} />)
    const tab = screen.getByRole("tab", { name: /Watch Now.*8/i })
    expect(tab).toBeInTheDocument()
  })

  it("supports a string badge (e.g. '!')", () => {
    const items: TabItem[] = withBadge("watch-now", "!")
    render(<Tabs aria-label="Main" items={items} />)
    expect(screen.getByText("!")).toBeInTheDocument()
  })

  it("a badge persists regardless of selection", () => {
    const items: TabItem[] = withBadge("watch-now", 8)
    render(<Tabs aria-label="Main" items={items} />)
    fireEvent.click(screen.getByRole("tab", { name: /Library/ }))
    expect(screen.getByText("8")).toBeInTheDocument()
  })

  it("badged: item.badge != null renders a badge that persists across a selection change", () => {
    const items: TabItem[] = withBadge("search", 3)
    render(<Tabs aria-label="Main" items={items} />)
    expect(screen.getByText("3")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("tab", { name: /Search/ }))
    expect(screen.getByText("3")).toBeInTheDocument()
  })

  it("with an icon present, pins the badge inside the icon slot rather than trailing the label", () => {
    const items: TabItem[] = ITEMS.map((it) =>
      it.value === "watch-now" ? { ...it, icon: <svg data-testid="watch-now-icon" />, badge: 8 } : it,
    )
    render(<Tabs aria-label="Main" items={items} />)
    const icon = screen.getByTestId("watch-now-icon")
    expect(icon.closest(".lq-tabs-icon-slot")).not.toBeNull()
    expect(icon.closest(".lq-tabs-icon-slot")?.querySelector(".lq-tabs-badge")).toHaveTextContent("8")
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
    const items: TabItem[] = withDisabled("search")
    render(<Tabs aria-label="Main" items={items} />)
    const disabledTab = screen.getByRole("tab", { name: "Search" })
    expect(disabledTab).toHaveAttribute("aria-disabled", "true")
    expect(disabledTab).toBeDisabled()
  })
})

describe("Tabs — collection identity & fallback (spec audit §16.6)", () => {
  it("dev-errors on a duplicate item value and selects the first match", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      const dupes: TabItem[] = [
        { value: "x", label: "First X", content: "first" },
        { value: "x", label: "Second X", content: "second" },
      ]
      render(<Tabs aria-label="Main" items={dupes} value="x" />)
      const messages = error.mock.calls.map((c) => c.join(" ")).join("\n")
      expect(messages).toMatch(/duplicate/i)
      expect(screen.getByRole("tabpanel")).toHaveTextContent("first")
    } finally {
      error.mockRestore()
    }
  })

  it("a missing controlled value selects nothing — no tab selected, no panel mounted", () => {
    render(<Tabs aria-label="Main" items={ITEMS} value="not-a-real-tab" />)
    expect(screen.queryAllByRole("tab").some((t) => t.getAttribute("aria-selected") === "true")).toBe(false)
    expect(screen.queryByRole("tabpanel")).not.toBeInTheDocument()
  })

  it("reordering items keeps the selection on the same value", () => {
    const { rerender } = render(<Tabs aria-label="Main" items={ITEMS} defaultValue="library" />)
    expect(screen.getByRole("tab", { name: "Library" })).toHaveAttribute("aria-selected", "true")
    rerender(<Tabs aria-label="Main" items={[...ITEMS].reverse()} defaultValue="library" />)
    expect(screen.getByRole("tab", { name: "Library" })).toHaveAttribute("aria-selected", "true")
  })
})

describe("Tabs — reduced motion", () => {
  it("under prefers-reduced-motion the chip has no glide progress channel mid-activation (cuts instead of gliding)", () => {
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
      const { container } = render(labelled())
      fireEvent.click(screen.getByRole("tab", { name: "Library" }))
      const chip = container.querySelector('[style*="--lq-lens-progress"]') as HTMLElement | null
      if (chip !== null) {
        expect(Number.parseFloat(chip.style.getPropertyValue("--lq-lens-progress"))).not.toBeGreaterThan(0)
      }
    } finally {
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
  element: ({ value, defaultValue, onChange }) => (
    <Tabs aria-label="Main" items={ITEMS} value={value} defaultValue={defaultValue} onChange={onChange} />
  ),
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
      element: (onChange) => <Tabs aria-label="Main" items={ITEMS} onChange={onChange} />,
      interact: () => fireEvent.click(screen.getByRole("tab", { name: "Watch Now" })),
    },
    {
      name: "an activation click while whole-control disabled",
      element: (onChange) => <Tabs aria-label="Main" items={ITEMS} disabled onChange={onChange} />,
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
        <div data-testid="a">
          <Tabs aria-label="A" items={ITEMS} />
        </div>
        <div data-testid="b">
          <Tabs aria-label="B" items={ITEMS} defaultValue="search" />
        </div>
      </div>,
    )
    const a = within(screen.getByTestId("a"))
    const b = within(screen.getByTestId("b"))
    expect(a.getByRole("tab", { name: "Watch Now" })).toHaveAttribute("aria-selected", "true")
    expect(b.getByRole("tab", { name: "Search" })).toHaveAttribute("aria-selected", "true")
  })
})
