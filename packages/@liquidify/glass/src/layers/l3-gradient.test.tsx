import { describe, expect, it } from "vitest"
import { l3Gradient } from "./l3-gradient"

describe("L3 gradient layer", () => {
  it("is the SSR-safe standard-tier level-3 layer", () => {
    expect(l3Gradient.level).toBe(3)
    expect(l3Gradient.tier).toBe("standard")
    expect(l3Gradient.ssrSafe).toBe(true)
  })

  it("composites tint, specular, and rim from color/shadow tokens", () => {
    const v = l3Gradient.vars()
    expect(v["--lq-glass-tint"]).toBe("light-dark(var(--lq-color-glass-tint-light), var(--lq-color-glass-tint-dark))")
    expect(v["--lq-glass-specular"]).toMatch(/^var\(--lq-shadow-/)
    expect(v["--lq-glass-rim"]).toMatch(/^var\(--lq-shadow-/)
  })

  it("grounds the pane with an outer elevation drop shadow (dim 7)", () => {
    const v = l3Gradient.vars()
    expect(v["--lq-glass-elevation"]).toMatch(/^var\(--lq-shadow-/)
  })

  it("no longer emits the moving-sheen light-position seams (removed with the top sheen)", () => {
    const v = l3Gradient.vars()
    expect(v["--lq-glass-light-x"]).toBeUndefined()
    expect(v["--lq-glass-light-y"]).toBeUndefined()
    expect(v["--lq-glass-specular-intensity"]).toBeUndefined()
  })

  it("resolves the tint through light-dark so dark mode is engine-owned (LQ review #3)", () => {
    const tint = l3Gradient.vars()["--lq-glass-tint"] ?? ""
    expect(tint).toContain("--lq-color-glass-tint-light")
    expect(tint).toContain("--lq-color-glass-tint-dark")
    expect(tint.startsWith("light-dark(")).toBe(true)
  })

  it("emits no raw px/em/pt or literal color (ADR-0003)", () => {
    const serialized = JSON.stringify(l3Gradient.vars())
    expect(serialized).not.toMatch(/\d+(?:\.\d+)?(?:px|em|pt|rem)\b/)
    expect(serialized).not.toMatch(/#[0-9a-fA-F]{3,8}|rgba?\(|hsla?\(|oklch\(/)
  })
})
