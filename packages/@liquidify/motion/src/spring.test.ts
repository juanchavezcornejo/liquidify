import { describe, expect, it } from "vitest"
import { isSettled, type SpringParams, type SpringState, stepSpring } from "./spring"

const UNDER: SpringParams = { stiffness: 170, damping: 12, mass: 1 } // underdamped (overshoots)
const CRIT: SpringParams = { stiffness: 170, damping: 26, mass: 1 } // ~critically damped (no overshoot)

const run = (params: SpringParams, target: number, steps: number, dt = 1 / 60): SpringState => {
  let s: SpringState = { value: 0, velocity: 0 }
  for (let i = 0; i < steps; i++) s = stepSpring(s, target, dt, params)
  return s
}

describe("stepSpring", () => {
  it("moves the value toward the target on a single step", () => {
    const next = stepSpring({ value: 0, velocity: 0 }, 1, 1 / 60, CRIT)
    expect(next.value).toBeGreaterThan(0)
    expect(next.value).toBeLessThan(1)
    expect(next.velocity).toBeGreaterThan(0)
  })

  it("settles at the target after enough steps", () => {
    const s = run(CRIT, 1, 300)
    expect(s.value).toBeCloseTo(1, 3)
    expect(s.velocity).toBeCloseTo(0, 2)
  })

  it("overshoots the target when underdamped (spring, not a linear tween)", () => {
    // Track the peak value across the flight; an underdamped spring crosses >1.
    let s: SpringState = { value: 0, velocity: 0 }
    let peak = 0
    for (let i = 0; i < 120; i++) {
      s = stepSpring(s, 1, 1 / 60, UNDER)
      peak = Math.max(peak, s.value)
    }
    expect(peak).toBeGreaterThan(1)
  })

  it("does not overshoot when critically/over-damped", () => {
    let s: SpringState = { value: 0, velocity: 0 }
    let peak = 0
    for (let i = 0; i < 300; i++) {
      s = stepSpring(s, 1, 1 / 60, CRIT)
      peak = Math.max(peak, s.value)
    }
    expect(peak).toBeLessThanOrEqual(1.0001)
  })

  it("is a no-op for zero dt", () => {
    const start: SpringState = { value: 0.3, velocity: 0.5 }
    expect(stepSpring(start, 1, 0, CRIT)).toEqual(start)
  })

  it("clamps a long frame gap so a stiff spring stays finite and bounded (A10)", () => {
    const stiff: SpringParams = { stiffness: 900, damping: 60, mass: 1 }
    // A 0.5s gap (tab backgrounded) would diverge a stiffness-900 spring without
    // the dt clamp; clamped to 1/30s it advances one stable step toward 1.
    const s = stepSpring({ value: 0, velocity: 0 }, 1, 0.5, stiff)
    expect(Number.isFinite(s.value)).toBe(true)
    expect(Number.isFinite(s.velocity)).toBe(true)
    expect(Math.abs(s.value)).toBeLessThan(2)
  })

  it("guards against a non-positive mass instead of dividing by zero into NaN", () => {
    // mass <= 0 must not silently produce force / 0 => Infinity/NaN that
    // poisons the spring state forever.
    const start: SpringState = { value: 0, velocity: 0 }
    const zeroMass = stepSpring(start, 1, 1 / 60, { stiffness: 170, damping: 12, mass: 0 })
    expect(Number.isFinite(zeroMass.value)).toBe(true)
    expect(Number.isFinite(zeroMass.velocity)).toBe(true)

    const negativeMass = stepSpring(start, 1, 1 / 60, { stiffness: 170, damping: 12, mass: -5 })
    expect(Number.isFinite(negativeMass.value)).toBe(true)
    expect(Number.isFinite(negativeMass.velocity)).toBe(true)
  })

  it("defaults mass to 1 when omitted", () => {
    // Covers the `params.mass ?? 1` fallback: a params object with no mass
    // must behave identically to mass: 1.
    const start: SpringState = { value: 0, velocity: 0 }
    const omitted = stepSpring(start, 1, 1 / 60, { stiffness: 170, damping: 12 })
    const explicit = stepSpring(start, 1, 1 / 60, { stiffness: 170, damping: 12, mass: 1 })
    expect(omitted).toEqual(explicit)
  })
})

describe("isSettled", () => {
  it("is true at rest on the target, false mid-flight", () => {
    expect(isSettled({ value: 1, velocity: 0 }, 1)).toBe(true)
    expect(isSettled({ value: 0.5, velocity: 2 }, 1)).toBe(false)
    expect(isSettled({ value: 0.999, velocity: 0.0001 }, 1)).toBe(true)
  })

  it("respects a custom epsilon", () => {
    expect(isSettled({ value: 0.9, velocity: 0 }, 1, 0.2)).toBe(true)
    expect(isSettled({ value: 0.9, velocity: 0 }, 1, 0.05)).toBe(false)
  })
})
