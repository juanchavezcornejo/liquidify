import { requireTextCallback } from "./consumer-text"

/** Caller-owned date text. Months are 0–11; weekdays are Sunday 0–Saturday 6. */
export interface DatePickerFormatters {
  readonly monthYearLabel: (year: number, month: number) => string
  readonly monthName: (month: number, year: number) => string
  readonly weekdayAbbr: (weekday: number) => string
  readonly weekdayLong: (weekday: number) => string
  readonly dayLabel: (date: Date) => string
  readonly yearLabel: (year: number) => string
  readonly fullDateLabel: (date: Date) => string
}

/** Wrap caller formatting with output checks and defensive Date copies. */
export function resolveCalendarFormat({
  firstDayOfWeek = 0,
  formatters,
}: {
  readonly firstDayOfWeek?: number
  readonly formatters: DatePickerFormatters
}) {
  const monthYearLabel = requireTextCallback(formatters?.monthYearLabel, "DatePicker.formatters.monthYearLabel")
  const monthName = requireTextCallback(formatters?.monthName, "DatePicker.formatters.monthName")
  const weekdayAbbr = requireTextCallback(formatters?.weekdayAbbr, "DatePicker.formatters.weekdayAbbr")
  const weekdayLong = requireTextCallback(formatters?.weekdayLong, "DatePicker.formatters.weekdayLong")
  const dayLabel = requireTextCallback(formatters?.dayLabel, "DatePicker.formatters.dayLabel")
  const yearLabel = requireTextCallback(formatters?.yearLabel, "DatePicker.formatters.yearLabel")
  const fullDateLabel = requireTextCallback(formatters?.fullDateLabel, "DatePicker.formatters.fullDateLabel")
  return {
    firstDayOfWeek,
    monthYearLabel,
    monthName,
    weekdayAbbr,
    weekdayLong,
    yearLabel,
    dayLabel: (date: Date) => dayLabel(new Date(date.getTime())),
    fullDateLabel: (date: Date) => fullDateLabel(new Date(date.getTime())),
  }
}
