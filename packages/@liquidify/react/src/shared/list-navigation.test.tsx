/**
 * list-navigation.test.tsx — the pure index helpers shared by the row-based
 * controls (audit §6.5, decided §16.6). SegmentedControl currently hand-rolls
 * a drifted local copy of `indexOf` / `stepIndex` / `edgeIndex` instead of
 * importing these; consolidation means SegmentedControl's copy goes away and
 * every caller (Picker, Wheel, SegmentedControl) shares this one module.
 *
 * This suite also pins down the canonical `edgeIndex` "no selectable item"
 * fallback: -1, matching `indexOf`'s not-found sentinel — NOT `0`, which is
 * what the current implementation (and SegmentedControl's drifted copy)
 * return today. Those assertions are written to FAIL against the unmodified
 * `edgeIndex` until the reconciliation lands.
 */
import { describe, expect, it } from "vitest"
import { edgeIndex, indexForNavKey, indexOf, type NavItem, resolveFocusIndex, stepIndex } from "./list-navigation"

const nav = (specs: ReadonlyArray<{ value: string; disabled?: boolean }>): NavItem[] =>
  specs.map((s) => ({ value: s.value, disabled: s.disabled }))

describe("resolveFocusIndex — selection-independent enabled entry point", () => {
  const items = nav([{ value: "a", disabled: true }, { value: "b" }, { value: "c" }])

  it("keeps an enabled selected item", () => {
    expect(resolveFocusIndex(items, "c")).toBe(2)
  })

  it("falls back to the first enabled item for a disabled or missing selection", () => {
    expect(resolveFocusIndex(items, "a")).toBe(1)
    expect(resolveFocusIndex(items, "missing")).toBe(1)
  })

  it("has no focus target for empty or all-disabled collections", () => {
    expect(resolveFocusIndex([], "missing")).toBe(-1)
    expect(resolveFocusIndex(nav([{ value: "a", disabled: true }]), "a")).toBe(-1)
  })
})

describe("indexOf", () => {
  it("returns the index of the matching value", () => {
    const items = nav([{ value: "a" }, { value: "b" }, { value: "c" }])
    expect(indexOf(items, "b")).toBe(1)
  })

  it("returns -1 when the value is absent, rather than snapping to 0", () => {
    const items = nav([{ value: "a" }, { value: "b" }])
    expect(indexOf(items, "missing")).toBe(-1)
  })

  it("returns -1 for an empty collection", () => {
    expect(indexOf([], "anything")).toBe(-1)
  })
})

describe("stepIndex — next-enabled-item navigation", () => {
  it("steps forward to the immediate next item when it is enabled", () => {
    const items = nav([{ value: "a" }, { value: "b" }, { value: "c" }])
    expect(stepIndex(items, 0, 1)).toBe(1)
  })

  it("skips a disabled item when stepping forward", () => {
    const items = nav([{ value: "a" }, { value: "b", disabled: true }, { value: "c" }])
    expect(stepIndex(items, 0, 1)).toBe(2)
  })

  it("skips a disabled item when stepping backward", () => {
    const items = nav([{ value: "a" }, { value: "b", disabled: true }, { value: "c" }])
    expect(stepIndex(items, 2, -1)).toBe(0)
  })

  it("skips a run of consecutive disabled items", () => {
    const items = nav([{ value: "a" }, { value: "b", disabled: true }, { value: "c", disabled: true }, { value: "d" }])
    expect(stepIndex(items, 0, 1)).toBe(3)
  })

  it("clamps at the trailing edge: returns `from` unchanged when nothing selectable lies ahead", () => {
    const items = nav([{ value: "a" }, { value: "b" }, { value: "c", disabled: true }])
    expect(stepIndex(items, 1, 1)).toBe(1)
  })

  it("clamps at the leading edge: returns `from` unchanged when nothing selectable lies behind", () => {
    const items = nav([{ value: "a", disabled: true }, { value: "b" }, { value: "c" }])
    expect(stepIndex(items, 1, -1)).toBe(1)
  })
})

describe("edgeIndex — Home / End navigation", () => {
  it("dir=1 (Home) resolves to the first enabled item, skipping leading disabled items", () => {
    const items = nav([{ value: "a", disabled: true }, { value: "b", disabled: true }, { value: "c" }, { value: "d" }])
    expect(edgeIndex(items, 1)).toBe(2)
  })

  it("dir=-1 (End) resolves to the last enabled item, skipping trailing disabled items", () => {
    const items = nav([{ value: "a" }, { value: "b" }, { value: "c", disabled: true }, { value: "d", disabled: true }])
    expect(edgeIndex(items, -1)).toBe(1)
  })

  it("dir=1 with no items at all resolves to -1, the not-found sentinel — not 0", () => {
    expect(edgeIndex([], 1)).toBe(-1)
  })

  it("dir=-1 with no items at all resolves to -1, the not-found sentinel — not 0", () => {
    expect(edgeIndex([], -1)).toBe(-1)
  })

  it("dir=1 with every item disabled resolves to -1 (no selectable item), not the first index", () => {
    const items = nav([
      { value: "a", disabled: true },
      { value: "b", disabled: true },
    ])
    expect(edgeIndex(items, 1)).toBe(-1)
  })

  it("dir=-1 with every item disabled resolves to -1 (no selectable item), not the last index", () => {
    const items = nav([
      { value: "a", disabled: true },
      { value: "b", disabled: true },
    ])
    expect(edgeIndex(items, -1)).toBe(-1)
  })

  it("the empty/all-disabled fallback matches indexOf's not-found sentinel exactly", () => {
    const allDisabled = nav([{ value: "a", disabled: true }])
    expect(edgeIndex(allDisabled, 1)).toBe(indexOf(allDisabled, "nonexistent"))
    expect(edgeIndex([], -1)).toBe(indexOf([], "nonexistent"))
  })

  it("one enabled item: both edges resolve to it", () => {
    const items = nav([{ value: "solo" }])
    expect(edgeIndex(items, 1)).toBe(0)
    expect(edgeIndex(items, -1)).toBe(0)
  })
})

describe("indexForNavKey", () => {
  const items = nav([{ value: "a" }, { value: "b", disabled: true }, { value: "c" }])

  it("steps right past a disabled item", () => {
    expect(indexForNavKey(items, 0, "ArrowRight")).toBe(2)
  })

  it("steps left past a disabled item", () => {
    expect(indexForNavKey(items, 2, "ArrowLeft")).toBe(0)
  })

  it("Home / End jump to the selectable ends", () => {
    expect(indexForNavKey(items, 2, "Home")).toBe(0)
    expect(indexForNavKey(items, 0, "End")).toBe(2)
  })

  it("returns `from` unchanged for a non-navigation key — the one no-move guard", () => {
    // A host tests `next === from` to decide whether to preventDefault, so
    // every unhandled key MUST come back identical rather than clamped.
    expect(indexForNavKey(items, 1, "Tab")).toBe(1)
    expect(indexForNavKey(items, 1, "a")).toBe(1)
  })

  it("keeps edgeIndex's -1 sentinel when nothing is selectable", () => {
    expect(indexForNavKey(nav([{ value: "x", disabled: true }]), 0, "Home")).toBe(-1)
  })
})
