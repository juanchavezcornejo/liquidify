import { useState } from "react"
import { Button } from "@liquidify/react/button"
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

export default function ControlledDate() {
  const [date, setDate] = useState(new Date(2026, 10, 27))
  const [saved, setSaved] = useState("")
  return <div data-doc-example="date-picker"><h3 id="delivery-date">Delivery date</h3><DatePicker labels={{previousMonth:"Previous month",nextMonth:"Next month",monthAndYear:"Month and year",month:"Month",year:"Year"}} formatters={consumerDateFormatters()} aria-labelledby="delivery-date" value={date} onChange={setDate} /><p>Selected: {date.toLocaleDateString("en-US")}</p><div><Button aria-label="Confirm delivery date" onClick={() => setSaved(date.toLocaleDateString("en-US"))}>Confirm delivery date</Button></div><output aria-live="polite">{saved ? `Confirmed locally: ${saved}` : "Choose a date, then confirm it."}</output></div>
}
