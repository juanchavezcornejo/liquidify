/**
 * Unit suite for the Icon primitive (LQ-711).
 *
 * Icon is the minimal presentational glyph the Slider `bounds` variant flanks
 * its track with. v1 is a placeholder SVG keyed by `name`, decorative by default
 * (`aria-hidden`). Coverage target (ADR-0002): 100% line.
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, render } from "@testing-library/react"
import { createRef } from "react"
import { afterEach, describe, expect, it } from "vitest"
import { Icon } from "./icon"

afterEach(cleanup)

describe("Icon", () => {
  it("renders an <svg> placeholder glyph keyed by name", () => {
    const { container } = render(<Icon name="speaker" />)
    const svg = container.querySelector("svg")
    expect(svg).toBeInTheDocument()
    expect(svg).toHaveAttribute("data-icon", "speaker")
    expect(svg?.querySelector(".lq-icon-glyph")).toBeInTheDocument()
  })

  it("carries the lq-icon class and no literal 'undefined'", () => {
    const { container } = render(<Icon name="speaker.wave" />)
    const svg = container.querySelector("svg")
    expect(svg).toHaveClass("lq-icon")
    expect(svg?.getAttribute("class")?.split(/\s+/)).not.toContain("undefined")
  })

  it("is decorative by default (aria-hidden='true')", () => {
    const { container } = render(<Icon name="speaker" />)
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true")
  })

  it("forwards a consumer className", () => {
    const { container } = render(<Icon name="speaker" className="custom-x" />)
    const classes = container.querySelector("svg")?.getAttribute("class")?.split(/\s+/)
    expect(classes).toContain("lq-icon")
    expect(classes).toContain("custom-x")
  })

  it("applies the tint via data-tint", () => {
    const { container } = render(<Icon name="speaker" tint="blue" />)
    expect(container.querySelector("svg")).toHaveAttribute("data-tint", "blue")
  })

  it("renders the same placeholder for an unknown name", () => {
    const { container } = render(<Icon name="totally-unknown-glyph" />)
    const svg = container.querySelector("svg")
    expect(svg).toHaveAttribute("data-icon", "totally-unknown-glyph")
    expect(svg?.querySelector(".lq-icon-glyph")).toBeInTheDocument()
  })

  it("forwards a ref to the rendered <svg>", () => {
    const ref = createRef<SVGSVGElement>()
    render(<Icon name="speaker" ref={ref as never} />)
    expect(ref.current).toBeInstanceOf(SVGSVGElement)
  })
})
