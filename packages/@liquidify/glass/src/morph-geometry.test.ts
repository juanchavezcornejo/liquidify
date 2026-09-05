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
  it("omits empty geometry, overlapping bridges and diagonal bridges", () => {
    expect(morphPath([collapseRect(a)], 16)).toBe("")
    expect(morphPath([a, { ...a, x: 10 }], 16).match(/Z/g)).toHaveLength(2)
    expect(morphPath([a, { ...a, x: 52, y: 30 }], 16).match(/Z/g)).toHaveLength(2)
    expect(morphPath([{ ...a, radius: 8 }], 16)).toContain("a8,8")
  })
})
