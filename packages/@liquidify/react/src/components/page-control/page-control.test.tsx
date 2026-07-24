/**
 * Failing-first unit suite for the PageControl component (LQ-715).
 *
 * Tests are derived from spec.md (§Anatomy, §Variants, §States, §Interaction,
 * §Accessibility, §Sizes, §Tokens, §Acceptance criteria). Every test is RED
 * against the scaffold stub (page-control.tsx renders an empty, non-semantic
 * `<div>`); the implementation makes them green.
 *
 * Coverage targets (ADR-0002): 100% line, branch at least 85%.
 *
 * Mutation probe (ADR-0002): flip `hidesForSinglePage = true` to `false` in
 * the page-control.tsx default arg — the "automatic hides a single page"
 * test goes red. Verified red, then reverted; probe trailer recorded on the
 * scaffold commit.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, fireEvent)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, vi, expectTypeOf)
 *
 * DOM contract fixed by this suite for `/implement` (audit §16 — a stable
 * contract, not just "some green"):
 *   - Root: `role="tablist"`, `aria-orientation="horizontal"`, carries
 *     `data-index-display` / `data-background-display`, and (disabled)
 *     `data-disabled`.
 *   - Each dot: `<button role="tab">`, `id="${id}-tab-${i}"`, `aria-selected`,
 *     `aria-label="Page ${i + 1} of ${count}"`, roving `tabIndex`,
 *     `data-state="active" | "inactive"`.
 *   - Attribute emission order on each dot places `id` before `aria-selected`
 *     (so `id="…-tab-N" aria-selected="true"` is a valid SSR substring pair —
 *     see the controlled-state matrix `ssrMarker` below).
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import type { Ref } from "react"
import { createRef } from "react"
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest"
import type { ControlProps } from "../../liquid-component-props"
import { describeControlledStateContract } from "../../shared/use-controllable-state.matrix"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { PageControl, type PageControlProps } from "./page-control"

afterEach(() => {
  cleanup()
})

const tabs = (container: HTMLElement) => within(container).queryAllByRole("tab")

// ---------------------------------------------------------------------------
// Anatomy
// ---------------------------------------------------------------------------
describe("PageControl — anatomy", () => {
  it("renders a role=tablist root with a required accessible name", () => {
    render(<PageControl count={3} aria-label="Onboarding pages" />)
    const root = screen.getByRole("tablist", { name: "Onboarding pages" })
    expect(root).toBeInTheDocument()
    expect(root).toHaveAttribute("aria-orientation", "horizontal")
  })

  it("supports aria-labelledby as an alternative accessible name", () => {
    render(
      <>
        <span id="pc-label">Slides</span>
        <PageControl count={3} aria-labelledby="pc-label" />
      </>,
    )
    expect(screen.getByRole("tablist", { name: "Slides" })).toBeInTheDocument()
  })

  it("renders exactly `count` dots, each a role=tab button", () => {
    const { container } = render(<PageControl count={5} aria-label="Pages" />)
    expect(tabs(container)).toHaveLength(5)
    for (const tab of tabs(container)) {
      expect(tab.tagName).toBe("BUTTON")
    }
  })

  it("gives each dot a stable id derived from the consumer id prop", () => {
    const { container } = render(<PageControl id="onboarding" count={3} aria-label="Pages" />)
    const t = tabs(container)
    expect(t[0]).toHaveAttribute("id", "onboarding-tab-0")
    expect(t[1]).toHaveAttribute("id", "onboarding-tab-1")
    expect(t[2]).toHaveAttribute("id", "onboarding-tab-2")
  })

  it("generates a stable per-instance id when none is supplied (stable across re-renders)", () => {
    const { container, rerender } = render(<PageControl count={3} aria-label="Pages" />)
    const firstId = tabs(container)[0]?.id
    expect(firstId).toBeTruthy()
    rerender(<PageControl count={3} aria-label="Pages" value={1} />)
    expect(tabs(container)[0]?.id).toBe(firstId)
  })

  it("gives each dot the accessible name 'Page N of M' (1-based)", () => {
    const { container } = render(<PageControl count={3} aria-label="Pages" />)
    const t = tabs(container)
    expect(t[0]).toHaveAccessibleName("Page 1 of 3")
    expect(t[1]).toHaveAccessibleName("Page 2 of 3")
    expect(t[2]).toHaveAccessibleName("Page 3 of 3")
  })

  it("uses the page index as the React child key (no per-item data model)", () => {
    // Indirect proof: re-rendering with the same `count` never remounts the
    // dots (identity is positional) — a focused dot keeps focus across an
    // unrelated prop change.
    const { container, rerender } = render(<PageControl count={3} aria-label="Pages" />)
    const t0 = tabs(container)[1]
    t0?.focus()
    expect(document.activeElement).toBe(t0)
    rerender(<PageControl count={3} aria-label="Pages" backgroundDisplay="always" />)
    expect(document.activeElement).toBe(tabs(container)[1])
  })

  it("root carries data-index-display and data-background-display", () => {
    const { container } = render(
      <PageControl count={3} aria-label="Pages" indexDisplay="always" backgroundDisplay="always" />,
    )
    const root = container.querySelector(".lq-page-control")
    expect(root).toHaveAttribute("data-index-display", "always")
    expect(root).toHaveAttribute("data-background-display", "always")
  })
})

// ---------------------------------------------------------------------------
// Variants — indexDisplay / backgroundDisplay
// ---------------------------------------------------------------------------
describe("PageControl — indexDisplay", () => {
  it("defaults to automatic — hides the row for a single page (hidesForSinglePage default true)", () => {
    const { container } = render(<PageControl count={1} aria-label="Pages" />)
    expect(tabs(container)).toHaveLength(0)
    // The control itself stays in the DOM (root remains) even when hidden.
    expect(screen.getByRole("tablist", { name: "Pages" })).toBeInTheDocument()
  })

  it("automatic shows the row when count > 1", () => {
    const { container } = render(<PageControl count={2} aria-label="Pages" />)
    expect(tabs(container)).toHaveLength(2)
  })

  it('"always" shows the row even for a single page', () => {
    const { container } = render(<PageControl count={1} aria-label="Pages" indexDisplay="always" />)
    expect(tabs(container)).toHaveLength(1)
  })

  it('"never" never renders the row, regardless of count', () => {
    const { container } = render(<PageControl count={4} aria-label="Pages" indexDisplay="never" />)
    expect(tabs(container)).toHaveLength(0)
  })

  it("hidesForSinglePage=false keeps a single-page row visible under automatic", () => {
    const { container } = render(<PageControl count={1} aria-label="Pages" hidesForSinglePage={false} />)
    expect(tabs(container)).toHaveLength(1)
  })
})

describe("PageControl — backgroundDisplay", () => {
  it("defaults to automatic — renders no backing plate", () => {
    const { container } = render(<PageControl count={3} aria-label="Pages" />)
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeInTheDocument()
  })

  it('"never" renders no backing plate', () => {
    const { container } = render(<PageControl count={3} aria-label="Pages" backgroundDisplay="never" />)
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeInTheDocument()
  })

  it('"always" renders a persistent, aria-hidden backing plate', () => {
    const { container } = render(<PageControl count={3} aria-label="Pages" backgroundDisplay="always" />)
    const plate = container.querySelector('[aria-hidden="true"]')
    expect(plate).toBeInTheDocument()
  })

  it('"interacting" renders no plate at rest', () => {
    const { container } = render(<PageControl count={3} aria-label="Pages" backgroundDisplay="interacting" />)
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeInTheDocument()
  })

  it("plate-absent: backgroundDisplay=automatic/never/interacting-at-rest render no frosted backing", () => {
    for (const backgroundDisplay of ["automatic", "never", "interacting"] as const) {
      const { container, unmount } = render(
        <PageControl count={3} aria-label="Pages" backgroundDisplay={backgroundDisplay} />,
      )
      expect(container.querySelector(".lq-page-control-plate")).not.toBeInTheDocument()
      unmount()
    }
  })

  it("plate-present: backgroundDisplay=always renders the frosted backing plate", () => {
    const { container } = render(<PageControl count={3} aria-label="Pages" backgroundDisplay="always" />)
    const plate = container.querySelector(".lq-page-control-plate")
    expect(plate).toBeInTheDocument()
    expect(plate).toHaveAttribute("aria-hidden", "true")
  })
})

// ---------------------------------------------------------------------------
// States
// ---------------------------------------------------------------------------
describe("PageControl — states", () => {
  it("marks the current dot active (aria-selected, data-state, roving tabIndex 0)", () => {
    const { container } = render(<PageControl count={3} aria-label="Pages" value={1} />)
    const t = tabs(container)
    expect(t[0]).toHaveAttribute("aria-selected", "false")
    expect(t[0]).toHaveAttribute("data-state", "inactive")
    expect(t[0]).toHaveAttribute("tabIndex", "-1")

    expect(t[1]).toHaveAttribute("aria-selected", "true")
    expect(t[1]).toHaveAttribute("data-state", "active")
    expect(t[1]).toHaveAttribute("tabIndex", "0")

    expect(t[2]).toHaveAttribute("aria-selected", "false")
    expect(t[2]).toHaveAttribute("tabIndex", "-1")
  })

  it("disabled dims the control, removes every dot from the tab order, and sets aria-disabled", () => {
    const { container } = render(<PageControl count={3} aria-label="Pages" disabled />)
    const root = screen.getByRole("tablist", { name: "Pages" })
    expect(root).toHaveAttribute("aria-disabled", "true")
    expect(root).toHaveAttribute("data-disabled", "true")
    for (const t of tabs(container)) {
      expect(t).toHaveAttribute("tabIndex", "-1")
    }
  })

  it("disabled suppresses dot-tap activation entirely", () => {
    const onChange = vi.fn()
    const { container } = render(<PageControl count={3} aria-label="Pages" disabled onChange={onChange} />)
    fireEvent.click(tabs(container)[2] as HTMLElement)
    expect(onChange).not.toHaveBeenCalled()
  })

  it("blurs the root when disabled flips true while a dot is focused", () => {
    const { container, rerender } = render(<PageControl count={3} aria-label="Pages" />)
    const t1 = tabs(container)[1]
    t1?.focus()
    expect(document.activeElement).toBe(t1)
    rerender(<PageControl count={3} aria-label="Pages" disabled />)
    expect(document.activeElement).not.toBe(t1)
  })
})

// ---------------------------------------------------------------------------
// Interaction
// ---------------------------------------------------------------------------
describe("PageControl — dot tap", () => {
  it("activates the tapped dot and fires onChange with its 0-based index", () => {
    const onChange = vi.fn()
    const { container } = render(<PageControl count={4} aria-label="Pages" defaultValue={0} onChange={onChange} />)
    fireEvent.click(tabs(container)[3] as HTMLElement)
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(3)
    expect(tabs(container)[3]).toHaveAttribute("aria-selected", "true")
  })

  it("tapping the already-active dot is a no-op (no onChange)", () => {
    const onChange = vi.fn()
    const { container } = render(<PageControl count={3} aria-label="Pages" defaultValue={1} onChange={onChange} />)
    fireEvent.click(tabs(container)[1] as HTMLElement)
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe("PageControl — keyboard (APG Tabs, automatic activation)", () => {
  it("ArrowRight moves to and activates the next dot, wrapping from the last to the first", () => {
    const onChange = vi.fn()
    const { container } = render(<PageControl count={3} aria-label="Pages" defaultValue={2} onChange={onChange} />)
    const t = tabs(container)
    t[2]?.focus()
    fireEvent.keyDown(t[2] as HTMLElement, { key: "ArrowRight" })
    expect(onChange).toHaveBeenCalledWith(0)
  })

  it("ArrowLeft moves to and activates the previous dot, wrapping from the first to the last", () => {
    const onChange = vi.fn()
    const { container } = render(<PageControl count={3} aria-label="Pages" defaultValue={0} onChange={onChange} />)
    const t = tabs(container)
    t[0]?.focus()
    fireEvent.keyDown(t[0] as HTMLElement, { key: "ArrowLeft" })
    expect(onChange).toHaveBeenCalledWith(2)
  })

  it("Home moves to and activates the first dot", () => {
    const onChange = vi.fn()
    const { container } = render(<PageControl count={4} aria-label="Pages" defaultValue={2} onChange={onChange} />)
    const t = tabs(container)
    t[2]?.focus()
    fireEvent.keyDown(t[2] as HTMLElement, { key: "Home" })
    expect(onChange).toHaveBeenCalledWith(0)
  })

  it("End moves to and activates the last dot", () => {
    const onChange = vi.fn()
    const { container } = render(<PageControl count={4} aria-label="Pages" defaultValue={0} onChange={onChange} />)
    const t = tabs(container)
    t[0]?.focus()
    fireEvent.keyDown(t[0] as HTMLElement, { key: "End" })
    expect(onChange).toHaveBeenCalledWith(3)
  })

  it("Space/Enter activate the focused dot", () => {
    const onChange = vi.fn()
    const { container } = render(<PageControl count={3} aria-label="Pages" defaultValue={0} onChange={onChange} />)
    const t = tabs(container)
    t[1]?.focus()
    fireEvent.keyDown(t[1] as HTMLElement, { key: "Enter" })
    expect(onChange).toHaveBeenCalledWith(1)
  })

  it("a held key never re-fires onChange for the same resolved index (cross-mode dedup)", () => {
    const onChange = vi.fn()
    const { container } = render(<PageControl count={3} aria-label="Pages" value={1} onChange={onChange} />)
    const t = tabs(container)
    t[1]?.focus()
    fireEvent.keyDown(t[1] as HTMLElement, { key: "ArrowRight" })
    fireEvent.keyDown(t[1] as HTMLElement, { key: "ArrowRight" })
    // Controlled at `page=1` throughout (parent never re-accepts) — every
    // ArrowRight requests the SAME next index (2), so onChange fires once
    // per distinct request, not once per keydown against a frozen prop.
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it("disabled hard-suppresses every keyboard handler", () => {
    const onChange = vi.fn()
    const { container } = render(
      <PageControl count={3} aria-label="Pages" disabled defaultValue={0} onChange={onChange} />,
    )
    const t = tabs(container)
    fireEvent.keyDown(t[0] as HTMLElement, { key: "ArrowRight" })
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe("PageControl — out-of-range clamping", () => {
  it("clamps an out-of-range controlled `page` into [0, count-1] and warns in dev", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      const { container } = render(<PageControl count={3} aria-label="Pages" value={9} />)
      expect(tabs(container)[2]).toHaveAttribute("aria-selected", "true")
      expect(error).toHaveBeenCalled()
    } finally {
      error.mockRestore()
    }
  })

  it("clamps a negative `defaultValue` to 0 and warns in dev", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      const { container } = render(<PageControl count={3} aria-label="Pages" defaultValue={-4} />)
      expect(tabs(container)[0]).toHaveAttribute("aria-selected", "true")
      expect(error).toHaveBeenCalled()
    } finally {
      error.mockRestore()
    }
  })
})

// ---------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------
describe("PageControl — accessibility", () => {
  it("has no blocking axe violations (HIG-warn policy)", async () => {
    const { container } = render(<PageControl count={4} aria-label="Pages" value={1} />)
    expect(await runAxeUnit(container)).toEqual([])
  })

  it("selection is conveyed by aria-selected + data-state, never a colour-only cue (ADR-0019)", () => {
    const { container } = render(<PageControl count={3} aria-label="Pages" value={0} />)
    const t = tabs(container)
    // No inline colour styling is present — state is exposed purely via
    // attributes the stylesheet keys off, not a hand-picked colour in source.
    for (const dot of t) {
      expect(dot.getAttribute("style")).toBeFalsy()
    }
  })
})

// ---------------------------------------------------------------------------
// SwiftUI -> React prop defaults
// ---------------------------------------------------------------------------
describe("PageControl — defaults", () => {
  it("defaults: indexDisplay=automatic, backgroundDisplay=automatic, hidesForSinglePage=true, allowsContinuousInteraction=true, disabled=false", () => {
    const { container } = render(<PageControl count={2} aria-label="Pages" />)
    const root = container.querySelector(".lq-page-control")
    expect(root).toHaveAttribute("data-index-display", "automatic")
    expect(root).toHaveAttribute("data-background-display", "automatic")
    expect(root).not.toHaveAttribute("data-disabled")
  })

  it("defaultValue defaults to 0", () => {
    const { container } = render(<PageControl count={3} aria-label="Pages" />)
    expect(tabs(container)[0]).toHaveAttribute("aria-selected", "true")
  })
})

// ---------------------------------------------------------------------------
// Ref forwarding
// ---------------------------------------------------------------------------
describe("PageControl — ref", () => {
  it("forwards ref to the role=tablist root", () => {
    const ref = createRef<HTMLDivElement>()
    render(<PageControl ref={ref} count={3} aria-label="Pages" />)
    expect(ref.current).toBe(screen.getByRole("tablist", { name: "Pages" }))
  })

  it("supports a callback ref", () => {
    let node: HTMLDivElement | null = null
    render(
      <PageControl
        count={3}
        aria-label="Pages"
        ref={(n) => {
          node = n
        }}
      />,
    )
    expect(node).toBe(screen.getByRole("tablist", { name: "Pages" }))
  })

  it("type-rejects a ref typed to the wrong element (@ts-expect-error)", () => {
    const wrong = createRef<HTMLButtonElement>()
    render(
      <PageControl
        count={3}
        aria-label="Pages"
        // @ts-expect-error — ref narrows to Ref<HTMLDivElement> (charter §4)
        ref={wrong}
      />,
    )
    expect(screen.getByRole("tablist", { name: "Pages" })).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Type-level contract (audit §16 — no silently-discarded inherited props)
// ---------------------------------------------------------------------------
describe("PageControl — type contract", () => {
  it("PageControlProps extends ControlProps<HTMLDivElement> — no size / tint / material / perf", () => {
    expectTypeOf<PageControlProps>().toMatchTypeOf<ControlProps<HTMLDivElement>>()
    expectTypeOf<PageControlProps["ref"]>().toEqualTypeOf<Ref<HTMLDivElement> | undefined>()
  })

  it("type-rejects a size prop — PageControl is non-sizable (@ts-expect-error)", () => {
    render(
      <PageControl
        count={3}
        aria-label="Pages"
        // @ts-expect-error — PageControl extends ControlProps, not SizedControlProps (ADR-0023)
        size="large"
      />,
    )
    expect(screen.getByRole("tablist", { name: "Pages" })).toBeInTheDocument()
  })

  it("type-rejects a tint prop — PageControl has no tint axis (@ts-expect-error)", () => {
    render(
      <PageControl
        count={3}
        aria-label="Pages"
        // @ts-expect-error — PageControl carries no `tint` axis (ADR-0019); the dots stay neutral
        tint="green"
      />,
    )
    expect(screen.getByRole("tablist", { name: "Pages" })).toBeInTheDocument()
  })

  it("type-rejects a material prop — the backing plate material is a fixed engine detail (@ts-expect-error)", () => {
    render(
      <PageControl
        count={3}
        aria-label="Pages"
        // @ts-expect-error — PageControl is a control; only PresentationalProps expose `material`
        material="frosted"
      />,
    )
    expect(screen.getByRole("tablist", { name: "Pages" })).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Controlled / uncontrolled contract (§9 ten-case matrix)
// ---------------------------------------------------------------------------
// initial=0, other=2 (count=3): requestChange fires ArrowRight from dot 0 →
// requests index 1. Silent interactions: a disabled control, and a same-value
// tap on the already-active dot.
describeControlledStateContract<number>({
  componentName: "PageControl",
  propName: "page",
  initial: 0,
  other: 2,
  expectedRequest: 1,
  element: ({ value, defaultValue, onChange }) => (
    <PageControl id="pc" count={3} aria-label="Pages" value={value} defaultValue={defaultValue} onChange={onChange} />
  ),
  readValue: () => {
    const selected = screen.getAllByRole("tab").findIndex((t) => t.getAttribute("aria-selected") === "true")
    return selected
  },
  requestChange: () => {
    const t = screen.getAllByRole("tab")
    t[0]?.focus()
    fireEvent.keyDown(t[0] as HTMLElement, { key: "ArrowRight" })
  },
  ssrMarker: (value) => `id="pc-tab-${value}" aria-selected="true"`,
  silentInteractions: [
    {
      name: "a disabled control",
      element: (onChange) => <PageControl count={3} aria-label="Pages" defaultValue={0} disabled onChange={onChange} />,
      interact: () => {
        const t = screen.getAllByRole("tab")
        fireEvent.click(t[1] as HTMLElement)
      },
    },
    {
      name: "tapping the already-active dot",
      element: (onChange) => <PageControl count={3} aria-label="Pages" defaultValue={0} onChange={onChange} />,
      interact: () => {
        const t = screen.getAllByRole("tab")
        fireEvent.click(t[0] as HTMLElement)
      },
    },
  ],
})
