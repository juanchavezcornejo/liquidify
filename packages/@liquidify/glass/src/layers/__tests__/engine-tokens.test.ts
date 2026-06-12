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

/**
 * L4 WebGL fidelity contract (ADR-0010). The cinematic refraction shader takes
 * two uniforms sourced from tokens: `chromaticOffset` (sub-pixel RGB split at
 * the refracted rim — must stay LOW, a vivid fringe is a failure) and
 * `fresnelPower` (rim specular falloff exponent). Both stay within sane physical
 * bounds so the loop cannot chase a rainbow.
 */
describe("L4 · engine tokens carry chromatic + fresnel shader keys", () => {
  it("exposes numeric chromaticOffset and fresnelPower", () => {
    expect(typeof IOS_ENGINE_TOKENS.chromaticOffset).toBe("number")
    expect(typeof IOS_ENGINE_TOKENS.fresnelPower).toBe("number")
  })

  it("chromatic offset stays sub-pixel low (a vivid fringe is a failure)", () => {
    expect(IOS_ENGINE_TOKENS.chromaticOffset).toBeGreaterThanOrEqual(0)
    expect(IOS_ENGINE_TOKENS.chromaticOffset).toBeLessThanOrEqual(0.05)
  })

  it("fresnel power is a positive falloff exponent", () => {
    expect(IOS_ENGINE_TOKENS.fresnelPower).toBeGreaterThan(0)
  })
})
