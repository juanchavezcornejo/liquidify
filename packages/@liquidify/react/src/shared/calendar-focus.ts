import { dayOrdinal, daysInMonth } from "./date-math"

type Month = { year: number; month: number }

/** Resolve day bounds and the roving stop without using time-of-day comparisons. */
export function calendarFocus(min: Date | undefined, max: Date | undefined) {
  const outOfRange = (day: Date): boolean =>
    (min !== undefined && dayOrdinal(day) < dayOrdinal(min)) || (max !== undefined && dayOrdinal(day) > dayOrdinal(max))
  const firstFocusableDay = (month: Month): Date => {
    const total = daysInMonth(month.year, month.month)
    for (let day = 1; day <= total; day++) {
      const date = new Date(month.year, month.month, day)
      if (!outOfRange(date)) return date
    }
    return new Date(month.year, month.month, 1)
  }
  const rovingDay = (month: Month, selected: Date): Date =>
    month.year === selected.getFullYear() && month.month === selected.getMonth() && !outOfRange(selected)
      ? selected
      : firstFocusableDay(month)
  const clampDay = (day: Date): Date | null => {
    if (min !== undefined && max !== undefined && dayOrdinal(min) > dayOrdinal(max)) return null
    if (min !== undefined && dayOrdinal(day) < dayOrdinal(min))
      return new Date(min.getFullYear(), min.getMonth(), min.getDate())
    if (max !== undefined && dayOrdinal(day) > dayOrdinal(max))
      return new Date(max.getFullYear(), max.getMonth(), max.getDate())
    return day
  }
  return { outOfRange, firstFocusableDay, rovingDay, clampDay }
}

const pad2 = (n: number): string => String(n).padStart(2, "0")
export const isoDate = (d: Date): string => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
