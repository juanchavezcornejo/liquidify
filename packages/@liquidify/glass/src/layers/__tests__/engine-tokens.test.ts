import { describe, expect, it } from "vitest"
import { IOS_ENGINE_TOKENS } from "../generated/engine-tokens.generated"

/**
 * WS-B fidelity contract (LQ-502 · ADR-0016). The single iOS engine token row
 * carries `saturate`, `specularIntensity`, and a resting light position
 * (`lightX`/`lightY`) so L2 saturation and the L3 specular sheen are
 * token-driven, not hard-coded. v1 ships one platform (iOS), so the
 * cross-platform ordering this once asserted is moot — the checks are now iOS
 * sanity ranges.
 */
describe("LQ-502 · engine tokens carry saturate + specular fidelity keys", () => {
  it("exposes numeric saturate and specularIntensity", () => {
    expect(typeof IOS_ENGINE_TOKENS.saturate).toBe("number")
    expect(typeof IOS_ENGINE_TOKENS.specularIntensity).toBe("number")
  })

  it("iOS saturates above neutral (most-vivid Liquid Glass per HIG)", () => {
    expect(IOS_ENGINE_TOKENS.saturate).toBeGreaterThan(1)
  })

  it("iOS carries a positive specular highlight", () => {
    expect(IOS_ENGINE_TOKENS.specularIntensity).toBeGreaterThan(0)
  })

  it("exposes a resting light position (centred, top edge)", () => {
    expect(typeof IOS_ENGINE_TOKENS.lightX).toBe("number")
    expect(typeof IOS_ENGINE_TOKENS.lightY).toBe("number")
    expect(IOS_ENGINE_TOKENS.lightX).toBeGreaterThanOrEqual(-1)
    expect(IOS_ENGINE_TOKENS.lightX).toBeLessThanOrEqual(1)
    expect(IOS_ENGINE_TOKENS.lightY).toBeGreaterThanOrEqual(-1)
    expect(IOS_ENGINE_TOKENS.lightY).toBeLessThanOrEqual(1)
  })
})

describe("engine tokens carry no GPU-pass keys (ADR-0011)", () => {
  it("drops the shader-only chromatic + fresnel keys with the L4 pass", () => {
    const keys = Object.keys(IOS_ENGINE_TOKENS)
    expect(keys).not.toContain("chromaticOffset")
    expect(keys).not.toContain("fresnelPower")
  })
})
