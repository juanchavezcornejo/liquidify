import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { GlassPrimitive } from "./GlassPrimitive"

describe("GlassPrimitive", () => {
  it("renders a div carrying the lq-glass class and standard tier by default", () => {
    const { container } = render(<GlassPrimitive>hi</GlassPrimitive>)
    const el = container.firstElementChild as HTMLElement
    expect(el.tagName).toBe("DIV")
    expect(el.classList.contains("lq-glass")).toBe(true)
    expect(el.getAttribute("data-tier")).toBe("standard")
  })

  it("merges a consumer className after the base class", () => {
    const { container } = render(<GlassPrimitive className="card">hi</GlassPrimitive>)
    expect((container.firstElementChild as HTMLElement).className).toBe("lq-glass card")
  })

  it("negotiates cinematic up when WebGL is available", () => {
    const { container } = render(
      <GlassPrimitive cinematic capabilities={{ webgl: true }}>
        hi
      </GlassPrimitive>,
    )
    expect((container.firstElementChild as HTMLElement).getAttribute("data-tier")).toBe("cinematic")
  })

  it("does not trust a cinematic request without WebGL — stays standard", () => {
    const { container } = render(
      <GlassPrimitive cinematic capabilities={{ webgl: false }}>
        hi
      </GlassPrimitive>,
    )
    expect((container.firstElementChild as HTMLElement).getAttribute("data-tier")).toBe("standard")
  })

  it("renders as the polymorphic element and forwards rest props", () => {
    const { container } = render(
      <GlassPrimitive as="section" id="surface" aria-label="glass">
        body
      </GlassPrimitive>,
    )
    const el = container.firstElementChild as HTMLElement
    expect(el.tagName).toBe("SECTION")
    expect(el.id).toBe("surface")
    expect(el.getAttribute("aria-label")).toBe("glass")
  })

  it("renders its children", () => {
    const { getByText } = render(<GlassPrimitive>body</GlassPrimitive>)
    expect(getByText("body").textContent).toBe("body")
  })
})
