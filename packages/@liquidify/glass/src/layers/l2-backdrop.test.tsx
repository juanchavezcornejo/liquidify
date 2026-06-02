import { describe, expect, it } from "vitest"
import { l2Backdrop } from "./l2-backdrop"

describe("L2 backdrop layer", () => {
  it("is the SSR-safe standard-tier level-2 layer", () => {
    expect(l2Backdrop.level).toBe(2)
    expect(l2Backdrop.tier).toBe("standard")
    expect(l2Backdrop.ssrSafe).toBe(true)
  })

  it("sources blur from --lq-glass-material-blur token var", () => {
    const v = l2Backdrop.vars()
    expect(v["--lq-glass-blur"]).toBe("var(--lq-glass-material-blur)")
    expect(v["--lq-glass-saturate"]).toBe("1.8")
  })

  it("emits no raw px/em/pt or literal color (ADR-0003)", () => {
    const serialized = JSON.stringify(l2Backdrop.vars())
    expect(serialized).not.toMatch(/\d+(?:\.\d+)?(?:px|em|pt|rem)\b/)
    expect(serialized).not.toMatch(/#[0-9a-fA-F]{3,8}|rgba?\(|hsla?\(|oklch\(/)
  })
})
