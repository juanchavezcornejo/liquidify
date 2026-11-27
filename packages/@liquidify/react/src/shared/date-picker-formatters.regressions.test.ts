// Mutation-Probe: ignoring any formatter, uppercasing caller text, or passing live Dates fails these independent contract checks.
import { describe, expect, it, vi } from "vitest"
import { type DatePickerFormatters, resolveCalendarFormat } from "./calendar-format"

const date = new Date(2021, 8, 23)
const slots = [
  "monthYearLabel",
  "monthName",
  "weekdayAbbr",
  "weekdayLong",
  "dayLabel",
  "yearLabel",
  "fullDateLabel",
] as const
const output = (format: ReturnType<typeof resolveCalendarFormat>) => ({
  monthYearLabel: format.monthYearLabel(2021, 8),
  monthName: format.monthName(8, 2021),
  weekdayAbbr: format.weekdayAbbr(4),
  weekdayLong: format.weekdayLong(4),
  dayLabel: format.dayLabel(date),
  yearLabel: format.yearLabel(2021),
  fullDateLabel: format.fullDateLabel(date),
})
describe("DatePicker independent formatter contract", () => {
  it.each(slots)("overrides %s alone and preserves every omitted localized slot", (slot) => {
    const callback = vi.fn(() => "  miXeD Case  ")
    const defaults = output(resolveCalendarFormat({ locale: "fr-FR", calendar: "buddhist" }))
    const actual = output(
      resolveCalendarFormat({ locale: "fr-FR", calendar: "buddhist", formatters: { [slot]: callback } }),
    )
    expect(actual).toEqual({ ...defaults, [slot]: "  miXeD Case  " })
    expect(callback).toHaveBeenCalledTimes(1)
  })
  it.each(["dayLabel", "fullDateLabel"] as const)("protects the input date from %s mutation", (slot) => {
    const timestamp = date.getTime()
    const formatters: DatePickerFormatters = {
      [slot]: (copy: Date) => {
        expect(copy).not.toBe(date)
        expect(copy.getTime()).toBe(timestamp)
        copy.setFullYear(1900)
        return "unchanged"
      },
    }
    output(resolveCalendarFormat({ formatters }))
    expect(date.getTime()).toBe(timestamp)
  })
  it("passes zero-based month and weekday indices and the requested wheel year", () => {
    const monthName = vi.fn(() => "month")
    const weekdayAbbr = vi.fn(() => "day")
    const format = resolveCalendarFormat({ formatters: { monthName, weekdayAbbr } })
    format.monthName(0, 2027)
    format.monthName(11, 2028)
    format.weekdayAbbr(0)
    format.weekdayAbbr(6)
    expect(monthName.mock.calls).toEqual([
      [0, 2027],
      [11, 2028],
    ])
    expect(weekdayAbbr.mock.calls).toEqual([[0], [6]])
  })
  it("preserves the existing Intl month-wheel reference when no override is supplied", () => {
    const format = resolveCalendarFormat({ locale: "en-US", calendar: "islamic" })
    const month = new Intl.DateTimeFormat("en-US", { month: "long", calendar: "islamic" })
    expect(format.monthName(0, 2027)).toBe(month.format(new Date(2021, 0, 1)))
  })
  it("retains all historic English defaults", () => {
    expect(output(resolveCalendarFormat({}))).toEqual({
      monthYearLabel: "September 2021",
      monthName: "September",
      weekdayAbbr: "THU",
      weekdayLong: "Thursday",
      dayLabel: "23",
      yearLabel: "2021",
      fullDateLabel: "23 September 2021",
    })
  })
})
