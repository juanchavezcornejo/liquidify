import type { DatePickerFormatters } from "../shared/calendar-format"
export const dateText: DatePickerFormatters = {
  monthYearLabel: (year, month) => `cabecera ${year}/${month}`,
  monthName: (month, year) => `mes ${month}/${year}`,
  weekdayAbbr: (day) => `d${day}`,
  weekdayLong: (day) => `día ${day}`,
  dayLabel: (date) => `n${date.getDate()}`,
  yearLabel: (year) => `a${year}`,
  fullDateLabel: (date) => `fecha ${date.getFullYear()}/${date.getMonth()}/${date.getDate()}`,
}
