import { describe, expect, it } from "vitest"
import { resolveCalendarKey } from "./calendar-keys"

// Mutation-Probe: ignoring the first weekday returns the wrong civil row at year/month boundaries.
describe("rendered week boundaries", () => {
  it.each([0, 1, 2, 3, 4, 5, 6])("uses first weekday %s across year and month edges", (firstDay) => {
    for (const date of [new Date(2022, 0, 1), new Date(2021, 8, 30)]) {
      const start = (date.getDay() - firstDay + 7) % 7
      for (const [key, delta] of [
        ["Home", -start],
        ["End", 6 - start],
      ] as const) {
        const result = resolveCalendarKey(key, date, firstDay)
        const expected = new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta)
        expect(result).toEqual({ kind: "move", date: expected })
      }
    }
  })
})

// A Wednesday mid-month, far from any month boundary, so an unqualified
// arrow move never doubles as a month-crossing assertion.
const WED = new Date(2026, 6, 15) // 2026-07-15
// A Friday at the end of a 31-day month, for the crossing cases.
const MONTH_END = new Date(2026, 6, 31) // 2026-07-31

const moved = (key: string, from: Date): Date => {
  const action = resolveCalendarKey(key, from)
  if (action?.kind !== "move") throw new Error(`expected a move action for "${key}"`)
  return action.date
}

describe("resolveCalendarKey", () => {
  it.each([
    ["ArrowLeft", new Date(2026, 6, 14)],
    ["ArrowRight", new Date(2026, 6, 16)],
    ["ArrowUp", new Date(2026, 6, 8)],
    ["ArrowDown", new Date(2026, 6, 22)],
  ])("%s moves the roving stop by its day delta", (key, expected) => {
    expect(moved(key, WED)).toEqual(expected)
  })

  it("Home moves to the first day of the focused day's week", () => {
    // 2026-07-15 is a Wednesday (getDay() === 3) → back to Sunday the 12th.
    expect(moved("Home", WED)).toEqual(new Date(2026, 6, 12))
  })

  it("End moves to the last day of the focused day's week", () => {
    expect(moved("End", WED)).toEqual(new Date(2026, 6, 18))
  })

  it("crosses the month boundary rather than clamping inside it", () => {
    expect(moved("ArrowRight", MONTH_END)).toEqual(new Date(2026, 7, 1))
    expect(moved("ArrowDown", MONTH_END)).toEqual(new Date(2026, 7, 7))
  })

  it.each([
    ["PageUp", -1],
    ["PageDown", 1],
  ])("%s pages the visible month, carrying no date of its own", (key, direction) => {
    expect(resolveCalendarKey(key, WED)).toEqual({ kind: "page", direction })
  })

  it.each(["Enter", " "])('"%s" commits the focused day', (key) => {
    expect(resolveCalendarKey(key, WED)).toEqual({ kind: "select" })
  })

  it.each(["Escape", "Tab", "a", "ArrowLeftLeft", ""])('leaves the unmapped key "%s" to the platform', (key) => {
    expect(resolveCalendarKey(key, WED)).toBeNull()
  })

  it("never mutates the focused day it is given", () => {
    const focused = new Date(2026, 6, 15)
    resolveCalendarKey("ArrowRight", focused)
    resolveCalendarKey("Home", focused)
    expect(focused).toEqual(new Date(2026, 6, 15))
  })
})
