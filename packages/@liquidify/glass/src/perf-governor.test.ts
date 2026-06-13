import { afterEach, describe, expect, it, vi } from "vitest"
import { type GovernorSignals, RENDER_LADDER, resolveRenderMode } from "./perf-governor"

/**
 * Perf governor (§24.8, ADR-0014). Glass is obligatory, so the cost
 * mitigations are mandatory: a pure function maps the declared backdrop
 * volatility plus the environment signals to an effective render mode,
 * stepping down the ladder animated → static → frosted → solid under each
 * §24.8 trigger. Pure and deterministic — no DOM, so it is unit-testable and
 * SSR-safe.
 */
const NONE: GovernorSignals = {
  reducedMotion: false,
  reducedTransparency: false,
  saveData: false,
  deviceMemory: 8,
  liveSurfaceCount: 1,
}

afterEach(() => vi.restoreAllMocks())

describe("RENDER_LADDER", () => {
  it("is the downgrade order animated → static → frosted → solid", () => {
    expect(RENDER_LADDER).toEqual(["animated", "static", "frosted", "solid"])
  })
})

describe("resolveRenderMode (§24.8)", () => {
  it("keeps a high backdrop animated when nothing is constrained", () => {
    expect(resolveRenderMode("high", NONE)).toBe("animated")
  })

  it("a static backdrop never animates even when unconstrained", () => {
    expect(resolveRenderMode("static", NONE)).toBe("static")
  })

  it("reduced-motion freezes animation to static", () => {
    expect(resolveRenderMode("high", { ...NONE, reducedMotion: true })).toBe("static")
  })

  it("save-data steps a high backdrop down off the animation loop", () => {
    const mode = resolveRenderMode("high", { ...NONE, saveData: true })
    expect(mode).not.toBe("animated")
  })

  it("low device memory downgrades at least to frosted", () => {
    const mode = resolveRenderMode("high", { ...NONE, deviceMemory: 0.5 })
    expect(RENDER_LADDER.indexOf(mode)).toBeGreaterThanOrEqual(RENDER_LADDER.indexOf("frosted"))
  })

  it("reduced-transparency forces the frosted floor", () => {
    expect(resolveRenderMode("high", { ...NONE, reducedTransparency: true })).toBe("frosted")
  })

  it("too many live surfaces in view steps down off animation", () => {
    const mode = resolveRenderMode("high", { ...NONE, liveSurfaceCount: 200 })
    expect(mode).not.toBe("animated")
  })

  it("stacked signals take the strongest (lowest) downgrade", () => {
    // reduced-transparency → frosted; that is stronger than save-data → static.
    const mode = resolveRenderMode("high", { ...NONE, saveData: true, reducedTransparency: true })
    expect(mode).toBe("frosted")
  })

  it("never downgrades below the floor it is asked for (monotonic)", () => {
    // A static request under reduced-transparency still ends at frosted, not
    // animated — downgrades only ever move toward solid.
    const mode = resolveRenderMode("static", { ...NONE, reducedTransparency: true })
    expect(RENDER_LADDER.indexOf(mode)).toBeGreaterThanOrEqual(RENDER_LADDER.indexOf("static"))
  })
})

describe("readGovernorSignals", () => {
  it("reads the live media queries / navigator hints", async () => {
    const { readGovernorSignals } = await import("./perf-governor")
    vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduced-motion") }))
    vi.stubGlobal("navigator", { connection: { saveData: true }, deviceMemory: 2 })
    const s = readGovernorSignals()
    expect(s.reducedMotion).toBe(true)
    expect(s.reducedTransparency).toBe(false)
    expect(s.saveData).toBe(true)
    expect(s.deviceMemory).toBe(2)
    vi.unstubAllGlobals()
  })

  it("is SSR-safe — assumes an unconstrained environment with no window", async () => {
    const { readGovernorSignals } = await import("./perf-governor")
    vi.stubGlobal("window", undefined)
    const s = readGovernorSignals()
    expect(s.reducedMotion).toBe(false)
    vi.unstubAllGlobals()
  })
})
