import { describe, expect, it } from "vitest"
import { coverRect } from "../panelsSource"

/**
 * `coverRect` is the pure cover-fit placement used by the `photo` L4 source so
 * the rasterized texture matches the DOM `background-size: cover` backdrop
 * (PhotoBackground) — without parity the L4-over-photo capture grades against a
 * different framing than the frost behind it. The canvas / drawImage glue is
 * exercised by the panels-matrix Playwright e2e (ADR-0010); the math is unit-
 * tested here.
 */
describe("coverRect", () => {
  it("scales a wide image to cover and centres the horizontal overflow", () => {
    // 1000x500 (2:1) into 260x150 → scale by height (0.3), overflow width centred.
    expect(coverRect(1000, 500, 260, 150)).toEqual({ dx: -20, dy: 0, dw: 300, dh: 150 })
  })

  it("scales a square image to cover and centres the vertical overflow", () => {
    // 400x400 into 260x150 → scale by width (0.65), overflow height centred.
    expect(coverRect(400, 400, 260, 150)).toEqual({ dx: 0, dy: -55, dw: 260, dh: 260 })
  })

  it("returns an exact fit when the aspect ratios already match", () => {
    expect(coverRect(520, 300, 260, 150)).toEqual({ dx: 0, dy: 0, dw: 260, dh: 150 })
  })

  it("never leaves a gap — the drawn rect always covers the canvas", () => {
    const { dx, dy, dw, dh } = coverRect(333, 777, 260, 150)
    expect(dx).toBeLessThanOrEqual(0)
    expect(dy).toBeLessThanOrEqual(0)
    expect(dw).toBeGreaterThanOrEqual(260)
    expect(dh).toBeGreaterThanOrEqual(150)
  })
})
