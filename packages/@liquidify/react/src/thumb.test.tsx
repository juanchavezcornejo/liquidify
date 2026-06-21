/**
 * Unit suite for the Thumb primitive (LQ-711).
 *
 * Thumb is the shared glass knob both Toggle and Slider render — one
 * `GlassPrimitive material="clear"` wrapping an opaque coat pill. The host
 * supplies its own geometry / coat classes; Thumb adds the base `lq-thumb` /
 * `lq-thumb-coat` classes and the fixed engine glass detail. Coverage target
 * (ADR-0002): 100% line.
 *
 * Mutation probe (ADR-0002): drop the spread of the host `className` (render only
 * `"lq-thumb"`) — the "appends a host className" test goes red.
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, render } from "@testing-library/react"
import { createRef } from "react"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { Thumb } from "./thumb"

beforeEach(() => {
  document.documentElement.setAttribute("data-platform", "macos")
})

afterEach(() => {
  document.documentElement.removeAttribute("data-platform")
  cleanup()
})

describe("Thumb", () => {
  it("renders one glass thumb carrying the base lq-thumb + lq-glass classes", () => {
    const { container } = render(<Thumb />)
    const thumb = container.querySelector(".lq-thumb")
    expect(thumb).toBeInTheDocument()
    expect(thumb).toHaveClass("lq-glass")
  })

  it("is a clear-material glass surface (the fixed engine detail, not a knob)", () => {
    const { container } = render(<Thumb />)
    expect(container.querySelector(".lq-thumb")).toHaveAttribute("data-glass-material", "clear")
  })

  it("wraps a single decorative coat carrying the base lq-thumb-coat class", () => {
    const { container } = render(<Thumb />)
    const coat = container.querySelector(".lq-thumb-coat")
    expect(coat).toBeInTheDocument()
    expect(coat).toHaveAttribute("aria-hidden", "true")
  })

  it("appends a host className with no literal 'undefined'", () => {
    const { container } = render(<Thumb className="lq-slider-thumb" />)
    const classes = container.querySelector(".lq-thumb")?.getAttribute("class")?.split(/\s+/)
    expect(classes).toContain("lq-thumb")
    expect(classes).toContain("lq-slider-thumb")
    expect(classes).not.toContain("undefined")
  })

  it("appends a host coatClassName with no literal 'undefined'", () => {
    const { container } = render(<Thumb coatClassName="lq-slider-coat" />)
    const classes = container.querySelector(".lq-thumb-coat")?.getAttribute("class")?.split(/\s+/)
    expect(classes).toContain("lq-thumb-coat")
    expect(classes).toContain("lq-slider-coat")
    expect(classes).not.toContain("undefined")
  })

  it("forwards a ref to the rendered thumb element", () => {
    const ref = createRef<HTMLDivElement>()
    render(<Thumb ref={ref} />)
    expect(ref.current).not.toBeNull()
    expect(ref.current).toHaveClass("lq-thumb")
  })
})
