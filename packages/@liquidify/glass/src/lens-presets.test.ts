import { describe, expect, it } from "vitest"
import { LENS_PRESETS } from "./lens-presets"

describe("LENS_PRESETS", () => {
  it("thumb carries the tuned bloom + glide springs (not the engine 260 default)", () => {
    expect(LENS_PRESETS.thumb.progressParams).toEqual({ stiffness: 500, damping: 30, mass: 1 })
    expect(LENS_PRESETS.thumb.positionParams).toEqual({ stiffness: 420, damping: 26, mass: 1 })
  })

  it("segmented extends the thumb springs with velocity-stretch", () => {
    // Same springs as the thumb — the single source of truth.
    expect(LENS_PRESETS.segmented.progressParams).toEqual(LENS_PRESETS.thumb.progressParams)
    expect(LENS_PRESETS.segmented.positionParams).toEqual(LENS_PRESETS.thumb.positionParams)
    expect(LENS_PRESETS.segmented.stretchMax).toBe(1.8)
    expect(LENS_PRESETS.segmented.stretchRef).toBe(900)
    expect(LENS_PRESETS.segmented.travelBoostRef).toBe(520)
  })
})
