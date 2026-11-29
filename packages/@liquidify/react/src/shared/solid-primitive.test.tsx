/**
 * Unit suite for the shared {@link SolidPrimitive} — the non-glass sibling of
 * `GlassPrimitive` (LQ-721).
 *
 * SolidPrimitive is the base opaque surface: a polymorphic container that
 * applies the `lq-solid` base class (fill + radius, no glass/specular) and
 * forwards `as`/`className`/`style`/`ref` and all native props of the rendered
 * element. It carries no row-group semantics of its own — `Card` layers those
 * on top.
 */

import { IncreaseContrast } from "@liquidify/glass"
import { cleanup, render, screen } from "@testing-library/react"
import { createRef } from "react"
import { afterEach, describe, expect, it } from "vitest"
import { SolidPrimitive } from "./solid-primitive"

afterEach(cleanup)

describe("SolidPrimitive", () => {
  it("renders a <div> with the lq-solid base class by default", () => {
    render(<SolidPrimitive data-testid="s">content</SolidPrimitive>)
    const el = screen.getByTestId("s")
    expect(el.tagName).toBe("DIV")
    expect(el).toHaveClass("lq-solid")
  })

  it("renders the polymorphic `as` element", () => {
    render(
      <SolidPrimitive as="section" data-testid="s">
        content
      </SolidPrimitive>,
    )
    expect(screen.getByTestId("s").tagName).toBe("SECTION")
  })

  it("appends the caller's className after lq-solid, no literal 'undefined'", () => {
    render(
      <SolidPrimitive className="lq-card" data-testid="s">
        content
      </SolidPrimitive>,
    )
    const classes = screen.getByTestId("s").className.split(/\s+/)
    expect(classes).toContain("lq-solid")
    expect(classes).toContain("lq-card")
    expect(classes).not.toContain("undefined")
  })

  it("omits className without a literal 'undefined' when none is given", () => {
    render(<SolidPrimitive data-testid="s">content</SolidPrimitive>)
    expect(screen.getByTestId("s").className.split(/\s+/)).not.toContain("undefined")
  })

  it("forwards native props (id, role, aria-*) through ...rest", () => {
    render(
      <SolidPrimitive data-testid="s" id="grp" role="group" aria-labelledby="h1">
        content
      </SolidPrimitive>,
    )
    const el = screen.getByTestId("s")
    expect(el).toHaveAttribute("id", "grp")
    expect(el).toHaveAttribute("role", "group")
    expect(el).toHaveAttribute("aria-labelledby", "h1")
  })

  it("maps `color` to the data-color attribute the cascade reads", () => {
    render(
      <SolidPrimitive color="red" data-testid="s">
        content
      </SolidPrimitive>,
    )
    expect(screen.getByTestId("s")).toHaveAttribute("data-color", "red")
  })

  it("supports the grouped-grey tokens too", () => {
    render(
      <SolidPrimitive color="gray-3" data-testid="s">
        content
      </SolidPrimitive>,
    )
    expect(screen.getByTestId("s")).toHaveAttribute("data-color", "gray-3")
  })

  it("omits data-color entirely when no color is given (default fill)", () => {
    render(<SolidPrimitive data-testid="s">content</SolidPrimitive>)
    expect(screen.getByTestId("s")).not.toHaveAttribute("data-color")
  })

  it("forwards an object ref to the rendered element", () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <SolidPrimitive ref={ref} data-testid="s">
        content
      </SolidPrimitive>,
    )
    expect(ref.current).toBeInstanceOf(HTMLElement)
    expect(ref.current?.tagName).toBe("DIV")
    expect(ref.current).toHaveClass("lq-solid")
  })

  it("supports a callback ref", () => {
    let node: HTMLElement | null = null
    render(
      <SolidPrimitive
        ref={(n) => {
          node = n
        }}
      >
        content
      </SolidPrimitive>,
    )
    expect(node).toBeInstanceOf(HTMLElement)
  })
})

// Mutation-Probe: omit the provider-derived scope marker; nested/live scope tests fail.
describe("SolidPrimitive contrast scopes", () => {
  it("keeps the default surface unchanged and follows the nearest live provider", () => {
    const view = (level: "auto" | "on" | "off") => (
      <IncreaseContrast level={level}>
        <SolidPrimitive data-testid="scope">content</SolidPrimitive>
      </IncreaseContrast>
    )
    const { rerender } = render(view("on"))
    const el = screen.getByTestId("scope")
    expect(el).toHaveAttribute("data-lq-contrast", "on")
    expect(el).not.toHaveClass("lq-glass")
    expect(el).not.toHaveAttribute("data-glass-material")
    expect(el).not.toHaveAttribute("style")
    rerender(view("off"))
    expect(screen.getByTestId("scope")).toBe(el)
    expect(el).toHaveAttribute("data-lq-contrast", "off")
    rerender(view("auto"))
    expect(el).toHaveAttribute("data-lq-contrast", "auto")
  })

  it("isolates siblings and preserves nested off and auto scopes", () => {
    render(
      <>
        <SolidPrimitive data-testid="outside" />
        <IncreaseContrast level="on">
          <SolidPrimitive data-testid="outer">
            <IncreaseContrast level="off">
              <SolidPrimitive data-testid="off" />
            </IncreaseContrast>
            <IncreaseContrast level="auto">
              <SolidPrimitive data-testid="auto" />
            </IncreaseContrast>
          </SolidPrimitive>
        </IncreaseContrast>
      </>,
    )
    expect(screen.getByTestId("outside")).not.toHaveAttribute("data-lq-contrast")
    expect(screen.getByTestId("outer")).toHaveAttribute("data-lq-contrast", "on")
    expect(screen.getByTestId("off")).toHaveAttribute("data-lq-contrast", "off")
    expect(screen.getByTestId("auto")).toHaveAttribute("data-lq-contrast", "auto")
  })
})
