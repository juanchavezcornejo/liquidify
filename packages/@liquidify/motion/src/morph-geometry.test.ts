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
  it("omits empty geometry, contained bridges and diagonal bridges", () => {
    expect(morphPath([collapseRect(a)], 16)).toBe("")
    expect(morphPath([a, { ...a }], 16).match(/Z/g)).toHaveLength(2)
    expect(morphPath([a, { ...a, x: 52, y: 30 }], 16).match(/Z/g)).toHaveLength(2)
    expect(morphPath([{ ...a, radius: 8 }], 16)).toContain("a8,8")
  })
})
