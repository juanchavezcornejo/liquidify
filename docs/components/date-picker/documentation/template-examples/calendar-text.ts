import type { DatePickerFormatters, DatePickerLabels } from "@liquidify/react/date-picker"

export const englishLabels: DatePickerLabels = {
  previousMonth: "Previous month",
  nextMonth: "Next month",
  monthAndYear: "Month and year",
  month: "Month",
  year: "Year",
}

export function calendarText(locale: string): DatePickerFormatters {
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { calendar: "gregory", ...options })
  const heading = format({ month: "long", year: "numeric" })
  const monthName = format({ month: "long" })
  const shortWeekday = format({ weekday: "short" })
  const longWeekday = format({ weekday: "long" })
  const fullDate = format({ dateStyle: "full" })
  const number = new Intl.NumberFormat(locale, { useGrouping: false })
  // January 3, 2021 was a Sunday. Map each public weekday index to a local date.
  const weekdayDate = (day: number) => new Date(2021, 0, 3 + day)

  return {
    monthYearLabel: (year, month) => heading.format(new Date(year, month, 1)),
    monthName: (month, year) => monthName.format(new Date(year, month, 1)),
    weekdayAbbr: (day) => shortWeekday.format(weekdayDate(day)),
    weekdayLong: (day) => longWeekday.format(weekdayDate(day)),
    dayLabel: (date) => number.format(date.getDate()),
    yearLabel: (year) => number.format(year),
    fullDateLabel: (date) => fullDate.format(date),
  }
}

export const englishDates = calendarText("en-US")
