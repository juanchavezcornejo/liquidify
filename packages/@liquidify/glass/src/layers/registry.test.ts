import { describe, expect, it } from "vitest"
import { glassLayers } from "./index"

describe("glass layer registry", () => {
  it("orders the standard-tier tuple L1→L3", () => {
    // The cinematic L4 refraction renders through the L4Canvas WebGL component,
    // not as a vars-emitting layer, so it is not in this tuple.
    expect(glassLayers.map((layer) => layer.level)).toEqual([1, 2, 3])
  })

  it("marks every standard-tier layer SSR-safe", () => {
    expect(glassLayers.map((layer) => layer.ssrSafe)).toEqual([true, true, true])
  })

  it("never emits a raw px/em/pt or literal color from any layer (ADR-0003)", () => {
    for (const layer of glassLayers) {
      const serialized = JSON.stringify(layer.vars())
      expect(serialized).not.toMatch(/\d+(?:\.\d+)?(?:px|em|pt|rem)\b/)
      expect(serialized).not.toMatch(/#[0-9a-fA-F]{3,8}|rgba?\(|hsla?\(|oklch\(/)
    }
  })
})
