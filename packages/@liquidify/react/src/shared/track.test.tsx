/**
 * Unit suite for the Track primitive.
 *
 * Track is the shared pill container the interactive controls render: a single
 * aria-hidden span with the base `lq-track` class and a ref-forwarding slot.
 * StatusBar composes it; Toggle and SegmentedControl wrap their Thumb in it.
 *
 * Coverage target (ADR-0002): 100% line.
 *
 * Mutation probe (ADR-0002): drop the host `className` from the join (render
 * only `"lq-track"`) — the "appends host className" test goes red.
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, render } from "@testing-library/react"
import { createRef } from "react"
import { afterEach, describe, expect, it } from "vitest"
import { Track } from "./track"

afterEach(() => {
  cleanup()
})

// ---------------------------------------------------------------------------
// 1. DOM structure
// ---------------------------------------------------------------------------
describe("Track — DOM structure", () => {
  it("renders a span with base lq-track class", () => {
    const { container } = render(<Track />)
    expect(container.querySelector(".lq-track")).toBeInTheDocument()
  })

  it("is aria-hidden", () => {
    const { container } = render(<Track />)
    expect(container.querySelector(".lq-track")).toHaveAttribute("aria-hidden", "true")
  })

  it("renders children inside the span", () => {
    const { container } = render(
      <Track>
        <span data-testid="child" />
      </Track>,
    )
    const child = container.querySelector("[data-testid='child']")
    expect(child).toBeInTheDocument()
    expect(container.querySelector(".lq-track")?.contains(child)).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// 2. CSS class composition
// ---------------------------------------------------------------------------
describe("Track — className composition", () => {
  it("appends host className with no literal 'undefined'", () => {
    const { container } = render(<Track className="lq-toggle-indicator-track" />)
    const classes = container.querySelector(".lq-track")?.className.split(/\s+/)
    expect(classes).toContain("lq-track")
    expect(classes).toContain("lq-toggle-indicator-track")
    expect(classes).not.toContain("undefined")
  })

  it("renders with only lq-track when no className supplied", () => {
    const { container } = render(<Track />)
    expect(container.querySelector(".lq-track")?.className.trim()).toBe("lq-track")
  })
})

// ---------------------------------------------------------------------------
// 3. Ref forwarding
// ---------------------------------------------------------------------------
describe("Track — ref forwarding", () => {
  it("forwards an object ref to the span", () => {
    const ref = createRef<HTMLSpanElement>()
    const { container } = render(<Track ref={ref} />)
    expect(ref.current).not.toBeNull()
    expect(ref.current).toBe(container.querySelector(".lq-track"))
  })

  it("supports a callback ref", () => {
    let node: HTMLSpanElement | null = null
    render(
      <Track
        ref={(n) => {
          node = n
        }}
      />,
    )
    expect(node).not.toBeNull()
    expect(node).toHaveClass("lq-track")
  })
})
