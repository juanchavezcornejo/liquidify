import { describe, expect, it } from "vitest"
import { collapseRect, morphPath, nearestRect } from "./morph-geometry"

const a = { x: 0, y: 0, width: 44, height: 44 }
describe("morph geometry", () => {
  it("collapses to the center and selects the nearest peer", () => {
    expect(collapseRect(a)).toEqual({ x: 22, y: 22, width: 0, height: 0 })
    expect(nearestRect(a, [])).toBe(a)
    expect(nearestRect(a, [{ ...a, x: 100 }, a])).toBe(a)
  })
  it("connects nearby horizontal and vertical shapes, but not distant shapes", () => {
    expect(morphPath([a, { ...a, x: 52 }], 16).match(/Z/g)).toHaveLength(3)
    expect(morphPath([a, { ...a, y: 52 }], 16).match(/Z/g)).toHaveLength(3)
    expect(morphPath([a, { ...a, x: 80 }], 16).match(/Z/g)).toHaveLength(2)
    expect(morphPath([a, { ...a, x: 52 }], 0).match(/Z/g)).toHaveLength(2)
  })
  it("keeps the neck continuous as horizontal and vertical surfaces cross contact", () => {
    for (const axis of ["x", "y"] as const) {
      for (const gap of [-10, -0.001, 0, 0.001, 10]) {
        const path = morphPath([a, { ...a, [axis]: 44 + gap }], 16)
        expect(path.match(/Z/g)).toHaveLength(3)
        expect(path).not.toMatch(/NaN|Infinity/)
      }
    }
  })
  it.each(["x", "y"] as const)("keeps the curves ordered until separation along %s", (axis) => {
    const cross = axis === "x" ? 1 : 0
    const winding = axis === "x" ? 1 : -1
    for (const gap of [0, 8, 12, 14, 15, 15.999]) {
      const path = morphPath([a, { ...a, [axis]: 44 + gap }], 16)
      const neck = path.split("Z")[2] ?? ""
      const coords = neck.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi) ?? []
      // The two cubics run in opposite directions. Ordered control points
      // keep their entire curves from crossing and forming a detached loop.
      expect(coords).toHaveLength(16)
      for (let i = 0; i < 4; i++) {
        const thickness = winding * (Number(coords[2 * (7 - i) + cross]) - Number(coords[2 * i + cross]))
        expect(thickness, `gap ${gap}, point ${i}`).toBeGreaterThanOrEqual(0)
      }
    }
    expect(morphPath([a, { ...a, [axis]: 60 }], 16).match(/Z/g)).toHaveLength(2)
  })
  it("omits empty geometry, contained bridges and diagonal bridges", () => {
    expect(morphPath([collapseRect(a)], 16)).toBe("")
    expect(morphPath([a, { ...a }], 16).match(/Z/g)).toHaveLength(2)
    expect(morphPath([a, { ...a, x: 52, y: 30 }], 16).match(/Z/g)).toHaveLength(2)
    expect(morphPath([{ ...a, radius: 8 }], 16)).toContain("a8,8")
  })
})
