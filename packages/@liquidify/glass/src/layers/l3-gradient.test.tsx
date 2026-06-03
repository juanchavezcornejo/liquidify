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

  it("exposes light-position + specular-intensity seams for WS-E/WS-F (LQ-502)", () => {
    const v = l3Gradient.vars()
    // These are the custom properties pointer/tilt motion writes to at runtime.
    // At rest they resolve to the per-platform engine token, falling back to a
    // centred light (0,0) and a mid specular intensity (0.6) for SSR/no-platform.
    expect(v["--lq-glass-light-x"]).toBe("var(--lq-glass-engine-light-x, 0)")
    expect(v["--lq-glass-light-y"]).toBe("var(--lq-glass-engine-light-y, 0)")
    expect(v["--lq-glass-specular-intensity"]).toBe("var(--lq-glass-engine-specular-intensity, 0.6)")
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
