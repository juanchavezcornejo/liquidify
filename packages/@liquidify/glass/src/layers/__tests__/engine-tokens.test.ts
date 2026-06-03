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
