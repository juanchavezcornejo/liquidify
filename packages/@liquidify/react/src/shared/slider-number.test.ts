import { describe, expect, it } from "vitest"
import { quantiseSliderValue, roundContinuousSliderValue } from "./slider-number"

describe("continuous Slider range precision", () => {
  it.each([
    [1e-18, 2e-18, 1.5e-18],
    [-2e-18, -1e-18, -1.5e-18],
    [-1e-18, 1e-18, 5e-19],
    [Number.MIN_VALUE, Number.MIN_VALUE * 4, Number.MIN_VALUE * 2],
    [1e100, 2e100, 1.5e100],
    [-Number.MAX_VALUE, Number.MAX_VALUE, 0],
    [5, 5, 5],
  ])("retains finite bounds and endpoints in [%s,%s]", (lo, hi, middle) => {
    for (const value of [lo, middle, hi]) {
      const actual = quantiseSliderValue(value, lo, hi, 0)
      expect(Number.isFinite(actual)).toBe(true)
      expect(actual).toBeGreaterThanOrEqual(lo)
      expect(actual).toBeLessThanOrEqual(hi)
      expect(actual).toBe(value)
    }
  })
  it("preserves the established ordinary decimal noise cleanup", () => {
    expect(roundContinuousSliderValue(0.06999999999999999, 1)).toBe(0.07)
    expect(quantiseSliderValue(0.3, 0, 1, 0.1)).toBe(0.30000000000000004)
  })
  it("clamps again when rounding would move an interior value beyond a finite boundary", () => {
    expect(quantiseSliderValue(1.9e-18, 1.1e-18, 1.95e-18, 0)).toBe(1.9e-18)
    expect(quantiseSliderValue(0.1234567894, 0, 0.1234567895, 0)).toBeLessThanOrEqual(0.1234567895)
  })
  it("retains finite values when scientific rounding itself reaches infinity", () => {
    expect(roundContinuousSliderValue(Number.MAX_VALUE, Number.MIN_VALUE)).toBe(Number.MAX_VALUE)
  })
})
