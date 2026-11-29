import { describe, expect, it, vi } from "vitest"
import { resolveCalendarFormat } from "./calendar-format"

/**
 * Focused coverage for {@link resolveCalendarFormat}'s locale-derived
 * first-day-of-week fallback. The week data is exposed as the `getWeekInfo()`
 * method on newer V8 (Node ≥ 24) and as the `weekInfo` accessor on older V8
 * (Node 22); `deriveFirstDay` reads whichever is present. The final `: 0`
 * fallback arm is only reached on a runtime that exposes neither.
 */
describe("resolveCalendarFormat — first-day derivation", () => {
  it("derives the first day from the locale when week info is present", () => {
    // en-US weeks start on Sunday (0) per CLDR.
    expect(resolveCalendarFormat({ locale: "en-US" }).firstDayOfWeek).toBe(0)
  })

  it("falls back to Sunday when neither getWeekInfo nor weekInfo is available", () => {
    // Neutralize BOTH shapes so the `: 0` fallback arm is reached regardless of
    // which one the host V8 provides.
    const proto = Intl.Locale.prototype as unknown as {
      getWeekInfo?: () => unknown
      weekInfo?: unknown
    }
    const getSpy =
      typeof proto.getWeekInfo === "function"
        ? vi.spyOn(proto as { getWeekInfo: () => unknown }, "getWeekInfo").mockReturnValue(undefined)
        : undefined
    const hadWeekInfo = "weekInfo" in proto
    const originalWeekInfo = Object.getOwnPropertyDescriptor(proto, "weekInfo")
    Object.defineProperty(proto, "weekInfo", { value: undefined, configurable: true })
    try {
      expect(resolveCalendarFormat({ locale: "fr-FR" }).firstDayOfWeek).toBe(0)
    } finally {
      getSpy?.mockRestore()
      if (hadWeekInfo && originalWeekInfo) {
        Object.defineProperty(proto, "weekInfo", originalWeekInfo)
      } else {
        delete proto.weekInfo
      }
    }
  })

  it("honours an explicit firstDayOfWeek over any locale derivation", () => {
    expect(resolveCalendarFormat({ locale: "en-US", firstDayOfWeek: 1 }).firstDayOfWeek).toBe(1)
  })
})

describe("P2 complete localized date labels", () => {
  it.each(["buddhist", "islamic", "gregory"])("uses a complete Intl date in the %s calendar", (calendar) => {
    const date = new Date(2021, 8, 23)
    const format = resolveCalendarFormat({ locale: "en-US", calendar })
    expect(format.fullDateLabel(date)).toBe(
      new Intl.DateTimeFormat("en-US", { day: "numeric", month: "long", year: "numeric", calendar }).format(date),
    )
  })
  it("honors a locale calendar extension in complete spoken dates", () => {
    const date = new Date(2021, 8, 23)
    const format = resolveCalendarFormat({ locale: "th-TH-u-ca-buddhist" })
    expect(format.fullDateLabel(date)).toBe(
      new Intl.DateTimeFormat("th-TH-u-ca-buddhist", {
        day: "numeric",
        month: "long",
        year: "numeric",
        calendar: "buddhist",
      }).format(date),
    )
  })
  it("preserves the historic default complete spoken date", () => {
    expect(resolveCalendarFormat({}).fullDateLabel(new Date(2021, 8, 23))).toBe("23 September 2021")
  })
})

it("formats standalone calendar numbers using the caller locale", () => {
  const format = resolveCalendarFormat({ locale: "ar-EG" })
  expect(format.formatNumber(2034)).toBe(new Intl.NumberFormat("ar-EG", { useGrouping: false }).format(2034))
})
