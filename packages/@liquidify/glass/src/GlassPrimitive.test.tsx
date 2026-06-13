import { render } from "@testing-library/react"
import type { CSSProperties } from "react"
import { createRef } from "react"
import { describe, expect, it } from "vitest"
import { CORNER_RADIUS_VAR, GlassPrimitive } from "./GlassPrimitive"

describe("GlassPrimitive", () => {
  it("renders a div carrying the lq-glass class by default", () => {
    const { container } = render(<GlassPrimitive>hi</GlassPrimitive>)
    const el = container.firstElementChild as HTMLElement
    expect(el.tagName).toBe("DIV")
    expect(el.classList.contains("lq-glass")).toBe(true)
  })

  it("merges a consumer className after the base class", () => {
    const { container } = render(<GlassPrimitive className="card">hi</GlassPrimitive>)
    expect((container.firstElementChild as HTMLElement).className).toBe("lq-glass card")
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

  it("forwards a ref to the rendered element", () => {
    let node: HTMLElement | null = null
    render(
      <GlassPrimitive
        ref={(el) => {
          node = el
        }}
      >
        hi
      </GlassPrimitive>,
    )
    expect(node).toBeInstanceOf(HTMLDivElement)
    expect((node as unknown as HTMLElement).classList.contains("lq-glass")).toBe(true)
  })

  it("applies the composed layer vars as inline custom properties", () => {
    const { container } = render(<GlassPrimitive>hi</GlassPrimitive>)
    const el = container.firstElementChild as HTMLElement
    // saturate is per-platform engine-token-driven (LQ-502); 1.8 is the fallback.
    expect(el.style.getPropertyValue("--lq-glass-saturate")).toBe("var(--lq-glass-engine-saturate, 1.1)")
    expect(el.style.getPropertyValue("--lq-glass-tint")).toBe(
      "light-dark(var(--lq-color-glass-tint-light), var(--lq-color-glass-tint-dark))",
    )
  })

  it("lets a consumer style override a single custom property", () => {
    const { container } = render(
      <GlassPrimitive style={{ "--lq-glass-saturate": "1" } as CSSProperties}>hi</GlassPrimitive>,
    )
    const el = container.firstElementChild as HTMLElement
    expect(el.style.getPropertyValue("--lq-glass-saturate")).toBe("1")
    expect(el.style.getPropertyValue("--lq-glass-tint")).toBe(
      "light-dark(var(--lq-color-glass-tint-light), var(--lq-color-glass-tint-dark))",
    )
  })

  it("delegates data-glass-material and data-glass-perf to useGlass (ADR-0007)", () => {
    const { container } = render(<GlassPrimitive>hi</GlassPrimitive>)
    const el = container.firstElementChild as HTMLElement
    expect(el.getAttribute("data-glass-material")).toBe("regular")
    expect(el.getAttribute("data-glass-perf")).toBe("low")
  })

  it("forwards explicit material and perf to the rendered element", () => {
    const { container } = render(
      <GlassPrimitive material="clear" perf="high">
        hi
      </GlassPrimitive>,
    )
    const el = container.firstElementChild as HTMLElement
    expect(el.getAttribute("data-glass-material")).toBe("clear")
    expect(el.getAttribute("data-glass-perf")).toBe("high")
  })

  it("forwards an object (createRef) ref to the rendered element", () => {
    const ref = createRef<HTMLDivElement>()
    render(<GlassPrimitive ref={ref}>hi</GlassPrimitive>)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it("writes --lq-glass-corner-radius from a string borderRadius style prop", () => {
    const { container } = render(<GlassPrimitive style={{ borderRadius: "12px" }}>hi</GlassPrimitive>)
    const el = container.firstElementChild as HTMLElement
    // jsdom does not compute radius to uniform corner values, so the fallback
    // (consumerBorderRadius string) is used. The custom property is set.
    expect(el.style.getPropertyValue(CORNER_RADIUS_VAR)).toBe("12px")
  })

  it("writes --lq-glass-corner-radius from a numeric borderRadius style prop", () => {
    const { container } = render(
      // React expands 8 (number) to "8px" for style.borderRadius
      <GlassPrimitive style={{ borderRadius: 8 } as CSSProperties}>hi</GlassPrimitive>,
    )
    const el = container.firstElementChild as HTMLElement
    expect(el.style.getPropertyValue(CORNER_RADIUS_VAR)).toBe("8px")
  })

  it("type-checks element-specific props through a refined `as` (LQ review #5)", () => {
    // Compile-time assertion: `as="a"` accepts an anchor `href`, and the ref is
    // typed to the anchor element — neither was possible under the v0.1 div-only
    // typing. Runtime just confirms the props land on the element.
    let node: HTMLAnchorElement | null = null
    const { container } = render(
      <GlassPrimitive
        as="a"
        href="https://example.com"
        ref={(el) => {
          node = el
        }}
      >
        link
      </GlassPrimitive>,
    )
    const el = container.firstElementChild as HTMLAnchorElement
    expect(el.tagName).toBe("A")
    expect(el.getAttribute("href")).toBe("https://example.com")
    expect(node).toBeInstanceOf(HTMLAnchorElement)
  })
})
