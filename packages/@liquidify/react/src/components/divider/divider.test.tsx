/**
 * Failing-first unit suite for the Divider component.
 *
 * Tests are derived from spec.md: the `role="separator"` root with
 * `aria-orientation`/`data-orientation` mirroring the `orientation` prop
 * (default `"horizontal"`), the inert glass seam (Divider participates in
 * the engine lifecycle via `useGlass()` but never applies `lq-glass`), the
 * absence of any `children`, non-focusability, ref forwarding, and
 * className composition.
 *
 * Coverage targets (ADR-0002): 100% line, ≥85% branch.
 *
 * Mutation probe (ADR-0002): change the `orientation` default in divider.tsx
 * from `orientation = "horizontal"` to `orientation = "vertical"` — the
 * "defaults orientation to horizontal" test goes red.
 *
 * Testing libraries used:
 *   - React Testing Library (render, screen, cleanup)
 *   - jest-dom matchers via vitest setup
 *   - vitest (describe, it, expect, beforeEach, afterEach)
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, render, screen } from "@testing-library/react"
import { createRef } from "react"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Divider } from "./divider"

beforeEach(() => {
  document.documentElement.setAttribute("data-platform", "macos")
})

afterEach(() => {
  document.documentElement.removeAttribute("data-platform")
  cleanup()
})

// ---------------------------------------------------------------------------
// 1. Rendering & anatomy (mutation probe: default orientation)
// ---------------------------------------------------------------------------
describe("Divider — rendering & anatomy", () => {
  it("renders role=separator", () => {
    render(<Divider />)
    expect(screen.getByRole("separator")).toBeInTheDocument()
  })

  it("defaults orientation to horizontal via data-orientation", () => {
    render(<Divider />)
    expect(screen.getByRole("separator")).toHaveAttribute("data-orientation", "horizontal")
  })

  it("renders orientation=vertical via data-orientation when set", () => {
    render(<Divider orientation="vertical" />)
    expect(screen.getByRole("separator")).toHaveAttribute("data-orientation", "vertical")
  })

  it("renders no children — a bare rule with an empty root", () => {
    render(<Divider />)
    expect(screen.getByRole("separator")).toBeEmptyDOMElement()
  })
})

// ---------------------------------------------------------------------------
// 2. Orientation ↔ accessibility (spec ## Accessibility, ## States)
// ---------------------------------------------------------------------------
describe("Divider — orientation & accessibility", () => {
  it("defaults aria-orientation to horizontal", () => {
    render(<Divider />)
    expect(screen.getByRole("separator")).toHaveAttribute("aria-orientation", "horizontal")
  })

  it("sets aria-orientation to vertical when orientation=vertical", () => {
    render(<Divider orientation="vertical" />)
    expect(screen.getByRole("separator")).toHaveAttribute("aria-orientation", "vertical")
  })

  it("re-renders aria-orientation and data-orientation together when orientation changes", () => {
    const { rerender } = render(<Divider orientation="horizontal" />)
    const el = screen.getByRole("separator")
    expect(el).toHaveAttribute("aria-orientation", "horizontal")
    rerender(<Divider orientation="vertical" />)
    expect(el).toHaveAttribute("aria-orientation", "vertical")
    expect(el).toHaveAttribute("data-orientation", "vertical")
  })

  it("carries no tabindex — never part of the tab sequence", () => {
    render(<Divider />)
    expect(screen.getByRole("separator")).not.toHaveAttribute("tabindex")
  })

  it("carries no accessible name", () => {
    render(<Divider />)
    expect(screen.getByRole("separator")).toHaveAccessibleName("")
  })

  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(<Divider />)
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 3. className composition & inert glass seam
// ---------------------------------------------------------------------------
describe("Divider — className & glass seam", () => {
  it("applies the lq-divider class and no literal 'undefined'", () => {
    render(<Divider />)
    const el = screen.getByRole("separator")
    expect(el.className).toContain("lq-divider")
    expect(el.className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards a consumer className", () => {
    render(<Divider className="custom-divider" />)
    const classes = screen.getByRole("separator").className.split(/\s+/)
    expect(classes).toContain("lq-divider")
    expect(classes).toContain("custom-divider")
  })

  it("renders no glass surface — never applies the lq-glass class", () => {
    render(<Divider />)
    expect(screen.getByRole("separator")).not.toHaveClass("lq-glass")
  })

  it("carries no data-glass-* attributes", () => {
    render(<Divider />)
    const el = screen.getByRole("separator")
    expect(el).not.toHaveAttribute("data-glass-material")
    expect(el).not.toHaveAttribute("data-glass-perf")
  })
})

// ---------------------------------------------------------------------------
// 4. ref forwarding
// ---------------------------------------------------------------------------
describe("Divider — ref", () => {
  it("forwards an object ref to the rendered root <div>", () => {
    const ref = createRef<HTMLElement>()
    render(<Divider ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLElement)
    expect(ref.current?.tagName).toBe("DIV")
    expect(ref.current).toHaveClass("lq-divider")
  })

  it("supports a callback ref", () => {
    let node: HTMLElement | null = null
    render(
      <Divider
        ref={(n) => {
          node = n
        }}
      />,
    )
    expect(node).toBeInstanceOf(HTMLElement)
    expect((node as HTMLElement | null)?.tagName).toBe("DIV")
  })
})
