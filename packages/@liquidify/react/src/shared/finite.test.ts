import { describe, expect, it } from "vitest"
import { clampFinite, coerceFinite } from "./finite"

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
