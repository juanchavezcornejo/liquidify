import { useState } from "react"
import { DatePicker } from "@liquidify/react/date-picker"
import "./layout.css"

const consumerDateFormatters = (locale?: string) => ({
 monthYearLabel: (year: number, month: number) => new Intl.DateTimeFormat(locale ?? "en-US", {month:"long",year:"numeric"}).format(new Date(year, month, 1)),
 monthName: (month: number, year: number) => new Intl.DateTimeFormat(locale ?? "en-US", {month:"long"}).format(new Date(year, month, 1)),
 weekdayAbbr: (day: number) => new Intl.DateTimeFormat(locale ?? "en-US", {weekday:"short"}).format(new Date(2021,0,3+day)).toLocaleUpperCase(locale ?? "en-US"),
 weekdayLong: (day: number) => new Intl.DateTimeFormat(locale ?? "en-US", {weekday:"long"}).format(new Date(2021,0,3+day)),
 dayLabel: (date: Date) => new Intl.NumberFormat(locale ?? "en-US", {useGrouping:false}).format(date.getDate()),
 yearLabel: (year: number) => new Intl.NumberFormat(locale ?? "en-US", {useGrouping:false}).format(year),
 fullDateLabel: (date: Date) => new Intl.DateTimeFormat(locale ?? "en-GB", {day:"numeric",month:"long",year:"numeric"}).format(date),
})

export default function BoundedDate() {
  const [date, setDate] = useState(new Date(2026, 10, 27))
  return <div data-doc-example="date-picker"><h3 id="visit-date">Visit date</h3><p>Choose November 25–30, 2026.</p><DatePicker labels={{previousMonth:"Previous month",nextMonth:"Next month",monthAndYear:"Month and year",month:"Month",year:"Year"}} formatters={consumerDateFormatters()} aria-labelledby="visit-date" value={date} onChange={setDate} min={new Date(2026, 10, 25, 12)} max={new Date(2026, 10, 30, 18)} /><output>Visit: {date.toLocaleDateString("en-US")}</output></div>
}
