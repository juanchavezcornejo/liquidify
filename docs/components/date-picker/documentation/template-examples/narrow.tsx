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

export default function NarrowDate() {
  return <div data-doc-example="date-picker"><h3 id="departure-date">Departure date</h3><p>The calendar adapts to this narrow container. At smaller widths, scroll stays inside the card.</p><div className="date-picker-example-narrow"><DatePicker labels={{previousMonth:"Previous month",nextMonth:"Next month",monthAndYear:"Month and year",month:"Month",year:"Year"}} formatters={consumerDateFormatters()} aria-labelledby="departure-date" defaultValue={new Date(2026, 10, 27)} /></div></div>
}
