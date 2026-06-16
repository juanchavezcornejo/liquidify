/**
 * Unit suite for the shared `liquid-component-props` base module (the
 * `LiquidBaseProps` → `ControlProps` / `TintableControlProps` /
 * `SizedControlProps` / `PresentationalProps` hierarchy, ADR-0023).
 *
 * The interfaces themselves are compile-time contracts (asserted by the
 * `shared_props_base` / `component_api` checkers and the `tsc` typecheck); the
 * only runtime export is the `LIQUID_TINTS` system-accent vocabulary, which
 * these tests lock so the `tint` axis stays stable and the const stays covered
 * (ADR-0002 line floor).
 */
import { describe, expect, it } from "vitest"
import { LIQUID_TINTS, type LiquidTint } from "./liquid-component-props"

describe("LIQUID_TINTS", () => {
  it("leads with the system default `accent`", () => {
    expect(LIQUID_TINTS[0]).toBe("accent")
  })

  it("carries the Apple system-colour palette alongside the default", () => {
    expect([...LIQUID_TINTS]).toEqual([
      "accent",
      "blue",
      "brown",
      "gray",
      "green",
      "indigo",
      "mint",
      "orange",
      "pink",
      "purple",
      "red",
      "teal",
      "yellow",
    ])
  })

  it("has no duplicate tints", () => {
    expect(new Set(LIQUID_TINTS).size).toBe(LIQUID_TINTS.length)
  })

  it("types each member as a LiquidTint", () => {
    // Compile-time + runtime: every entry round-trips through the union type.
    for (const tint of LIQUID_TINTS) {
      const t: LiquidTint = tint
      expect(typeof t).toBe("string")
    }
  })
})
