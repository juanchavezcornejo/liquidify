import { cleanup, render } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { L4Canvas } from "./L4Canvas"

/**
 * ADR-0010: the raw GL calls live behind a coverage carve-out; these unit tests
 * exercise the component's testable seams — it returns null when the decision is
 * to fall back, renders a canvas when eligible, and stamps `data-l4-ready` once
 * the GL path paints (proven here with a mock context; the real paint is covered
 * by the panels Playwright e2e in both browsers).
 */
afterEach(cleanup)

/** Minimal stand-in for a WebGL context — every call is a no-op, creators return
 *  truthy handles, constants are arbitrary numbers. The paint code never branches
 *  on these values, so the mock only needs to not throw. */
function mockGLContext(): WebGLRenderingContext {
  const handle = {}
  const fn = () => handle
  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === "canvas") return undefined
        // Upper-case identifiers are GL enum constants; return a number.
        if (typeof prop === "string" && prop === prop.toUpperCase()) return 1
        if (prop === "getAttribLocation") return () => 0
        return fn
      },
    },
  ) as unknown as WebGLRenderingContext
}

describe("L4Canvas", () => {
  it("returns null when the tier is standard (fall back to L1–L3)", () => {
    const { container } = render(<L4Canvas tier="standard" capabilities={{ webgl: true }} />)
    expect(container.querySelector("[data-l4-canvas]")).toBeNull()
  })

  it("returns null when capabilities are omitted (no WebGL assumed)", () => {
    const { container } = render(<L4Canvas tier="cinematic" />)
    expect(container.querySelector("[data-l4-canvas]")).toBeNull()
  })

  it("returns null when WebGL is unavailable", () => {
    const { container } = render(<L4Canvas tier="cinematic" capabilities={{ webgl: false }} />)
    expect(container.querySelector("[data-l4-canvas]")).toBeNull()
  })

  it("renders a canvas but stamps no ready flag when GL acquisition fails", () => {
    const spy = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null)
    const { container } = render(<L4Canvas tier="cinematic" capabilities={{ webgl: true }} />)
    const canvas = container.querySelector("[data-l4-canvas]")
    expect(canvas).not.toBeNull()
    expect(canvas?.getAttribute("data-l4-ready")).toBeNull()
    spy.mockRestore()
  })

  it("stamps data-l4-ready once the GL path paints", () => {
    const gl = mockGLContext()
    const spy = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(gl as never)
    const { container } = render(
      <L4Canvas
        tier="cinematic"
        capabilities={{ webgl: true }}
        light={[0.5, -0.25]}
        source={() => document.createElement("canvas")}
      />,
    )
    const canvas = container.querySelector("[data-l4-canvas]")
    expect(canvas?.getAttribute("data-l4-ready")).toBe("true")
    spy.mockRestore()
  })
})
