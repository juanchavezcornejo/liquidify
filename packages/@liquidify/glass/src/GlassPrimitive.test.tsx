import { render } from "@testing-library/react"
import type { CSSProperties } from "react"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { GlassPrimitive, MISSING_ROOT_ATTR } from "./GlassPrimitive"
import { GlassRoot } from "./GlassRoot"

beforeEach(() => {
  document.documentElement.setAttribute("data-platform", "macos")
})
afterEach(() => {
  document.documentElement.removeAttribute("data-platform")
})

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

  it("stamps the dev missing-root marker when rendered outside a GlassRoot (LQ review #2)", () => {
    const { container } = render(<GlassPrimitive>orphan</GlassPrimitive>)
    expect((container.firstElementChild as HTMLElement).hasAttribute(MISSING_ROOT_ATTR)).toBe(true)
  })

  it("omits the marker when rendered inside a GlassRoot (LQ review #2)", () => {
    const { getByText } = render(
      <GlassRoot>
        <GlassPrimitive>nested</GlassPrimitive>
      </GlassRoot>,
    )
    expect((getByText("nested") as HTMLElement).hasAttribute(MISSING_ROOT_ATTR)).toBe(false)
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
