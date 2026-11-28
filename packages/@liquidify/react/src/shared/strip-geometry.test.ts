/**
 * strip-geometry.test.ts — the measured-layout helpers shared by the gliding
 * "strip" controls (Tabs today; SegmentedControl and Picker are the tracked
 * follow-ups in `component_loc.py`).
 *
 * The contract under test is what makes the chip honour real CSS geometry
 * rather than an even `width / N` split: offsets come from live boxes, an
 * unmeasurable layout answers `null` (disarming drag without breaking tap /
 * keyboard selection), and every index/offset answer is clamped to a real cell
 * so a finger dragged past either end never falls off the collection.
 *
 * jsdom measures every element as a 0×0 rect, so the fixture stamps explicit
 * boxes onto the elements it builds — that IS the layout engine here.
 */
import { describe, expect, it } from "vitest"
import { clampDragX, indexAtX, measureStrip, offsetOf, type StripMetrics } from "./strip-geometry"

/** Stamp a fixed box onto `el`, standing in for jsdom's absent layout. */
const box = (el: HTMLElement, left: number, width: number): HTMLElement => {
  el.getBoundingClientRect = (): DOMRect => ({ left, width, right: left + width, top: 0, height: 0 }) as DOMRect
  return el
}

/**
 * A bar carrying a track at `trackLeft` plus one `[role="tab"]` cell per spec.
 * `cellWidth: 0` reproduces the unmeasured (jsdom) layout.
 */
const bar = (opts: {
  trackLeft?: number
  cells?: ReadonlyArray<{ left: number; width: number }>
  withTrack?: boolean
}): HTMLElement => {
  const el = document.createElement("div")
  if (opts.withTrack !== false) {
    const track = document.createElement("span")
    track.className = "track"
    box(track, opts.trackLeft ?? 0, 100)
    el.append(track)
  }
  for (const cell of opts.cells ?? []) {
    const tab = document.createElement("button")
    tab.setAttribute("role", "tab")
    box(tab, cell.left, cell.width)
    el.append(tab)
  }
  return el
}

const measure = (el: HTMLElement | null): StripMetrics | null => measureStrip(el, ".track", '[role="tab"]')

/** Three 50px cells at 10 / 70 / 130, on a track whose left edge is 10. */
const strip = (): StripMetrics => {
  const m = measure(
    bar({
      trackLeft: 10,
      cells: [
        { left: 10, width: 50 },
        { left: 70, width: 50 },
        { left: 130, width: 50 },
      ],
    }),
  )
  if (m === null) throw new Error("fixture must measure")
  return m
}

describe("measureStrip", () => {
  it("returns the track origin and every cell box, in DOM order", () => {
    const m = strip()
    expect(m.trackLeft).toBe(10)
    expect(m.rects.map((r) => r.left)).toEqual([10, 70, 130])
  })

  it("returns null for a missing bar — the control is not mounted yet", () => {
    expect(measure(null)).toBeNull()
  })

  it("returns null when the track is absent", () => {
    expect(measure(bar({ withTrack: false, cells: [{ left: 0, width: 50 }] }))).toBeNull()
  })

  it("returns null when the strip has no cells", () => {
    expect(measure(bar({ cells: [] }))).toBeNull()
  })

  it("returns null for a zero-width layout — the jsdom / pre-layout guard", () => {
    expect(measure(bar({ cells: [{ left: 0, width: 0 }] }))).toBeNull()
  })
})

describe("indexAtX", () => {
  it("resolves the cell under the pointer", () => {
    expect(indexAtX(80, strip())).toBe(1)
  })

  it("resolves to the first cell left of the strip, never a negative index", () => {
    expect(indexAtX(-500, strip())).toBe(0)
  })

  it("clamps to the last cell past the end of the strip", () => {
    expect(indexAtX(9999, strip())).toBe(2)
  })

  it("treats a cell's right edge as belonging to the NEXT cell", () => {
    // 60 is exactly cell 0's right edge — the `<` comparison hands it on.
    expect(indexAtX(60, strip())).toBe(1)
  })
})

describe("offsetOf", () => {
  it("returns the cell's left edge relative to the track origin", () => {
    expect(offsetOf(1, strip())).toBe(60)
  })

  it("returns 0 for the first cell when it sits at the track origin", () => {
    expect(offsetOf(0, strip())).toBe(0)
  })

  it("falls back to the track origin for an out-of-range index, never NaN", () => {
    expect(offsetOf(99, strip())).toBe(0)
  })
})

describe("clampDragX", () => {
  it("centres the chip on the finger", () => {
    // 110 - trackLeft 10 - halfWidth 25 = 75.
    expect(clampDragX(110, strip(), 0)).toBe(75)
  })

  it("clamps to the track origin rather than travelling left of the first cell", () => {
    expect(clampDragX(-500, strip(), 0)).toBe(0)
  })

  it("clamps to the last cell rather than travelling past the end", () => {
    // last.left 130 - trackLeft 10 = 120.
    expect(clampDragX(9999, strip(), 0)).toBe(120)
  })

  it("returns the caller's fallback when the metrics carry no cells", () => {
    // Not reachable via measureStrip (which nulls on an empty strip); pinned so
    // the guard survives a future caller that builds metrics by hand.
    expect(clampDragX(50, { trackLeft: 0, rects: [] }, 42)).toBe(42)
  })
})

// Mutation-Probe: restoring ascending DOM-order assumptions breaks mirrored
// hit testing and clamps, while all historical LTR assertions remain intact.
describe("RTL physical strip order", () => {
  const rtl = (): StripMetrics => ({ ...strip(), rects: [...strip().rects].reverse() })
  it("maps physical targets and gaps back to original DOM indexes", () => {
    expect(indexAtX(20, rtl())).toBe(2)
    expect(indexAtX(80, rtl())).toBe(1)
    expect(indexAtX(150, rtl())).toBe(0)
    expect(indexAtX(-500, rtl())).toBe(2)
    expect(indexAtX(9999, rtl())).toBe(0)
    expect(indexAtX(60, rtl())).toBe(1)
  })
  it("clamps physical travel independently of DOM order", () => {
    expect(clampDragX(110, rtl(), 42)).toBe(75)
    expect(clampDragX(-500, rtl(), 42)).toBe(0)
    expect(clampDragX(9999, rtl(), 42)).toBe(120)
    expect(offsetOf(0, rtl())).toBe(120)
  })
})
