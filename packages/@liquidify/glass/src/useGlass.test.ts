import { renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { detectCapabilities, useGlass } from "./useGlass"

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe("useGlass", () => {
  it("returns the standard tier and surface props by default", () => {
    const { result } = renderHook(() => useGlass())
    expect(result.current.tier).toBe("standard")
    expect(result.current.props).toEqual({ className: "lq-glass", "data-tier": "standard" })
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
})
