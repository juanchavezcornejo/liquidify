import { describe, expect, it, vi } from "vitest"
import { bindOrientation, bindPointer, orientationToLight, pointerToLight, shouldBindPointerMotion } from "./sensors"

const RECT = { left: 100, top: 50, width: 200, height: 100 } as DOMRect

describe("pointerToLight", () => {
  it("maps the rect centre to the resting [0,0] light", () => {
    expect(pointerToLight(RECT, 200, 100)).toEqual([0, 0])
  })

  it("maps the corners to the [-1..1] extremes", () => {
    expect(pointerToLight(RECT, 100, 50)).toEqual([-1, -1])
    expect(pointerToLight(RECT, 300, 150)).toEqual([1, 1])
  })

  it("clamps a pointer outside the rect to the unit range", () => {
    const [x, y] = pointerToLight(RECT, 1000, -1000)
    expect(x).toBe(1)
    expect(y).toBe(-1)
  })
})

describe("orientationToLight", () => {
  it("maps a level device to the resting [0,0] light", () => {
    expect(orientationToLight(0, 0)).toEqual([0, 0])
  })

  it("maps gamma (left-right) to x and beta (front-back) to y, normalised by max tilt", () => {
    expect(orientationToLight(30, 30, 30)).toEqual([1, 1])
    expect(orientationToLight(-15, -15, 30)).toEqual([-0.5, -0.5])
  })

  it("clamps beyond max tilt and treats null axes as level", () => {
    expect(orientationToLight(90, 90, 30)).toEqual([1, 1])
    expect(orientationToLight(null, null, 30)).toEqual([0, 0])
  })
})

describe("shouldBindPointerMotion", () => {
  it("binds only when motion is allowed and a fine pointer is present", () => {
    expect(shouldBindPointerMotion({ reducedMotion: false, pointerFine: true })).toBe(true)
    expect(shouldBindPointerMotion({ reducedMotion: true, pointerFine: true })).toBe(false)
    expect(shouldBindPointerMotion({ reducedMotion: false, pointerFine: false })).toBe(false)
  })
})

describe("bindPointer", () => {
  it("reports normalised light on pointermove and stops after unbind", () => {
    const el = document.createElement("div")
    el.getBoundingClientRect = () => RECT
    const onLight = vi.fn()
    const off = bindPointer(el, onLight)
    el.dispatchEvent(new MouseEvent("pointermove", { clientX: 300, clientY: 150 }))
    expect(onLight).toHaveBeenLastCalledWith([1, 1])
    off()
    el.dispatchEvent(new MouseEvent("pointermove", { clientX: 100, clientY: 50 }))
    expect(onLight).toHaveBeenCalledTimes(1)
  })
})

describe("bindOrientation", () => {
  it("reports normalised light on deviceorientation and stops after unbind", () => {
    const onLight = vi.fn()
    const off = bindOrientation(onLight, 30)
    const ev = new Event("deviceorientation") as DeviceOrientationEvent
    Object.defineProperty(ev, "gamma", { value: 30 })
    Object.defineProperty(ev, "beta", { value: -30 })
    window.dispatchEvent(ev)
    expect(onLight).toHaveBeenLastCalledWith([1, -1])
    off()
    window.dispatchEvent(ev)
    expect(onLight).toHaveBeenCalledTimes(1)
  })
})
