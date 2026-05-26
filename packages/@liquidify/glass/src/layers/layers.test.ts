import { describe, expect, it } from "vitest"
import { glassLayers, l1Refraction, l2Blur, l3Specular, l4Cinematic } from "./index"

describe("glass layer modules", () => {
  it("assigns each module its L1–L4 level and tier", () => {
    expect(l1Refraction.level).toBe(1)
    expect(l2Blur.level).toBe(2)
    expect(l3Specular.level).toBe(3)
    expect(l4Cinematic.level).toBe(4)

    expect(l1Refraction.tier).toBe("standard")
    expect(l2Blur.tier).toBe("standard")
    expect(l3Specular.tier).toBe("standard")
    expect(l4Cinematic.tier).toBe("cinematic")
  })

  it("marks L1–L3 SSR-safe and L4 deferred", () => {
    expect(l1Refraction.ssrSafe).toBe(true)
    expect(l2Blur.ssrSafe).toBe(true)
    expect(l3Specular.ssrSafe).toBe(true)
    expect(l4Cinematic.ssrSafe).toBe(false)
  })

  it("orders the barrel tuple L1→L4", () => {
    expect(glassLayers.map((layer) => layer.level)).toEqual([1, 2, 3, 4])
  })

  it("builds the L3 specular surface from radius and shadow tokens", () => {
    const style = l3Specular.build()
    expect(style.borderRadius).toMatch(/^var\(--lq-radius-/)
    expect(style.boxShadow).toContain("var(--lq-shadow-")
  })

  it("never emits a raw color/shadow/radius value (ADR-0003)", () => {
    for (const layer of glassLayers) {
      const serialized = JSON.stringify(layer.build())
      expect(serialized).not.toMatch(/\d+px/)
      expect(serialized).not.toMatch(/#[0-9a-fA-F]{3,8}/)
    }
  })
})
