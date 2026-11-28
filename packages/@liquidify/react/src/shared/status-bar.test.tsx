/**
 * Unit suite for the StatusBar primitive.
 *
 * StatusBar is the shared pill rail both ProgressIndicator (linear bar) and
 * Slider render — a pill groove + a tinted fill, optionally wrapping a Thumb.
 * When a `value` (0…1) is provided, the component writes `--lq-sb-fill-w` as a
 * CSS custom property on the fill span during rendering, so the first paint
 * already reflects progress. When value is omitted, fill is
 * externally driven (engine's `--lq-lens-x` for Slider).
 *
 * Coverage target (ADR-0002): 100% line.
 *
 * Mutation probe (ADR-0002): remove the `clamp` call (pass `value` raw to
 * the fill style without clamping) — the "value \> 1 is clamped to 100%" test goes red.
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, render } from "@testing-library/react"
import { createRef } from "react"
import { afterEach, describe, expect, it } from "vitest"
import { StatusBar } from "./status-bar"

afterEach(() => {
  cleanup()
})

// ---------------------------------------------------------------------------
// 1. DOM structure
// ---------------------------------------------------------------------------
describe("StatusBar — DOM structure", () => {
  it("renders a wrapper span with base lq-track class", () => {
    const { container } = render(<StatusBar />)
    expect(container.querySelector(".lq-track")).toBeInTheDocument()
  })

  it("renders a rail span with base lq-track-rail class", () => {
    const { container } = render(<StatusBar />)
    expect(container.querySelector(".lq-track-rail")).toBeInTheDocument()
  })

  it("renders a fill span with base lq-track-fill class", () => {
    const { container } = render(<StatusBar />)
    expect(container.querySelector(".lq-track-fill")).toBeInTheDocument()
  })

  it("entire subtree is aria-hidden", () => {
    const { container } = render(<StatusBar />)
    const wrapper = container.querySelector(".lq-track")
    expect(wrapper).toHaveAttribute("aria-hidden", "true")
    expect(container.querySelector(".lq-track-rail")).toHaveAttribute("aria-hidden", "true")
    expect(container.querySelector(".lq-track-fill")).toHaveAttribute("aria-hidden", "true")
  })

  it("renders children after the fill (Thumb slot)", () => {
    const { container } = render(
      <StatusBar>
        <span data-testid="thumb" />
      </StatusBar>,
    )
    const thumb = container.querySelector("[data-testid='thumb']")
    expect(thumb).toBeInTheDocument()
    const wrapper = container.querySelector(".lq-track") as HTMLElement
    expect(wrapper.lastElementChild).toBe(thumb)
  })
})

// ---------------------------------------------------------------------------
// 2. CSS class composition
// ---------------------------------------------------------------------------
describe("StatusBar — className composition", () => {
  it("appends host className to wrapper, no literal 'undefined'", () => {
    const { container } = render(<StatusBar className="lq-slider-track" />)
    const classes = container.querySelector(".lq-track")?.className.split(/\s+/)
    expect(classes).toContain("lq-track")
    expect(classes).toContain("lq-slider-track")
    expect(classes).not.toContain("undefined")
  })

  it("appends host railClassName, no literal 'undefined'", () => {
    const { container } = render(<StatusBar railClassName="lq-slider-rail" />)
    const classes = container.querySelector(".lq-track-rail")?.className.split(/\s+/)
    expect(classes).toContain("lq-track-rail")
    expect(classes).toContain("lq-slider-rail")
    expect(classes).not.toContain("undefined")
  })

  it("appends host fillClassName, no literal 'undefined'", () => {
    const { container } = render(<StatusBar fillClassName="lq-slider-fill" />)
    const classes = container.querySelector(".lq-track-fill")?.className.split(/\s+/)
    expect(classes).toContain("lq-track-fill")
    expect(classes).toContain("lq-slider-fill")
    expect(classes).not.toContain("undefined")
  })
})

// ---------------------------------------------------------------------------
// 3. Fill width CSS custom property (migrated from ProgressIndicator tests)
// ---------------------------------------------------------------------------
describe("StatusBar — fill width custom property", () => {
  it("sets --lq-sb-fill-w on the fill span when value is provided", () => {
    const { container } = render(<StatusBar value={0.75} />)
    const el = container.querySelector(".lq-track-fill") as HTMLElement
    expect(el.style.getPropertyValue("--lq-sb-fill-w")).toBe("75%")
  })

  it("value=0 → --lq-sb-fill-w='0%'", () => {
    const { container } = render(<StatusBar value={0} />)
    const el = container.querySelector(".lq-track-fill") as HTMLElement
    expect(el.style.getPropertyValue("--lq-sb-fill-w")).toBe("0%")
  })

  it("value=1 → --lq-sb-fill-w='100%'", () => {
    const { container } = render(<StatusBar value={1} />)
    const el = container.querySelector(".lq-track-fill") as HTMLElement
    expect(el.style.getPropertyValue("--lq-sb-fill-w")).toBe("100%")
  })

  it("value < 0 is clamped to 0% (mutation probe target)", () => {
    const { container } = render(<StatusBar value={-0.5} />)
    const el = container.querySelector(".lq-track-fill") as HTMLElement
    expect(el.style.getPropertyValue("--lq-sb-fill-w")).toBe("0%")
  })

  it("does not write --lq-sb-fill-w when value is NaN (A9)", () => {
    const { container } = render(<StatusBar value={Number.NaN} />)
    const el = container.querySelector(".lq-track-fill") as HTMLElement
    expect(el.style.getPropertyValue("--lq-sb-fill-w")).toBe("")
  })

  it("does not write --lq-sb-fill-w for Infinity (A9)", () => {
    const { container } = render(<StatusBar value={Number.POSITIVE_INFINITY} />)
    const el = container.querySelector(".lq-track-fill") as HTMLElement
    expect(el.style.getPropertyValue("--lq-sb-fill-w")).toBe("")
  })

  it("value > 1 is clamped to 100%", () => {
    const { container } = render(<StatusBar value={1.5} />)
    const el = container.querySelector(".lq-track-fill") as HTMLElement
    expect(el.style.getPropertyValue("--lq-sb-fill-w")).toBe("100%")
  })

  it("--lq-sb-fill-w is absent when value is omitted", () => {
    const { container } = render(<StatusBar />)
    const el = container.querySelector(".lq-track-fill") as HTMLElement
    expect(el.style.getPropertyValue("--lq-sb-fill-w")).toBe("")
  })

  it("removes --lq-sb-fill-w when value transitions from number to undefined", () => {
    const { container, rerender } = render(<StatusBar value={0.5} />)
    const el = container.querySelector(".lq-track-fill") as HTMLElement
    expect(el.style.getPropertyValue("--lq-sb-fill-w")).toBe("50%")
    rerender(<StatusBar />)
    expect(el.style.getPropertyValue("--lq-sb-fill-w")).toBe("")
  })
})

// ---------------------------------------------------------------------------
// 4. Ref forwarding
// ---------------------------------------------------------------------------
describe("StatusBar — ref forwarding", () => {
  it("forwards a ref to the wrapper span", () => {
    const ref = createRef<HTMLSpanElement>()
    const { container } = render(<StatusBar ref={ref} />)
    expect(ref.current).not.toBeNull()
    expect(ref.current).toBe(container.querySelector(".lq-track"))
  })

  it("supports a callback ref", () => {
    let node: HTMLSpanElement | null = null
    render(
      <StatusBar
        ref={(n) => {
          node = n
        }}
      />,
    )
    expect(node).not.toBeNull()
    expect(node).toHaveClass("lq-track")
  })
})
