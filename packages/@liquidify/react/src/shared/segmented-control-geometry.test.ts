import { describe, expect, it, vi } from "vitest"
import { segmentedIndexAtX, segmentedIndicatorX, segmentedWidth } from "./segmented-control-geometry"

function track(width: number) {
  const node = document.createElement("div")
  vi.spyOn(node, "getBoundingClientRect").mockReturnValue(new DOMRect(40, 0, width, 32))
  return node
}

describe("segmented track geometry", () => {
  it("uses safe initial measurements before the track or items are available", () => {
    expect(segmentedWidth(null, 3)).toBe(1)
    expect(segmentedWidth(track(0), 3)).toBe(1)
    expect(segmentedWidth(track(300), 0)).toBe(1)
    expect(segmentedIndicatorX(null, 90, () => 100, 3, 42)).toBe(42)
    for (const rail of [null, track(0)]) {
      expect(segmentedIndexAtX(rail, 80, 3, 1, (index) => index)).toBe(1)
    }
  })

  it("centers the indicator on the pointer within the offset track and clamps both ends", () => {
    const rail = track(300)
    const width = () => segmentedWidth(rail, 3)
    expect(width()).toBe(100)
    expect(segmentedIndicatorX(rail, 10, width, 3, 42)).toBe(0)
    expect(segmentedIndicatorX(rail, 170, width, 3, 42)).toBe(80)
    expect(segmentedIndicatorX(rail, 400, width, 3, 42)).toBe(200)
  })

  it("maps clamped hit targets into right-to-left order at exact segment boundaries", () => {
    const rail = track(300)
    const index = (x: number) => segmentedIndexAtX(rail, x, 3, 1, (physical) => 2 - physical)
    expect(index(-20)).toBe(2)
    expect(index(139)).toBe(2)
    expect(index(140)).toBe(1)
    expect(index(240)).toBe(0)
    expect(index(500)).toBe(0)
  })
})
