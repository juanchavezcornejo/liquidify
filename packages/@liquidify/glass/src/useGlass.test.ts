import { renderHook } from "@testing-library/react"
import { type CSSProperties, createElement, type ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { GlassRoot } from "./GlassRoot"
import { detectCapabilities, resetCapabilitiesCache, useGlass } from "./useGlass"

// Suppress the missing-platform dev warning in tests that don't assert on it.
// Tests that do assert on the warning remove this attribute in their own beforeEach.
beforeEach(() => {
  document.documentElement.setAttribute("data-platform", "macos")
})

afterEach(() => {
  document.documentElement.removeAttribute("data-platform")
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  // The WebGL probe is cached for the document's lifetime (LQ review #6);
  // clear it so each case probes its own mocked context.
  resetCapabilitiesCache()
})

describe("useGlass", () => {
  it("returns the standard tier and surface props by default", () => {
    const { result } = renderHook(() => useGlass())
    expect(result.current.tier).toBe("standard")
    expect(result.current.props.className).toBe("lq-glass")
    expect(result.current.props["data-tier"]).toBe("standard")
  })

  it("composes the standard layer vars into the surface style (ADR-0004)", () => {
    const { result } = renderHook(() => useGlass())
    // L2/L3 custom properties flow from the builders, not a hand-copied list.
    expect(result.current.props.style).toMatchObject({
      "--lq-glass-blur": "var(--lq-glass-material-blur)",
      // saturate is now per-platform engine-token-driven (LQ-502); the literal
      // 1.1 survives only as the SSR/no-platform fallback inside the var()
      // (LQ-513 dropped it from 1.8 — the real material is near-neutral).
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

  it("upgrades to cinematic when opted in and capabilities report WebGL", () => {
    const { result } = renderHook(() => useGlass({ cinematic: true, capabilities: { webgl: true } }))
    expect(result.current.tier).toBe("cinematic")
    expect(result.current.props["data-tier"]).toBe("cinematic")
  })

  it("stays standard when opted in but WebGL is unavailable", () => {
    const { result } = renderHook(() => useGlass({ cinematic: true, capabilities: { webgl: false } }))
    expect(result.current.tier).toBe("standard")
  })

  it("stays standard when WebGL is present but the consumer did not opt in", () => {
    const { result } = renderHook(() => useGlass({ capabilities: { webgl: true } }))
    expect(result.current.tier).toBe("standard")
  })

  it("merges a consumer className after the base class", () => {
    const { result } = renderHook(() => useGlass({ className: "card" }))
    expect(result.current.props.className).toBe("lq-glass card")
  })

  it("falls back to detection when cinematic is requested without explicit capabilities", () => {
    // jsdom exposes no GL context, so detection resolves to standard.
    const { result } = renderHook(() => useGlass({ cinematic: true }))
    expect(result.current.tier).toBe("standard")
  })

  it("never probes WebGL on the standard path", () => {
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
})

describe("detectCapabilities", () => {
  it("reports no WebGL under jsdom (no GL context)", () => {
    expect(detectCapabilities()).toEqual({ webgl: false })
  })

  it("reports WebGL when a context is obtainable", () => {
    vi.spyOn(document, "createElement").mockReturnValue({
      getContext: () => ({}) as unknown as RenderingContext,
    } as unknown as HTMLCanvasElement)
    expect(detectCapabilities()).toEqual({ webgl: true })
  })

  it("falls back to the webgl context when webgl2 is unavailable", () => {
    vi.spyOn(document, "createElement").mockReturnValue({
      getContext: (id: string) => (id === "webgl2" ? null : ({} as unknown as RenderingContext)),
    } as unknown as HTMLCanvasElement)
    expect(detectCapabilities()).toEqual({ webgl: true })
  })

  it("treats a thrown context lookup as no WebGL", () => {
    vi.spyOn(document, "createElement").mockImplementation(() => {
      throw new Error("no canvas")
    })
    expect(detectCapabilities()).toEqual({ webgl: false })
  })

  it("returns an empty capability set with no document (SSR)", () => {
    vi.stubGlobal("document", undefined)
    try {
      expect(detectCapabilities()).toEqual({})
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it("releases the probe GL context via WEBGL_lose_context (LQ review #6)", () => {
    const loseContext = vi.fn()
    const getContext = vi.fn(() => ({ getExtension: () => ({ loseContext }) }) as unknown as RenderingContext)
    vi.spyOn(document, "createElement").mockReturnValue({ getContext } as unknown as HTMLCanvasElement)
    expect(detectCapabilities()).toEqual({ webgl: true })
    expect(loseContext).toHaveBeenCalledTimes(1)
  })

  it("probes at most once per document — caches the result (LQ review #6)", () => {
    const getContext = vi.fn(() => ({}) as unknown as RenderingContext)
    vi.spyOn(document, "createElement").mockReturnValue({ getContext } as unknown as HTMLCanvasElement)
    detectCapabilities()
    detectCapabilities()
    detectCapabilities()
    // One allocation, not three: a tree of cinematic surfaces shares the probe.
    expect(getContext).toHaveBeenCalledTimes(1)
  })

  it("reprobes when the document identity changes (HMR / multi-window)", () => {
    const originalDocument = document
    const getContextA = vi.fn(() => ({}) as unknown as RenderingContext)
    vi.spyOn(document, "createElement").mockReturnValue({ getContext: getContextA } as unknown as HTMLCanvasElement)
    expect(detectCapabilities()).toEqual({ webgl: true })
    expect(getContextA).toHaveBeenCalledTimes(1)

    // Swap in a fresh document — a new tab/HMR boundary. The cache must not
    // serve the prior document's answer.
    const fakeDoc = {
      createElement: () => ({ getContext: () => null }) as unknown as HTMLCanvasElement,
    } as unknown as Document
    vi.stubGlobal("document", fakeDoc)
    try {
      expect(detectCapabilities()).toEqual({ webgl: false })
    } finally {
      vi.stubGlobal("document", originalDocument)
    }
  })
})

describe("useGlass — missing data-platform (dev)", () => {
  beforeEach(() => {
    document.documentElement.removeAttribute("data-platform")
  })

  // LQ-513: the dev console.warn for a missing data-platform was removed — the
  // repo bans console.* in shipped source (missing-root is surfaced via the
  // inspectable MISSING_ROOT_ATTR marker instead) and the platform fallback is
  // now a benign unified value, not a silent 30px mismatch worth warning about.
  it("never calls console.warn (banned in shipped source)", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    renderHook(() => useGlass())
    expect(warn).not.toHaveBeenCalled()
  })
})
