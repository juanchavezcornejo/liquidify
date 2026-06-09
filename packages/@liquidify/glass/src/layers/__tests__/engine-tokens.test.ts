import { describe, expect, it } from "vitest"
import { IOS_ENGINE_TOKENS, IPADOS_ENGINE_TOKENS, MACOS_ENGINE_TOKENS } from "../generated/engine-tokens.generated"

/**
 * WS-B fidelity contract (LQ-502). The engine token table gains per-platform
 * `saturate`, `specularIntensity`, and a resting light position (`lightX`/
 * `lightY`) so L2 saturation and the L3 specular sheen are token-driven, not
 * hard-coded. iOS is the most-vivid variant (HIG platform variance), so it must
 * out-saturate macOS; the resting light sits centred at the top edge.
 */
describe("LQ-502 · engine tokens carry saturate + specular fidelity keys", () => {
  it("every platform exposes numeric saturate and specularIntensity", () => {
    for (const tokens of [IOS_ENGINE_TOKENS, IPADOS_ENGINE_TOKENS, MACOS_ENGINE_TOKENS]) {
      expect(typeof tokens.saturate).toBe("number")
      expect(typeof tokens.specularIntensity).toBe("number")
    }
  })

  it("iOS saturates more than macOS (most-vivid platform per HIG)", () => {
    expect(IOS_ENGINE_TOKENS.saturate).toBeGreaterThan(MACOS_ENGINE_TOKENS.saturate)
    expect(IPADOS_ENGINE_TOKENS.saturate).toBeGreaterThanOrEqual(MACOS_ENGINE_TOKENS.saturate)
    expect(IPADOS_ENGINE_TOKENS.saturate).toBeLessThanOrEqual(IOS_ENGINE_TOKENS.saturate)
  })

  it("iOS carries a stronger specular highlight than macOS", () => {
    expect(IOS_ENGINE_TOKENS.specularIntensity).toBeGreaterThan(MACOS_ENGINE_TOKENS.specularIntensity)
  })

  it("exposes a resting light position (centred, top edge)", () => {
    for (const tokens of [IOS_ENGINE_TOKENS, IPADOS_ENGINE_TOKENS, MACOS_ENGINE_TOKENS]) {
      expect(typeof tokens.lightX).toBe("number")
      expect(typeof tokens.lightY).toBe("number")
      expect(tokens.lightX).toBeGreaterThanOrEqual(-1)
      expect(tokens.lightX).toBeLessThanOrEqual(1)
      expect(tokens.lightY).toBeGreaterThanOrEqual(-1)
      expect(tokens.lightY).toBeLessThanOrEqual(1)
    }
  })
})

/**
 * L4 WebGL fidelity contract (ADR-0010). The cinematic refraction shader takes
 * two new uniforms sourced from tokens: `chromaticOffset` (sub-pixel RGB split
 * at the refracted rim — dim 8, must stay LOW, a vivid fringe is a failure) and
 * `fresnelPower` (rim specular falloff exponent — dim 11). iOS is the most-vivid
 * variant, so it carries the larger of each; both stay within sane physical
 * bounds so the loop cannot chase a rainbow.
 */
describe("L4 · engine tokens carry chromatic + fresnel shader keys", () => {
  it("every platform exposes numeric chromaticOffset and fresnelPower", () => {
    for (const tokens of [IOS_ENGINE_TOKENS, IPADOS_ENGINE_TOKENS, MACOS_ENGINE_TOKENS]) {
      expect(typeof tokens.chromaticOffset).toBe("number")
      expect(typeof tokens.fresnelPower).toBe("number")
    }
  })

  it("chromatic offset stays sub-pixel low (a vivid fringe is a failure)", () => {
    for (const tokens of [IOS_ENGINE_TOKENS, IPADOS_ENGINE_TOKENS, MACOS_ENGINE_TOKENS]) {
      expect(tokens.chromaticOffset).toBeGreaterThanOrEqual(0)
      expect(tokens.chromaticOffset).toBeLessThanOrEqual(0.05)
    }
    expect(IOS_ENGINE_TOKENS.chromaticOffset).toBeGreaterThanOrEqual(MACOS_ENGINE_TOKENS.chromaticOffset)
  })

  it("fresnel power is a positive falloff exponent, iOS rim tightest", () => {
    for (const tokens of [IOS_ENGINE_TOKENS, IPADOS_ENGINE_TOKENS, MACOS_ENGINE_TOKENS]) {
      expect(tokens.fresnelPower).toBeGreaterThan(0)
    }
    expect(IOS_ENGINE_TOKENS.fresnelPower).toBeGreaterThanOrEqual(MACOS_ENGINE_TOKENS.fresnelPower)
  })
})
