import { describe, expect, it, vi } from "vitest"
import { resolveCalendarFormat } from "./calendar-format"

/**
 * Focused coverage for {@link resolveCalendarFormat}'s locale-derived
 * first-day-of-week fallback. Modern engines expose
 * `Intl.Locale#getWeekInfo()`, so the `?.()` optional-call's undefined arm
 * (calendar-format.ts:54) is only reached on a runtime that lacks it.
 */
describe("resolveCalendarFormat — first-day derivation", () => {
  it("derives the first day from the locale when getWeekInfo is present", () => {
    // en-US weeks start on Sunday (0) per CLDR.
    expect(resolveCalendarFormat({ locale: "en-US" }).firstDayOfWeek).toBe(0)
  })

  it("falls back to Sunday when getWeekInfo is unavailable (calendar-format.ts:54)", () => {
    const spy = vi
      .spyOn(Intl.Locale.prototype as unknown as { getWeekInfo: () => unknown }, "getWeekInfo")
      .mockReturnValue(undefined)
    try {
      expect(resolveCalendarFormat({ locale: "fr-FR" }).firstDayOfWeek).toBe(0)
    } finally {
      spy.mockRestore()
    }
  })

  it("honours an explicit firstDayOfWeek over any locale derivation", () => {
    expect(resolveCalendarFormat({ locale: "en-US", firstDayOfWeek: 1 }).firstDayOfWeek).toBe(1)
  })
})
