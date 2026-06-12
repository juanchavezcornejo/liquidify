import { describe, expect, it } from "vitest"
import { classifyShape } from "./classify"
import { GLASS_SHAPES, squirclePathD } from "./index"
import { shapeEdgeMaskUri, shapeLensMapUri } from "./lens-map"
import { circleSdf, pillSdf, roundedRectSdf, squircleSdf } from "./sdf"

/**
 * Shape system (§24.9, LQ-513). The SDF describes the shape analytically; the
 * generators emit SVG data-URIs (CPU, never a GPU shader — D2) whose warp band
 * hugs the actual shape rim; the classifier maps a measured corner radius to
 * the preset whose lens map matches.
 */
describe("SDF primitives", () => {
  it("circle: negative inside, ~zero at rim, positive outside", () => {
    expect(circleSdf([0.5, 0.5], 0.5)).toBeLessThan(0)
    expect(Math.abs(circleSdf([1, 0.5], 0.5))).toBeLessThan(1e-9)
    expect(circleSdf([1.2, 0.5], 0.5)).toBeGreaterThan(0)
  })

  it("rounded rect: flat edge and corner arc both sit at distance zero", () => {
    // Unit square, corner radius 0.2: edge midpoint and the 45° corner point.
    const r = 0.2
    expect(Math.abs(roundedRectSdf([0.5, 0], [0.5, 0.5], r))).toBeLessThan(1e-9)
    const d = r * (1 - Math.SQRT1_2)
    expect(Math.abs(roundedRectSdf([d, d], [0.5, 0.5], r))).toBeLessThan(1e-9)
    expect(roundedRectSdf([0.5, 0.5], [0.5, 0.5], r)).toBeLessThan(0)
    expect(roundedRectSdf([0, 0], [0.5, 0.5], r)).toBeGreaterThan(0)
  })

  it("pill is a rounded rect with the radius pinned to the half-height", () => {
    // 2:1 stadium filling the unit square's middle band: cap apex at x = 0.
    expect(Math.abs(pillSdf([0, 0.5], [0.5, 0.25]))).toBeLessThan(1e-9)
    expect(pillSdf([0.5, 0.5], [0.5, 0.25])).toBeLessThan(0)
  })

  it("squircle keeps more corner area than a heavily-rounded rect", () => {
    // Superellipse n=4 rim crosses the 45° diagonal at ≈0.0795 from the
    // corner; an r=0.4 circle-arc corner has already cut to ≈0.117. A point
    // between the two is inside the squircle (<0) but outside the rect (>0).
    const p: [number, number] = [0.09, 0.09]
    expect(squircleSdf(p, [0.5, 0.5])).toBeLessThan(0)
    expect(roundedRectSdf(p, [0.5, 0.5], 0.4)).toBeGreaterThan(0)
  })
})

describe("squirclePathD", () => {
  it("emits a closed path in the unit square for clipPathUnits=objectBoundingBox", () => {
    const d = squirclePathD()
    expect(d.startsWith("M")).toBe(true)
    expect(d.endsWith("Z")).toBe(true)
    // Every coordinate stays inside [0, 1].
    const nums = d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? []
    expect(nums.length).toBeGreaterThan(16)
    for (const n of nums) {
      expect(n).toBeGreaterThanOrEqual(0)
      expect(n).toBeLessThanOrEqual(1)
    }
  })
})

describe("shape lens map / edge mask generators", () => {
  it("emits utf8 SVG data-URIs", () => {
    for (const shape of GLASS_SHAPES) {
      expect(shapeLensMapUri(shape, 0.7)).toMatch(/^data:image\/svg\+xml;utf8,/)
      expect(shapeEdgeMaskUri(shape)).toMatch(/^data:image\/svg\+xml;utf8,/)
    }
  })

  it("the lens map rests on the zero-displacement olive field", () => {
    // olive = mid R + mid G (zero displacement). The ramps are
    // confined to the shape ring; everywhere else must read as zero.
    const svg = decodeURIComponent(shapeLensMapUri("pill", 0.7))
    expect(svg).toContain("olive")
    expect(svg).toContain("mix-blend-mode:screen")
  })

  it("the warp band follows the shape rim (rx differs per shape)", () => {
    const pill = decodeURIComponent(shapeLensMapUri("pill", 0.7))
    const rect = decodeURIComponent(shapeLensMapUri("rect", 0.7))
    expect(pill).not.toBe(rect)
    // Pill/circle ring is the fully-rounded rect in unit space.
    expect(pill).toContain("rx='0.5'")
  })

  it("uses colour keywords only — no raw colour literal (ADR-0003)", () => {
    for (const shape of GLASS_SHAPES) {
      const svg = decodeURIComponent(shapeLensMapUri(shape, 0.7))
      expect(svg).not.toMatch(/#[0-9a-fA-F]{3,8}|rgba?\(|hsla?\(|oklch\(/)
    }
  })

  it("the edge mask carries an alpha falloff for feComposite in", () => {
    const svg = decodeURIComponent(shapeEdgeMaskUri("circle"))
    expect(svg).toContain("feGaussianBlur")
    expect(svg).toContain("stroke")
  })
})

describe("classifyShape — the measured-radius wiring (§24.9)", () => {
  it("a fully-rounded square is a circle", () => {
    expect(classifyShape(44, 44, 22)).toBe("circle")
  })

  it("a fully-rounded oblong is a pill (the Switch/Slider thumb case)", () => {
    expect(classifyShape(51, 31, 15.5)).toBe("pill")
  })

  it("a modest radius stays a rect", () => {
    expect(classifyShape(390, 84, 20)).toBe("rect")
  })

  it("degenerate boxes classify as rect rather than divide by zero", () => {
    expect(classifyShape(0, 0, 10)).toBe("rect")
  })
})
