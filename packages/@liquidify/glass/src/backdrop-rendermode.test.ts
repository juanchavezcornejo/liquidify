import { describe, expect, it } from "vitest"
import type { GovernorSignals } from "./perf-governor"
import { deriveRenderMode } from "./render-mode"

/**
 * Render modes (§24.6). The `<Backdrop type>` declaration plus the governor
 * signals derive how much per-frame work a surface may do:
 *
 * - `idle`        — render once, then stop (no rAF).
 * - `interaction` — loops only for interaction transients, auto-stopping at
 *                   settle (the throttled `low` default).
 * - `live`        — continuous loop permitted (volatile backdrop).
 *
 * The dev declares volatility; the engine never inspects the page (D1).
 */
const NONE: GovernorSignals = {
  reducedMotion: false,
  reducedTransparency: false,
  saveData: false,
  deviceMemory: 8,
  liveSurfaceCount: 1,
}

describe("deriveRenderMode (§24.6)", () => {
  it("static → idle: paint once, no animation loop", () => {
    expect(deriveRenderMode("static", NONE)).toBe("idle")
  })

  it("low → interaction: transients only (the default)", () => {
    expect(deriveRenderMode("low", NONE)).toBe("interaction")
  })

  it("high → live: continuous loop permitted", () => {
    expect(deriveRenderMode("high", NONE)).toBe("live")
  })

  it("reduced-motion forces idle regardless of volatility", () => {
    expect(deriveRenderMode("high", { ...NONE, reducedMotion: true })).toBe("idle")
    expect(deriveRenderMode("low", { ...NONE, reducedMotion: true })).toBe("idle")
  })

  it("save-data forces idle", () => {
    expect(deriveRenderMode("high", { ...NONE, saveData: true })).toBe("idle")
  })

  it("low device memory forces idle", () => {
    expect(deriveRenderMode("high", { ...NONE, deviceMemory: 0.5 })).toBe("idle")
  })

  it("a crowded viewport forces idle", () => {
    expect(deriveRenderMode("high", { ...NONE, liveSurfaceCount: 200 })).toBe("idle")
  })
})
