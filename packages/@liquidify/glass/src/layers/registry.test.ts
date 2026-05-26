import { describe, expect, it } from "vitest"
import { glassLayers } from "./index"

describe("glass layer registry", () => {
  it("orders the tuple L1→L4", () => {
    expect(glassLayers.map((layer) => layer.level)).toEqual([1, 2, 3, 4])
  })

  it("marks L1–L3 SSR-safe and the cinematic L4 deferred", () => {
    expect(glassLayers.map((layer) => layer.ssrSafe)).toEqual([true, true, true, false])
  })

  it("never emits a raw px/em/pt or literal color from any layer (ADR-0003)", () => {
    for (const layer of glassLayers) {
      const serialized = JSON.stringify(layer.vars())
      expect(serialized).not.toMatch(/\d+(?:\.\d+)?(?:px|em|pt|rem)\b/)
      expect(serialized).not.toMatch(/#[0-9a-fA-F]{3,8}|rgba?\(|hsla?\(|oklch\(/)
    }
  })
})
