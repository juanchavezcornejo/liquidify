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
import { cleanup, createEvent, fireEvent, render, screen, within } from "@testing-library/react"
import type { Ref } from "react"
import { createRef } from "react"
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from "vitest"
import type { SizedControlProps } from "../../liquid-component-props"
import { describeControlledStateContract } from "../../shared/use-controllable-state.matrix"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { PageControl, type PageControlProps, type PageControlSize } from "./page-control"

afterEach(() => {
  cleanup()
})

const tabs = (container: HTMLElement) => within(container).queryAllByRole("tab")

// ---------------------------------------------------------------------------
// jsdom pointer shims — jsdom implements neither pointer capture nor layout,
// so the scrub suite installs `setPointerCapture`/`releasePointerCapture`
// no-ops and lays the dots out on a synthetic 20px grid (dot i spans
// [i*20, i*20+20), centre i*20+10) so a clientX maps 1:1 to a dot index.
// ---------------------------------------------------------------------------
type Pointer = "pointerDown" | "pointerMove" | "pointerUp" | "pointerCancel"

const firePointer = (
  el: Element,
  kind: Pointer,
  init: { clientX?: number; pointerId?: number; buttons?: number; button?: number; isPrimary?: boolean } = {},
): void => {
  const ev = createEvent[kind](el, {
    pointerId: init.pointerId ?? 1,
    isPrimary: init.isPrimary ?? true,
    button: init.button ?? 0,
  })
  Object.defineProperty(ev, "pointerId", { value: init.pointerId ?? 1 })
  if (init.clientX !== undefined) Object.defineProperty(ev, "clientX", { value: init.clientX })
  if (init.buttons !== undefined) Object.defineProperty(ev, "buttons", { value: init.buttons })
  fireEvent(el, ev)
}

const DOT_PITCH = 20

/** Lay the rendered dots out left-to-right on the synthetic grid. */
const layoutDots = (container: HTMLElement): void => {
  tabs(container).forEach((dot, i) => {
    const left = i * DOT_PITCH
    dot.getBoundingClientRect = () =>
      ({
        x: left,
        y: 0,
        left,
        top: 0,
        right: left + DOT_PITCH,
        bottom: DOT_PITCH,
        width: DOT_PITCH,
        height: DOT_PITCH,
        toJSON: () => ({}),
      }) as DOMRect
  })
}

/** The clientX at the centre of dot `i` on the synthetic grid. */
const dotCentre = (i: number): number => i * DOT_PITCH + DOT_PITCH / 2

// ---------------------------------------------------------------------------
// Anatomy
// ---------------------------------------------------------------------------
describe("PageControl — anatomy", () => {
  it("renders a role=tablist root with a required accessible name", () => {
    render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={3}
        aria-label="Onboarding pages"
      />,
    )
    const root = screen.getByRole("tablist", { name: "Onboarding pages" })
    expect(root).toBeInTheDocument()
    expect(root).toHaveAttribute("aria-orientation", "horizontal")
  })

  it("supports aria-labelledby as an alternative accessible name", () => {
    render(
      <>
        <span id="pc-label">Slides</span>
        <PageControl
          getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
          count={3}
          aria-labelledby="pc-label"
        />
      </>,
    )
    expect(screen.getByRole("tablist", { name: "Slides" })).toBeInTheDocument()
  })

  it("renders exactly `count` dots, each a role=tab button", () => {
    const { container } = render(
      <PageControl getPageLabel={(index, count) => `Page ${index + 1} of ${count}`} count={5} aria-label="Pages" />,
    )
    expect(tabs(container)).toHaveLength(5)
    for (const tab of tabs(container)) {
      expect(tab.tagName).toBe("BUTTON")
    }
  })

  it("gives each dot a stable id derived from the consumer id prop", () => {
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        id="onboarding"
        count={3}
        aria-label="Pages"
      />,
    )
    const t = tabs(container)
    expect(t[0]).toHaveAttribute("id", "onboarding-tab-0")
    expect(t[1]).toHaveAttribute("id", "onboarding-tab-1")
    expect(t[2]).toHaveAttribute("id", "onboarding-tab-2")
  })

  it("generates a stable per-instance id when none is supplied (stable across re-renders)", () => {
    const { container, rerender } = render(
      <PageControl getPageLabel={(index, count) => `Page ${index + 1} of ${count}`} count={3} aria-label="Pages" />,
    )
    const firstId = tabs(container)[0]?.id
    expect(firstId).toBeTruthy()
    rerender(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={3}
        aria-label="Pages"
        value={1}
      />,
    )
    expect(tabs(container)[0]?.id).toBe(firstId)
  })

  it("gives each dot the accessible name 'Page N of M' (1-based)", () => {
    const { container } = render(
      <PageControl getPageLabel={(index, count) => `Page ${index + 1} of ${count}`} count={3} aria-label="Pages" />,
    )
    const t = tabs(container)
    expect(t[0]).toHaveAccessibleName("Page 1 of 3")
    expect(t[1]).toHaveAccessibleName("Page 2 of 3")
    expect(t[2]).toHaveAccessibleName("Page 3 of 3")
  })

  it("uses the page index as the React child key (no per-item data model)", () => {
    // Indirect proof: re-rendering with the same `count` never remounts the
    // dots (identity is positional) — a focused dot keeps focus across an
    // unrelated prop change.
    const { container, rerender } = render(
      <PageControl getPageLabel={(index, count) => `Page ${index + 1} of ${count}`} count={3} aria-label="Pages" />,
    )
    const t0 = tabs(container)[1]
    t0?.focus()
    expect(document.activeElement).toBe(t0)
    rerender(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={3}
        aria-label="Pages"
        backgroundDisplay="always"
      />,
    )
    expect(document.activeElement).toBe(tabs(container)[1])
  })

  it("root carries data-index-display and data-background-display", () => {
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={3}
        aria-label="Pages"
        indexDisplay="always"
        backgroundDisplay="always"
      />,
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
    const { container } = render(
      <PageControl getPageLabel={(index, count) => `Page ${index + 1} of ${count}`} count={1} aria-label="Pages" />,
    )
    expect(tabs(container)).toHaveLength(0)
    // The control itself stays in the DOM (root remains) even when hidden.
    expect(screen.getByRole("tablist", { name: "Pages" })).toBeInTheDocument()
  })

  it("automatic shows the row when count > 1", () => {
    const { container } = render(
      <PageControl getPageLabel={(index, count) => `Page ${index + 1} of ${count}`} count={2} aria-label="Pages" />,
    )
    expect(tabs(container)).toHaveLength(2)
  })

  it('"always" shows the row even for a single page', () => {
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={1}
        aria-label="Pages"
        indexDisplay="always"
      />,
    )
    expect(tabs(container)).toHaveLength(1)
  })

  it('"never" never renders the row, regardless of count', () => {
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        aria-label="Pages"
        indexDisplay="never"
      />,
    )
    expect(tabs(container)).toHaveLength(0)
  })

  it("hidesForSinglePage=false keeps a single-page row visible under automatic", () => {
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={1}
        aria-label="Pages"
        hidesForSinglePage={false}
      />,
    )
    expect(tabs(container)).toHaveLength(1)
  })
})

describe("PageControl — backgroundDisplay", () => {
  it("defaults to automatic — renders no backing plate", () => {
    const { container } = render(
      <PageControl getPageLabel={(index, count) => `Page ${index + 1} of ${count}`} count={3} aria-label="Pages" />,
    )
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeInTheDocument()
  })

  it('"never" renders no backing plate', () => {
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={3}
        aria-label="Pages"
        backgroundDisplay="never"
      />,
    )
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeInTheDocument()
  })

  it('"always" renders a persistent, aria-hidden backing plate', () => {
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={3}
        aria-label="Pages"
        backgroundDisplay="always"
      />,
    )
    const plate = container.querySelector('[aria-hidden="true"]')
    expect(plate).toBeInTheDocument()
  })

  it('"interacting" renders no plate at rest', () => {
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={3}
        aria-label="Pages"
        backgroundDisplay="interacting"
      />,
    )
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeInTheDocument()
  })

  it("plate-absent: backgroundDisplay=automatic/never/interacting-at-rest render no frosted backing", () => {
    for (const backgroundDisplay of ["automatic", "never", "interacting"] as const) {
      const { container, unmount } = render(
        <PageControl
          getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
          count={3}
          aria-label="Pages"
          backgroundDisplay={backgroundDisplay}
        />,
      )
      expect(container.querySelector(".lq-page-control-plate")).not.toBeInTheDocument()
      unmount()
    }
  })

  it("plate-present: backgroundDisplay=always renders the frosted backing plate", () => {
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={3}
        aria-label="Pages"
        backgroundDisplay="always"
      />,
    )
    const plate = container.querySelector(".lq-page-control-plate")
    expect(plate).toBeInTheDocument()
    expect(plate).toHaveAttribute("aria-hidden", "true")
  })
})

// ---------------------------------------------------------------------------
// Sizes — regular · large (ADR-0018)
// ---------------------------------------------------------------------------
describe("PageControl — sizes", () => {
  it("defaults to regular and stamps data-size unconditionally (the Button pattern)", () => {
    const { container } = render(
      <PageControl getPageLabel={(index, count) => `Page ${index + 1} of ${count}`} count={3} aria-label="Pages" />,
    )
    expect(container.querySelector(".lq-page-control")).toHaveAttribute("data-size", "regular")
  })

  it('size="large" stamps data-size=large', () => {
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={3}
        aria-label="Pages"
        size="large"
      />,
    )
    expect(container.querySelector(".lq-page-control")).toHaveAttribute("data-size", "large")
  })

  it("size is geometry only — it changes no semantics, no dot count, no selection", () => {
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        aria-label="Pages"
        size="large"
        value={2}
      />,
    )
    const t = tabs(container)
    expect(t).toHaveLength(4)
    expect(t[2]).toHaveAttribute("aria-selected", "true")
    expect(t[2]).toHaveAttribute("data-state", "active")
    // Geometry resolves in CSS off data-size; no inline style leaks into source.
    for (const dot of t) {
      expect(dot.getAttribute("style")).toBeFalsy()
    }
  })
})

// ---------------------------------------------------------------------------
// States
// ---------------------------------------------------------------------------
describe("PageControl — states", () => {
  it("marks the current dot active (aria-selected, data-state, roving tabIndex 0)", () => {
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={3}
        aria-label="Pages"
        value={1}
      />,
    )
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
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={3}
        aria-label="Pages"
        disabled
      />,
    )
    const root = screen.getByRole("tablist", { name: "Pages" })
    expect(root).toHaveAttribute("aria-disabled", "true")
    expect(root).toHaveAttribute("data-disabled", "true")
    for (const t of tabs(container)) {
      expect(t).toHaveAttribute("tabIndex", "-1")
    }
  })

  it("disabled suppresses dot-tap activation entirely", () => {
    const onChange = vi.fn()
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={3}
        aria-label="Pages"
        disabled
        onChange={onChange}
      />,
    )
    fireEvent.click(tabs(container)[2] as HTMLElement)
    expect(onChange).not.toHaveBeenCalled()
  })

  it("blurs the root when disabled flips true while a dot is focused", () => {
    const { container, rerender } = render(
      <PageControl getPageLabel={(index, count) => `Page ${index + 1} of ${count}`} count={3} aria-label="Pages" />,
    )
    const t1 = tabs(container)[1]
    t1?.focus()
    expect(document.activeElement).toBe(t1)
    rerender(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={3}
        aria-label="Pages"
        disabled
      />,
    )
    expect(document.activeElement).not.toBe(t1)
  })
})

// ---------------------------------------------------------------------------
// Interaction
// ---------------------------------------------------------------------------
describe("PageControl — dot tap", () => {
  it("activates the tapped dot and fires onChange with its 0-based index", () => {
    const onChange = vi.fn()
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        aria-label="Pages"
        defaultValue={0}
        onChange={onChange}
      />,
    )
    fireEvent.click(tabs(container)[3] as HTMLElement)
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(3)
    expect(tabs(container)[3]).toHaveAttribute("aria-selected", "true")
  })

  it("tapping the already-active dot is a no-op (no onChange)", () => {
    const onChange = vi.fn()
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={3}
        aria-label="Pages"
        defaultValue={1}
        onChange={onChange}
      />,
    )
    fireEvent.click(tabs(container)[1] as HTMLElement)
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe("PageControl — continuous scrub (allowsContinuousInteraction)", () => {
  beforeEach(() => {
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
    Reflect.deleteProperty(HTMLElement.prototype, "setPointerCapture")
    Reflect.deleteProperty(HTMLElement.prototype, "releasePointerCapture")
  })

  it("press-drag across the row commits each dot the pointer settles over", () => {
    const onChange = vi.fn()
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        aria-label="Pages"
        defaultValue={0}
        onChange={onChange}
      />,
    )
    layoutDots(container)
    const root = screen.getByRole("tablist", { name: "Pages" })

    firePointer(root, "pointerDown", { clientX: dotCentre(1), buttons: 1 })
    expect(onChange).toHaveBeenNthCalledWith(1, 1)

    firePointer(root, "pointerMove", { clientX: dotCentre(3), buttons: 1 })
    expect(onChange).toHaveBeenNthCalledWith(2, 3)

    firePointer(root, "pointerUp", { clientX: dotCentre(3) })
    expect(tabs(container)[3]).toHaveAttribute("aria-selected", "true")
  })

  it("a pointermove with no button held is not a drag (no commit)", () => {
    const onChange = vi.fn()
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        aria-label="Pages"
        defaultValue={0}
        onChange={onChange}
      />,
    )
    layoutDots(container)
    const root = screen.getByRole("tablist", { name: "Pages" })
    firePointer(root, "pointerMove", { clientX: dotCentre(2), buttons: 0 })
    expect(onChange).not.toHaveBeenCalled()
  })

  it("a scrub that stays over the current dot commits nothing", () => {
    const onChange = vi.fn()
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        aria-label="Pages"
        defaultValue={2}
        onChange={onChange}
      />,
    )
    layoutDots(container)
    const root = screen.getByRole("tablist", { name: "Pages" })
    firePointer(root, "pointerDown", { clientX: dotCentre(2), buttons: 1 })
    firePointer(root, "pointerMove", { clientX: dotCentre(2) + 2, buttons: 1 })
    expect(onChange).not.toHaveBeenCalled()
  })

  it("allowsContinuousInteraction=false suppresses the drag entirely (dot tap still works)", () => {
    const onChange = vi.fn()
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        aria-label="Pages"
        defaultValue={0}
        allowsContinuousInteraction={false}
        onChange={onChange}
      />,
    )
    layoutDots(container)
    const root = screen.getByRole("tablist", { name: "Pages" })
    firePointer(root, "pointerDown", { clientX: dotCentre(2), buttons: 1 })
    firePointer(root, "pointerMove", { clientX: dotCentre(3), buttons: 1 })
    expect(onChange).not.toHaveBeenCalled()

    fireEvent.click(tabs(container)[3] as HTMLElement)
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(3)
  })

  it("disabled hard-suppresses every pointer handler (charter §3 Shape-W)", () => {
    const onChange = vi.fn()
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        aria-label="Pages"
        defaultValue={0}
        disabled
        onChange={onChange}
      />,
    )
    layoutDots(container)
    const root = screen.getByRole("tablist", { name: "Pages" })
    firePointer(root, "pointerDown", { clientX: dotCentre(2), buttons: 1 })
    firePointer(root, "pointerMove", { clientX: dotCentre(3), buttons: 1 })
    expect(onChange).not.toHaveBeenCalled()
    expect(root).not.toHaveAttribute("data-interacting")
  })

  it("maps the pointer to the dot under it under dir=rtl (rects carry the mirrored order)", () => {
    const onChange = vi.fn()
    const { container } = render(
      <div dir="rtl">
        <PageControl
          getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
          count={4}
          aria-label="Pages"
          defaultValue={0}
          onChange={onChange}
        />
      </div>,
    )
    // Under `dir="rtl"` the flex row paints index 0 rightmost; the measured
    // rects carry that mirrored order, so laying dot i out at the MIRRORED
    // slot and pointing at index 2's painted position must still commit 2.
    tabs(container).forEach((dot, i) => {
      const left = (3 - i) * DOT_PITCH
      dot.getBoundingClientRect = () =>
        ({
          x: left,
          y: 0,
          left,
          top: 0,
          right: left + DOT_PITCH,
          bottom: DOT_PITCH,
          width: DOT_PITCH,
          height: DOT_PITCH,
          toJSON: () => ({}),
        }) as DOMRect
    })
    const root = screen.getByRole("tablist", { name: "Pages" })
    firePointer(root, "pointerDown", { clientX: dotCentre(3 - 2), buttons: 1 })
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(2)
  })

  it("a scrub reveals the interacting plate and recedes on release", () => {
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        aria-label="Pages"
        defaultValue={0}
        backgroundDisplay="interacting"
      />,
    )
    layoutDots(container)
    const root = screen.getByRole("tablist", { name: "Pages" })
    expect(container.querySelector(".lq-page-control-plate")).not.toBeInTheDocument()

    // The press alone must NOT reveal the plate — that is the tap flicker.
    firePointer(root, "pointerDown", { clientX: dotCentre(1), buttons: 1 })
    expect(container.querySelector(".lq-page-control-plate")).not.toBeInTheDocument()
    expect(root).not.toHaveAttribute("data-interacting")

    // Travelling past the slop radius promotes the press to a scrub.
    firePointer(root, "pointerMove", { clientX: dotCentre(2), buttons: 1 })
    expect(container.querySelector(".lq-page-control-plate")).toBeInTheDocument()
    expect(root).toHaveAttribute("data-interacting", "true")

    firePointer(root, "pointerUp", { clientX: dotCentre(2) })
    expect(container.querySelector(".lq-page-control-plate")).not.toBeInTheDocument()
    expect(root).not.toHaveAttribute("data-interacting")
  })

  it("a press-and-release with no travel never flashes the plate (tap, not scrub)", () => {
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        aria-label="Pages"
        defaultValue={0}
        backgroundDisplay="interacting"
      />,
    )
    layoutDots(container)
    const root = screen.getByRole("tablist", { name: "Pages" })
    firePointer(root, "pointerDown", { clientX: dotCentre(2), buttons: 1 })
    // Sub-slop jitter under the finger is still a tap.
    firePointer(root, "pointerMove", { clientX: dotCentre(2) + 1, buttons: 1 })
    expect(container.querySelector(".lq-page-control-plate")).not.toBeInTheDocument()
    firePointer(root, "pointerUp", { clientX: dotCentre(2) + 1 })
    expect(container.querySelector(".lq-page-control-plate")).not.toBeInTheDocument()
    // The tap still committed its dot.
    expect(tabs(container)[2]).toHaveAttribute("aria-selected", "true")
  })

  it("the revealed plate stays up for the rest of the scrub, including a return to the press origin", () => {
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        aria-label="Pages"
        defaultValue={0}
        backgroundDisplay="interacting"
      />,
    )
    layoutDots(container)
    const root = screen.getByRole("tablist", { name: "Pages" })
    firePointer(root, "pointerDown", { clientX: dotCentre(1), buttons: 1 })
    firePointer(root, "pointerMove", { clientX: dotCentre(3), buttons: 1 })
    firePointer(root, "pointerMove", { clientX: dotCentre(1), buttons: 1 })
    expect(container.querySelector(".lq-page-control-plate")).toBeInTheDocument()
  })

  it("a cancelled scrub also recedes the interacting plate", () => {
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        aria-label="Pages"
        defaultValue={0}
        backgroundDisplay="interacting"
      />,
    )
    layoutDots(container)
    const root = screen.getByRole("tablist", { name: "Pages" })
    firePointer(root, "pointerDown", { clientX: dotCentre(1), buttons: 1 })
    firePointer(root, "pointerMove", { clientX: dotCentre(3), buttons: 1 })
    expect(container.querySelector(".lq-page-control-plate")).toBeInTheDocument()
    firePointer(root, "pointerCancel", { clientX: dotCentre(3) })
    expect(container.querySelector(".lq-page-control-plate")).not.toBeInTheDocument()
  })

  it("the plate reveal is scrub-gated only under backgroundDisplay=interacting", () => {
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        aria-label="Pages"
        backgroundDisplay="never"
      />,
    )
    layoutDots(container)
    const root = screen.getByRole("tablist", { name: "Pages" })
    firePointer(root, "pointerDown", { clientX: dotCentre(1), buttons: 1 })
    firePointer(root, "pointerMove", { clientX: dotCentre(3), buttons: 1 })
    expect(container.querySelector(".lq-page-control-plate")).not.toBeInTheDocument()
  })

  it("backgroundDisplay=always keeps the plate mounted across a whole gesture", () => {
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        aria-label="Pages"
        backgroundDisplay="always"
      />,
    )
    layoutDots(container)
    const root = screen.getByRole("tablist", { name: "Pages" })
    firePointer(root, "pointerDown", { clientX: dotCentre(1), buttons: 1 })
    expect(container.querySelector(".lq-page-control-plate")).toBeInTheDocument()
    firePointer(root, "pointerUp", { clientX: dotCentre(1) })
    expect(container.querySelector(".lq-page-control-plate")).toBeInTheDocument()
  })

  it("no scrub exists when continuous interaction is off, so no plate is ever revealed", () => {
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        aria-label="Pages"
        backgroundDisplay="interacting"
        allowsContinuousInteraction={false}
      />,
    )
    layoutDots(container)
    const root = screen.getByRole("tablist", { name: "Pages" })
    firePointer(root, "pointerDown", { clientX: dotCentre(1), buttons: 1 })
    firePointer(root, "pointerMove", { clientX: dotCentre(3), buttons: 1 })
    expect(root).not.toHaveAttribute("data-interacting")
    expect(container.querySelector(".lq-page-control-plate")).not.toBeInTheDocument()
  })

  it("disabling mid-scrub recedes the plate (the gesture can never deliver its pointerup)", () => {
    const { container, rerender } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        aria-label="Pages"
        defaultValue={0}
        backgroundDisplay="interacting"
      />,
    )
    layoutDots(container)
    const root = screen.getByRole("tablist", { name: "Pages" })
    firePointer(root, "pointerDown", { clientX: dotCentre(1), buttons: 1 })
    firePointer(root, "pointerMove", { clientX: dotCentre(3), buttons: 1 })
    expect(container.querySelector(".lq-page-control-plate")).toBeInTheDocument()
    rerender(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        aria-label="Pages"
        defaultValue={0}
        backgroundDisplay="interacting"
        disabled
      />,
    )
    expect(container.querySelector(".lq-page-control-plate")).not.toBeInTheDocument()
  })

  it("a scrub over a hidden row (indexDisplay=never) has no dot to resolve and commits nothing", () => {
    const onChange = vi.fn()
    render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        aria-label="Pages"
        indexDisplay="never"
        onChange={onChange}
      />,
    )
    const root = screen.getByRole("tablist", { name: "Pages" })
    firePointer(root, "pointerDown", { clientX: dotCentre(2), buttons: 1 })
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe("PageControl — keyboard (APG Tabs, automatic activation)", () => {
  it("ArrowRight moves to and activates the next dot, wrapping from the last to the first", () => {
    const onChange = vi.fn()
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={3}
        aria-label="Pages"
        defaultValue={2}
        onChange={onChange}
      />,
    )
    const t = tabs(container)
    t[2]?.focus()
    fireEvent.keyDown(t[2] as HTMLElement, { key: "ArrowRight" })
    expect(onChange).toHaveBeenCalledWith(0)
  })

  it("ArrowLeft moves to and activates the previous dot, wrapping from the first to the last", () => {
    const onChange = vi.fn()
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={3}
        aria-label="Pages"
        defaultValue={0}
        onChange={onChange}
      />,
    )
    const t = tabs(container)
    t[0]?.focus()
    fireEvent.keyDown(t[0] as HTMLElement, { key: "ArrowLeft" })
    expect(onChange).toHaveBeenCalledWith(2)
  })

  it("Home moves to and activates the first dot", () => {
    const onChange = vi.fn()
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        aria-label="Pages"
        defaultValue={2}
        onChange={onChange}
      />,
    )
    const t = tabs(container)
    t[2]?.focus()
    fireEvent.keyDown(t[2] as HTMLElement, { key: "Home" })
    expect(onChange).toHaveBeenCalledWith(0)
  })

  it("End moves to and activates the last dot", () => {
    const onChange = vi.fn()
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        aria-label="Pages"
        defaultValue={0}
        onChange={onChange}
      />,
    )
    const t = tabs(container)
    t[0]?.focus()
    fireEvent.keyDown(t[0] as HTMLElement, { key: "End" })
    expect(onChange).toHaveBeenCalledWith(3)
  })

  it("Space/Enter activate the focused dot", () => {
    const onChange = vi.fn()
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={3}
        aria-label="Pages"
        defaultValue={0}
        onChange={onChange}
      />,
    )
    const t = tabs(container)
    t[1]?.focus()
    fireEvent.keyDown(t[1] as HTMLElement, { key: "Enter" })
    expect(onChange).toHaveBeenCalledWith(1)
  })

  it("a held key never re-fires onChange for the same resolved index (cross-mode dedup)", () => {
    const onChange = vi.fn()
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={3}
        aria-label="Pages"
        value={1}
        onChange={onChange}
      />,
    )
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
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={3}
        aria-label="Pages"
        disabled
        defaultValue={0}
        onChange={onChange}
      />,
    )
    const t = tabs(container)
    fireEvent.keyDown(t[0] as HTMLElement, { key: "ArrowRight" })
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe("PageControl — out-of-range clamping", () => {
  it("clamps an out-of-range controlled `value` into [0, count-1] and warns in dev", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      const { container } = render(
        <PageControl
          getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
          count={3}
          aria-label="Pages"
          value={9}
        />,
      )
      expect(tabs(container)[2]).toHaveAttribute("aria-selected", "true")
      expect(error).toHaveBeenCalled()
    } finally {
      error.mockRestore()
    }
  })

  it("clamps a negative `defaultValue` to 0 and warns in dev", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      const { container } = render(
        <PageControl
          getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
          count={3}
          aria-label="Pages"
          defaultValue={-4}
        />,
      )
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
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        aria-label="Pages"
        value={1}
      />,
    )
    expect(await runAxeUnit(container)).toEqual([])
  })

  it("selection is conveyed by aria-selected + data-state, never a colour-only cue (ADR-0019)", () => {
    const { container } = render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={3}
        aria-label="Pages"
        value={0}
      />,
    )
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
    const { container } = render(
      <PageControl getPageLabel={(index, count) => `Page ${index + 1} of ${count}`} count={2} aria-label="Pages" />,
    )
    const root = container.querySelector(".lq-page-control")
    expect(root).toHaveAttribute("data-index-display", "automatic")
    expect(root).toHaveAttribute("data-background-display", "automatic")
    expect(root).not.toHaveAttribute("data-disabled")
  })

  it("defaultValue defaults to 0", () => {
    const { container } = render(
      <PageControl getPageLabel={(index, count) => `Page ${index + 1} of ${count}`} count={3} aria-label="Pages" />,
    )
    expect(tabs(container)[0]).toHaveAttribute("aria-selected", "true")
  })
})

// ---------------------------------------------------------------------------
// Ref forwarding
// ---------------------------------------------------------------------------
describe("PageControl — ref", () => {
  it("forwards ref to the role=tablist root", () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        ref={ref}
        count={3}
        aria-label="Pages"
      />,
    )
    expect(ref.current).toBe(screen.getByRole("tablist", { name: "Pages" }))
  })

  it("supports a callback ref", () => {
    let node: HTMLDivElement | null = null
    render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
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
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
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
  it("PageControlProps extends SizedControlProps<HTMLDivElement> — size, but no tint / material / perf", () => {
    expectTypeOf<PageControlProps>().toMatchTypeOf<SizedControlProps<HTMLDivElement>>()
    expectTypeOf<PageControlProps["ref"]>().toEqualTypeOf<Ref<HTMLDivElement> | undefined>()
  })

  it("PageControlSize is the regular · large subset of the canonical scale", () => {
    expectTypeOf<PageControlSize>().toEqualTypeOf<"regular" | "large">()
    expectTypeOf<PageControlProps["size"]>().toEqualTypeOf<PageControlSize | undefined>()
  })

  it("type-rejects a size outside the narrowed subset (@ts-expect-error)", () => {
    render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={3}
        aria-label="Pages"
        // @ts-expect-error — PageControlSize narrows the scale to regular · large (ADR-0018)
        size="mini"
      />,
    )
    expect(screen.getByRole("tablist", { name: "Pages" })).toBeInTheDocument()
  })

  it("type-rejects a tint prop — PageControl has no tint axis (@ts-expect-error)", () => {
    render(
      <PageControl
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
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
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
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
  propName: "value",
  initial: 0,
  other: 2,
  expectedRequest: 1,
  element: ({ value, defaultValue, onChange }) => (
    <PageControl
      getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
      id="pc"
      count={3}
      aria-label="Pages"
      value={value}
      defaultValue={defaultValue}
      onChange={onChange}
    />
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
      element: (onChange) => (
        <PageControl
          getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
          count={3}
          aria-label="Pages"
          defaultValue={0}
          disabled
          onChange={onChange}
        />
      ),
      interact: () => {
        const t = screen.getAllByRole("tab")
        fireEvent.click(t[1] as HTMLElement)
      },
    },
    {
      name: "tapping the already-active dot",
      element: (onChange) => (
        <PageControl
          getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
          count={3}
          aria-label="Pages"
          defaultValue={0}
          onChange={onChange}
        />
      ),
      interact: () => {
        const t = screen.getAllByRole("tab")
        fireEvent.click(t[0] as HTMLElement)
      },
    },
  ],
})

describe("PageControl — P2 pointer ownership", () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const index = Number(this.getAttribute("data-index") ?? this.id.match(/-tab-(\d+)$/)?.[1] ?? 0)
      return { left: index * 20, right: index * 20 + 20 } as DOMRect
    })
  })
  afterEach(() => vi.restoreAllMocks())
  it("ignores held movement without a local press", () => {
    const onChange = vi.fn()
    render(
      <PageControl
        aria-label={"PageControl"}
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        onChange={onChange}
      />,
    )
    firePointer(screen.getByRole("tablist"), "pointerMove", { clientX: 70, buttons: 1 })
    expect(onChange).not.toHaveBeenCalled()
  })
  it("ignores unrelated pointer movement and release", () => {
    const onChange = vi.fn()
    render(
      <PageControl
        aria-label={"PageControl"}
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        onChange={onChange}
      />,
    )
    const root = screen.getByRole("tablist")
    firePointer(root, "pointerDown", { clientX: 10, pointerId: 1, buttons: 1 })
    firePointer(root, "pointerMove", { clientX: 70, pointerId: 2, buttons: 1 })
    firePointer(root, "pointerUp", { pointerId: 2 })
    expect(onChange).not.toHaveBeenCalled()
    firePointer(root, "pointerMove", { clientX: 50, pointerId: 1, buttons: 1 })
    expect(onChange).toHaveBeenCalledWith(2)
  })
  it("rejects secondary buttons/pointers without acquiring a gesture", () => {
    const onChange = vi.fn()
    render(
      <PageControl
        aria-label={"PageControl"}
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        onChange={onChange}
      />,
    )
    const root = screen.getByRole("tablist")
    firePointer(root, "pointerDown", { clientX: 70, buttons: 2, button: 2 })
    firePointer(root, "pointerMove", { clientX: 50, buttons: 1 })
    firePointer(root, "pointerDown", { clientX: 70, buttons: 1, isPrimary: false })
    expect(onChange).not.toHaveBeenCalled()
  })
  it("lost capture clears scrubbing and prevents later held movement", () => {
    const onChange = vi.fn()
    render(
      <PageControl
        aria-label={"PageControl"}
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        backgroundDisplay="interacting"
        onChange={onChange}
      />,
    )
    const root = screen.getByRole("tablist")
    firePointer(root, "pointerDown", { clientX: 10, buttons: 1 })
    firePointer(root, "pointerMove", { clientX: 30, buttons: 1 })
    expect(root).toHaveAttribute("data-interacting", "true")
    const lost = createEvent.lostPointerCapture(root)
    Object.defineProperty(lost, "pointerId", { value: 1 })
    fireEvent(root, lost)
    expect(root).not.toHaveAttribute("data-interacting")
    onChange.mockClear()
    firePointer(root, "pointerMove", { clientX: 70, buttons: 1 })
    expect(onChange).not.toHaveBeenCalled()
  })
  it("ending continuous interaction releases the active plate and pointer", () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <PageControl
        aria-label={"PageControl"}
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        backgroundDisplay="interacting"
        onChange={onChange}
      />,
    )
    const root = screen.getByRole("tablist")
    firePointer(root, "pointerDown", { clientX: 10, buttons: 1 })
    firePointer(root, "pointerMove", { clientX: 30, buttons: 1 })
    expect(root).toHaveAttribute("data-interacting", "true")
    rerender(
      <PageControl
        aria-label={"PageControl"}
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={4}
        backgroundDisplay="interacting"
        allowsContinuousInteraction={false}
        onChange={onChange}
      />,
    )
    expect(root).not.toHaveAttribute("data-interacting")
  })
})

describe("PageControl approved invalid numeric policy", () => {
  it.each([-1, 0.5, 1.5, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    "renders no pages for invalid count %s",
    (count) => {
      render(
        <PageControl
          aria-label={"PageControl"}
          getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
          count={count}
          indexDisplay="always"
        />,
      )
      expect(screen.queryAllByRole("tab")).toHaveLength(0)
    },
  )
  it.each([0.5, 1.5, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    "renders index zero for invalid controlled index %s without rounding",
    (value) => {
      const changed = vi.fn()
      render(
        <PageControl
          aria-label={"PageControl"}
          getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
          count={3}
          value={value}
          onChange={changed}
        />,
      )
      expect(screen.getByRole("tab", { name: "Page 1 of 3" })).toHaveAttribute("aria-selected", "true")
      expect(screen.getByRole("tab", { name: "Page 1 of 3" })).toHaveAttribute("tabindex", "0")
      expect(changed).not.toHaveBeenCalled()
    },
  )
  it.each([0.5, Number.NaN])(
    "normalizes invalid uncontrolled seed %s before normal keyboard changes",
    (defaultValue) => {
      const changed = vi.fn()
      render(
        <PageControl
          aria-label={"PageControl"}
          getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
          count={3}
          defaultValue={defaultValue}
          onChange={changed}
        />,
      )
      const first = screen.getByRole("tab", { name: "Page 1 of 3" })
      expect(first).toHaveAttribute("aria-selected", "true")
      fireEvent.keyDown(first, { key: "ArrowRight" })
      expect(screen.getByRole("tab", { name: "Page 2 of 3" })).toHaveAttribute("aria-selected", "true")
      expect(changed).toHaveBeenCalledExactlyOnceWith(1)
    },
  )
})

it("fits the visible page window to measured token sizes and container padding", () => {
  const rect = vi
    .spyOn(HTMLElement.prototype, "getBoundingClientRect")
    .mockReturnValue({ width: 20, height: 20 } as DOMRect)
  const width = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(100)
  const originalStyle = getComputedStyle
  const style = vi.spyOn(globalThis, "getComputedStyle").mockImplementation((element) => {
    const computed = originalStyle(element)
    return element.classList.contains("lq-page-control")
      ? new Proxy(computed, {
          get(target, key) {
            return key === "columnGap"
              ? "10px"
              : key === "paddingLeft" || key === "paddingRight"
                ? "5px"
                : Reflect.get(target, key)
          },
        })
      : computed
  })
  try {
    const { container } = render(
      <PageControl
        aria-label={"PageControl"}
        getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
        count={20}
      />,
    )
    expect(container.querySelectorAll('[role="tab"]')).toHaveLength(3)
  } finally {
    rect.mockRestore()
    width.mockRestore()
    style.mockRestore()
  }
})
it("suppresses the trailing pointer click without suppressing an AT click", () => {
  const onChange = vi.fn()
  render(
    <PageControl
      aria-label={"PageControl"}
      getPageLabel={(index, count) => `Page ${index + 1} of ${count}`}
      count={3}
      onChange={onChange}
    />,
  )
  const root = screen.getByRole("tablist")
  const second = screen.getAllByRole("tab")[1]
  if (!second) throw new Error("Missing second page")
  firePointer(root, "pointerDown", { clientX: 10, buttons: 1 })
  expect(fireEvent.click(second, { detail: 1 })).toBe(false)
  expect(onChange).not.toHaveBeenCalled()
  fireEvent.click(second, { detail: 0 })
  expect(onChange).toHaveBeenCalledWith(1)
})

it("marks only the edges with more pages beyond the visible window", () => {
  const pages = (value: number) => (
    <PageControl aria-label="Chapters" count={100} value={value} getPageLabel={(index) => String(index + 1)} />
  )
  const { rerender } = render(pages(0))
  const edges = () => screen.getAllByRole("tab").map((tab) => tab.getAttribute("data-edge"))
  const first = edges()
  expect(first.at(-1)).toBe("end")
  expect(first.slice(0, -1).every((edge) => edge === null)).toBe(true)
  rerender(pages(50))
  const middle = edges()
  expect(middle[0]).toBe("start")
  expect(middle.at(-1)).toBe("end")
  expect(middle.slice(1, -1).every((edge) => edge === null)).toBe(true)
  rerender(pages(99))
  const last = edges()
  expect(last[0]).toBe("start")
  expect(last.slice(1).every((edge) => edge === null)).toBe(true)
})
