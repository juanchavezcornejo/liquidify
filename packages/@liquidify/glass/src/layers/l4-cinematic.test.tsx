import { describe, expect, it } from "vitest"
import { l4Cinematic } from "./l4-cinematic"

describe("L4 cinematic layer", () => {
  it("is the opt-in cinematic-tier level-4 layer and is not SSR-safe", () => {
    expect(l4Cinematic.level).toBe(4)
    expect(l4Cinematic.tier).toBe("cinematic")
    expect(l4Cinematic.ssrSafe).toBe(false)
  })

  it("contributes no custom properties while deferred (ADR-0004)", () => {
    expect(l4Cinematic.vars()).toEqual({})
  })
})
