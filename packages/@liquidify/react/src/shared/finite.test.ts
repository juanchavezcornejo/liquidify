import { describe, expect, it } from "vitest"
import { clampFinite, coerceFinite, finiteRangeFraction } from "./finite"

describe("coerceFinite", () => {
  it("returns the number when it is finite (including 0 and negatives)", () => {
    expect(coerceFinite(5, 0)).toBe(5)
    expect(coerceFinite(0, 9)).toBe(0)
    expect(coerceFinite(-3.5, 9)).toBe(-3.5)
  })

  it("returns the fallback for undefined / NaN / ±Infinity", () => {
    expect(coerceFinite(undefined, 7)).toBe(7)
    expect(coerceFinite(Number.NaN, 7)).toBe(7)
    expect(coerceFinite(Number.POSITIVE_INFINITY, 7)).toBe(7)
    expect(coerceFinite(Number.NEGATIVE_INFINITY, 7)).toBe(7)
  })
})

describe("clampFinite", () => {
  it("clamps a finite value into [lo, hi]", () => {
    expect(clampFinite(5, 0, 10)).toBe(5)
    expect(clampFinite(-2, 0, 10)).toBe(0)
    expect(clampFinite(99, 0, 10)).toBe(10)
  })

  it("returns the fallback (default lo) for a non-finite value", () => {
    expect(clampFinite(Number.NaN, 2, 10)).toBe(2) // default fallback === lo
    expect(clampFinite(Number.POSITIVE_INFINITY, 2, 10)).toBe(2)
    expect(clampFinite(Number.NaN, 2, 10, 5)).toBe(5) // explicit fallback
  })

  it("passes a finite value through unbounded ±Infinity bounds", () => {
    expect(clampFinite(42, Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY)).toBe(42)
    expect(clampFinite(-42, Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY)).toBe(-42)
  })
})

describe("finiteRangeFraction", () => {
  it("returns zero for a collapsed range even when the value exceeds the bound", () => {
    expect(finiteRangeFraction(4, 3, 3)).toBe(0)
  })

  it("caps an out-of-range value before division by a tiny span can overflow", () => {
    expect(finiteRangeFraction(1, 0, Number.MIN_VALUE)).toBe(1)
  })

  it.each([
    [0, -Number.MAX_VALUE, Number.MAX_VALUE, 0.5],
    [-Number.MAX_VALUE / 2, -Number.MAX_VALUE, Number.MAX_VALUE, 0.25],
    [Number.MAX_VALUE / 2, -Number.MAX_VALUE, Number.MAX_VALUE, 0.75],
    [-Number.MAX_VALUE, -Number.MAX_VALUE, Number.MAX_VALUE, 0],
    [Number.MAX_VALUE, -Number.MAX_VALUE, Number.MAX_VALUE, 1],
    [1.5e308, 1e308, 1.7e308, 5 / 7],
    [-1.5e308, -1.7e308, -1e308, 2 / 7],
    [1e308, 1e308, 1e308 + 1e292, 0],
    [1e308 + 1e292, 1e308, 1e308 + 1e292, 1],
    [Number.MIN_VALUE, 0, Number.MIN_VALUE * 2, 0.5],
    [1.5e-18, 1e-18, 2e-18, 0.5],
    [0.3, 0, 1, 0.3],
    [3, 3, 3, 0],
    [-5, 0, 10, 0],
    [15, 0, 10, 1],
  ])("normalizes %s in [%s, %s] to %s", (value, lo, hi, expected) => {
    const fraction = finiteRangeFraction(value, lo, hi)
    expect(Number.isFinite(fraction)).toBe(true)
    expect(fraction).toBeGreaterThanOrEqual(0)
    expect(fraction).toBeLessThanOrEqual(1)
    expect(fraction).toBeCloseTo(expected, 14)
  })
})
