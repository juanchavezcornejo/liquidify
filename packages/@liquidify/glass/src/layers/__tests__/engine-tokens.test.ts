import { describe, expect, it } from "vitest"
import { IOS_ENGINE_TOKENS } from "../generated/engine-tokens.generated"

/**
 * WS-B fidelity contract (LQ-502 · ADR-0014). The single iOS engine token row
 * carries `saturate` so L2 saturation is token-driven, not hard-coded. v1 ships
 * one platform (iOS), so the cross-platform ordering this once asserted is moot
 * — the checks are now iOS sanity ranges.
 */
describe("LQ-502 · engine tokens carry the saturate fidelity key", () => {
  it("exposes a numeric saturate", () => {
    expect(typeof IOS_ENGINE_TOKENS.saturate).toBe("number")
  })

  it("iOS saturates above neutral (most-vivid Liquid Glass per HIG)", () => {
    expect(IOS_ENGINE_TOKENS.saturate).toBeGreaterThan(1)
  })
})

describe("engine tokens carry no GPU-pass keys (ADR-0009)", () => {
  it("drops the shader-only chromatic + fresnel keys with the L4 pass", () => {
    const keys = Object.keys(IOS_ENGINE_TOKENS)
    expect(keys).not.toContain("chromaticOffset")
    expect(keys).not.toContain("fresnelPower")
  })
})
