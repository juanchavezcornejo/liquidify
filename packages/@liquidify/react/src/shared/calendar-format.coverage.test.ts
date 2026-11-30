import { describe, expect, it, vi } from "vitest"
import { dateText } from "../test-utils/date-text"
import { resolveCalendarFormat } from "./calendar-format"

describe("consumer calendar text", () => {
  it("retains explicit weekday order and the numeric default without consulting Intl", () => {
    const dateTime = vi.spyOn(Intl, "DateTimeFormat").mockImplementation(() => {
      throw new Error("Library formatting")
    })
    const number = vi.spyOn(Intl, "NumberFormat").mockImplementation(() => {
      throw new Error("Library formatting")
    })
    try {
      expect(resolveCalendarFormat({ formatters: dateText }).firstDayOfWeek).toBe(0)
      const format = resolveCalendarFormat({ firstDayOfWeek: 6, formatters: dateText })
      expect(format.firstDayOfWeek).toBe(6)
      expect(format.fullDateLabel(new Date(2021, 8, 23))).toBe("fecha 2021/8/23")
      expect(format.yearLabel(2034)).toBe("a2034")
      expect(dateTime).not.toHaveBeenCalled()
      expect(number).not.toHaveBeenCalled()
    } finally {
      dateTime.mockRestore()
      number.mockRestore()
    }
  })
  it("rejects missing formatting instead of supplying language defaults", () => {
    // @ts-expect-error Runtime JavaScript callers receive a contract failure.
    expect(() => resolveCalendarFormat({})).toThrow(/DatePicker.formatters/)
  })
})
