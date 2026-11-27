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
import { IncreaseContrast } from "@liquidify/glass"
import { cleanup, render, screen } from "@testing-library/react"
import type { Ref } from "react"
import { createRef, StrictMode } from "react"
import { afterEach, beforeEach, describe, expect, expectTypeOf, it } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Divider, type DividerProps } from "./divider"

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

  it("does not apply material or performance attributes", () => {
    render(<Divider />)
    const el = screen.getByRole("separator")
    expect(el).not.toHaveAttribute("data-glass-material")
    expect(el).not.toHaveAttribute("data-glass-perf")
  })
})

// ---------------------------------------------------------------------------
// 4. ref forwarding (charter §4 rules 1/2/4 — ref narrowed to
//    `Ref<HTMLDivElement>`, truthfully targeting the `role="separator"`
//    root <div>)
// ---------------------------------------------------------------------------
describe("Divider — ref", () => {
  it("forwards an object ref typed HTMLDivElement to the role=separator root", () => {
    const ref = createRef<HTMLDivElement>()
    render(<Divider ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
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

// ---------------------------------------------------------------------------
// 5. Type contracts (charter §4) — compile-time, enforced by
//    `pnpm run typecheck` (tsc --noEmit). `expectTypeOf` assertions run as
//    harmless no-ops under `vitest run`; a `@ts-expect-error` line fails
//    typecheck if the guarded error stops occurring (the contract regressed).
// ---------------------------------------------------------------------------
describe("Divider — type contracts", () => {
  it("ref is narrowed to Ref<HTMLDivElement>", () => {
    expectTypeOf<DividerProps["ref"]>().toEqualTypeOf<Ref<HTMLDivElement> | undefined>()
  })

  it("rejects a ref typed to a different element (type-only)", () => {
    // @ts-expect-error — `Ref<HTMLSpanElement>` is not assignable to `Ref<HTMLDivElement>`.
    const bad: DividerProps = { ref: createRef<HTMLSpanElement>() }
    expect(bad).toBeDefined()
  })
})

// ---------------------------------------------------------------------------
// 6. StrictMode teardown (§8 effect/transient-state contract — the
//    obligatory-glass `useGlass` seam double-invokes under StrictMode)
// ---------------------------------------------------------------------------
describe("Divider — StrictMode", () => {
  it("renders exactly one separator under StrictMode and tears down cleanly on unmount", () => {
    const { unmount } = render(
      <StrictMode>
        <Divider />
      </StrictMode>,
    )
    expect(screen.getAllByRole("separator")).toHaveLength(1)
    expect(() => unmount()).not.toThrow()
    expect(screen.queryByRole("separator")).not.toBeInTheDocument()
  })
})

// Mutation-Probe: omit data-glass-contrast from Divider's root; provider-on
// assertions fail. Replacing the root on provider updates breaks ref identity.
it("forwards only the app contrast state while remaining material-less", () => {
  render(
    <IncreaseContrast level="on">
      <Divider />
    </IncreaseContrast>,
  )
  const rule = screen.getByRole("separator")
  expect(rule).toHaveAttribute("data-glass-contrast", "on")
  expect(rule).not.toHaveClass("lq-glass")
  for (const attribute of [
    "data-glass-material",
    "data-glass-perf",
    "data-glass-backdrop",
    "data-glass-shape",
    "style",
  ]) {
    expect(rule).not.toHaveAttribute(attribute)
  }
})

it.each(["auto", "off"] as const)("nearest %s provider cancels ancestor app forcing", (level) => {
  render(
    <IncreaseContrast level="on">
      <IncreaseContrast level={level}>
        <Divider />
      </IncreaseContrast>
    </IncreaseContrast>,
  )
  expect(screen.getByRole("separator")).not.toHaveAttribute("data-glass-contrast")
})

it("updates contrast and orientation without replacing the node or churning a stable ref", () => {
  const attached: (HTMLDivElement | null)[] = []
  let cleanups = 0
  const ref = (node: HTMLDivElement | null) => {
    attached.push(node)
    return () => {
      cleanups += 1
    }
  }
  const view = render(
    <IncreaseContrast level="on">
      <Divider ref={ref} />
    </IncreaseContrast>,
  )
  const rule = screen.getByRole("separator")
  view.rerender(
    <IncreaseContrast level="off">
      <Divider ref={ref} orientation="vertical" />
    </IncreaseContrast>,
  )
  expect(screen.getByRole("separator")).toBe(rule)
  expect(rule).not.toHaveAttribute("data-glass-contrast")
  expect(rule).toHaveAttribute("aria-orientation", "vertical")
  view.rerender(
    <IncreaseContrast level="on">
      <Divider ref={ref} />
    </IncreaseContrast>,
  )
  expect(rule).toHaveAttribute("data-glass-contrast", "on")
  expect(attached).toEqual([rule])
  expect(cleanups).toBe(0)
  view.unmount()
  expect(cleanups).toBe(1)
})
