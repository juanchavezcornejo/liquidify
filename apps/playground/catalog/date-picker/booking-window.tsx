"use client"
import type { DatePickerFormatters, DatePickerLabels } from "@liquidify/react"
import { DatePicker, Heading, Text } from "@liquidify/react"
import { useId, useState } from "react"
import "@liquidify/react/styles.css"

const englishLabels: DatePickerLabels = {
  previousMonth: "Previous month",
  nextMonth: "Next month",
  monthAndYear: "Month and year",
  month: "Month",
  year: "Year",
}

function calendarText(locale: string): DatePickerFormatters {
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

const englishDates = calendarText("en-US")

export default function BoundedDate() {
  const title = useId()
  const [date, setDate] = useState(() => new Date(2026, 10, 27))
  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "var(--lq-space-12)", minWidth: 0 }}>
      <Heading as="h2" id={title}>
        Visit date
      </Heading>
      <Text as="p">Visits are available November 25–30, 2026.</Text>
      <DatePicker
        aria-labelledby={title}
        labels={englishLabels}
        formatters={englishDates}
        value={date}
        onChange={setDate}
        min={new Date(2026, 10, 25, 12)}
        max={new Date(2026, 10, 30, 18)}
      />
      <Text as="p" role="status">
        Visit: {englishDates.fullDateLabel(date)}
      </Text>
    </div>
  )
}
