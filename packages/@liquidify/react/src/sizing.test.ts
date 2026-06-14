/**
 * Unit suite for the canonical {@link SIZE_SCALE} vocabulary.
 *
 * `SIZE_SCALE` is the only runtime export of `sizing.ts` (the `Size` type is a
 * compile-time projection asserted by the `component_sizes` checker, ADR-0018).
 * These tests lock the scale's membership and ordering so the size axis stays
 * stable across components and the const stays covered (ADR-0002 line floor).
 */
import { describe, expect, it } from "vitest"
import { SIZE_SCALE, type Size } from "./sizing"

describe("SIZE_SCALE", () => {
  it("is ordered small → large", () => {
    expect([...SIZE_SCALE]).toEqual(["mini", "small", "regular", "large", "xlarge"])
  })

  it("centres on `regular` as the default size", () => {
    expect(SIZE_SCALE).toContain("regular")
  })

  it("has no duplicate sizes", () => {
    expect(new Set(SIZE_SCALE).size).toBe(SIZE_SCALE.length)
  })

  it("types each member as a Size", () => {
    // Compile-time + runtime: every entry round-trips through the union type.
    for (const size of SIZE_SCALE) {
      const s: Size = size
      expect(typeof s).toBe("string")
    }
  })
})
