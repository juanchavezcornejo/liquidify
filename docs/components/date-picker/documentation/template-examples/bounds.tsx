import { DatePicker } from "@liquidify/react/date-picker"
import { useId, useState } from "react"
import { englishDates, englishLabels } from "./calendar-text"
import "./layout.css"

export default function BoundedDate() {
  const title = useId()
  const [date, setDate] = useState(() => new Date(2026, 10, 27))
  return (
    <div data-doc-example="date-picker">
      <h3 id={title}>Visit date</h3>
      <p>Visits are available November 25–30, 2026.</p>
      <DatePicker
        aria-labelledby={title}
        labels={englishLabels}
        formatters={englishDates}
        value={date}
        onChange={setDate}
        min={new Date(2026, 10, 25, 12)}
        max={new Date(2026, 10, 30, 18)}
      />
      <output>Visit: {englishDates.fullDateLabel(date)}</output>
    </div>
  )
}
