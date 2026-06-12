import { renderHook } from "@testing-library/react"
import { type CSSProperties, createElement, type ReactNode } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { GlassRoot } from "./GlassRoot"
import { useGlass } from "./useGlass"

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe("useGlass", () => {
  it("returns the surface props by default", () => {
    const { result } = renderHook(() => useGlass())
    expect(result.current.props.className).toBe("lq-glass")
  })

  it("composes the layer vars into the surface style (ADR-0004)", () => {
    const { result } = renderHook(() => useGlass())
    // L2/L3 custom properties flow from the builders, not a hand-copied list.
    expect(result.current.props.style).toMatchObject({
      "--lq-glass-blur": "var(--lq-glass-material-blur)",
      // saturate is engine-token-driven (LQ-502); the literal 1.1 survives only
      // as the SSR fallback inside the var() (LQ-513 dropped it from 1.8 — the
      // real material is near-neutral).
      "--lq-glass-saturate": "var(--lq-glass-engine-saturate, 1.1)",
      "--lq-glass-tint": "light-dark(var(--lq-color-glass-tint-light), var(--lq-color-glass-tint-dark))",
    })
  })

  it("omits L1's url() filter from the inline style (stays a glass.css concern)", () => {
    const { result } = renderHook(() => useGlass())
    expect(JSON.stringify(result.current.props.style)).not.toContain("url(")
  })

  it("merges a consumer style after the composed layer vars", () => {
    const { result } = renderHook(() => useGlass({ style: { "--lq-glass-saturate": "1", margin: 0 } as CSSProperties }))
    expect(result.current.props.style).toMatchObject({
      "--lq-glass-saturate": "1",
      "--lq-glass-tint": "light-dark(var(--lq-color-glass-tint-light), var(--lq-color-glass-tint-dark))",
      margin: 0,
    })
  })

  it("merges a consumer className after the base class", () => {
    const { result } = renderHook(() => useGlass({ className: "card" }))
    expect(result.current.props.className).toBe("lq-glass card")
  })

  it("never allocates a canvas — the engine is CSS/SVG only (ADR-0011)", () => {
    const spy = vi.spyOn(document, "createElement")
    renderHook(() => useGlass())
    expect(spy).not.toHaveBeenCalledWith("canvas")
  })
})

describe("useGlass surface contract (ADR-0007)", () => {
  it("stamps data-glass-material defaulting to regular", () => {
    const { result } = renderHook(() => useGlass())
    expect(result.current.props["data-glass-material"]).toBe("regular")
  })

  it("stamps data-glass-perf defaulting to low", () => {
    const { result } = renderHook(() => useGlass())
    expect(result.current.props["data-glass-perf"]).toBe("low")
  })

  it("honours an explicit material and perf", () => {
    const { result } = renderHook(() => useGlass({ material: "clear", perf: "high" }))
    expect(result.current.props["data-glass-material"]).toBe("clear")
    expect(result.current.props["data-glass-perf"]).toBe("high")
  })

  // Perf is the one surface attribute with a subtree default: a `GlassRoot`
  // publishes a perf budget (ADR-0006 / LQ-425) that every surface beneath it
  // inherits. The override chain is `prop > context > "low"` — and it must be
  // identical for a direct `useGlass` consumer (e.g. Button) and for
  // `GlassPrimitive`, otherwise the two stamp different perf for the same tree
  // (the dim-6 split this contract exists to close).
  it("defaults data-glass-perf to the GlassRoot subtree budget", () => {
    const wrapper = ({ children }: { children: ReactNode }) => createElement(GlassRoot, { perf: "high" }, children)
    const { result } = renderHook(() => useGlass(), { wrapper })
    expect(result.current.props["data-glass-perf"]).toBe("high")
  })

  it("lets an explicit perf override the GlassRoot budget", () => {
    const wrapper = ({ children }: { children: ReactNode }) => createElement(GlassRoot, { perf: "high" }, children)
    const { result } = renderHook(() => useGlass({ perf: "low" }), { wrapper })
    expect(result.current.props["data-glass-perf"]).toBe("low")
  })

  it("never calls console.warn (banned in shipped source)", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    renderHook(() => useGlass())
    expect(warn).not.toHaveBeenCalled()
  })
})
