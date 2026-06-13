import { describe, expect, it } from "vitest"
import { type GovernorSignals, MAX_LIVE_SURFACES, RENDER_LADDER, resolveRenderMode } from "./perf-governor"

/**
 * LQ-528 · P2 perf exit gate (§24.8/§24.15). "Janks at 50 instances = demo,
 * not library." The deterministic, merge-blocking half of the gate: at the
 * 50-surface danger line the auto-governor must freeze animation so a page of
 * glass cannot melt down. (The raw per-frame Playwright trace — 2 ms budget,
 * volatile backdrop, mid-GPU — is the manual/CI perf-run layer; this invariant
 * is what blocks a merge.)
 */
const NONE: GovernorSignals = {
  reducedMotion: false,
  reducedTransparency: false,
  saveData: false,
  deviceMemory: 8,
  liveSurfaceCount: 1,
}

const SURFACE_DANGER_LINE = 50

describe("perf budget — 50-surface exit gate (LQ-528)", () => {
  it("freezes animation once the live-surface budget is exceeded (50 holds)", () => {
    const mode = resolveRenderMode("high", { ...NONE, liveSurfaceCount: SURFACE_DANGER_LINE })
    expect(mode).not.toBe("animated")
  })

  it("keeps the animated-surface budget below the 50-surface danger line", () => {
    expect(MAX_LIVE_SURFACES).toBeLessThan(SURFACE_DANGER_LINE)
  })

  it("a static or low Backdrop never animates regardless of surface count (budgeting)", () => {
    expect(resolveRenderMode("static", { ...NONE, liveSurfaceCount: SURFACE_DANGER_LINE })).toBe("static")
    expect(resolveRenderMode("low", { ...NONE, liveSurfaceCount: SURFACE_DANGER_LINE })).toBe("static")
  })

  it("only ever downgrades toward solid (never upgrades past the request)", () => {
    const mode = resolveRenderMode("high", { ...NONE, liveSurfaceCount: SURFACE_DANGER_LINE })
    expect(RENDER_LADDER.indexOf(mode)).toBeGreaterThanOrEqual(RENDER_LADDER.indexOf("static"))
  })
})
