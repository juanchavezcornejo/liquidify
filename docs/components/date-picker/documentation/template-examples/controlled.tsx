import { Button } from "@liquidify/react/button"
import { DatePicker } from "@liquidify/react/date-picker"
import { useId, useState } from "react"
import { englishDates, englishLabels } from "./calendar-text"
import "./layout.css"

export default function ControlledDate() {
  const title = useId()
  const [date, setDate] = useState(() => new Date(2026, 10, 27))
  const [confirmedDate, setConfirmedDate] = useState<Date>()

  return (
    <div data-doc-example="date-picker">
      <h3 id={title}>Delivery date</h3>
      <DatePicker
        aria-labelledby={title}
        value={date}
        onChange={setDate}
        labels={englishLabels}
        formatters={englishDates}
      />
      <p>Selected: {englishDates.fullDateLabel(date)}</p>
      <div>
        <Button type="button" aria-label="Confirm delivery date" onClick={() => setConfirmedDate(date)}>
          Confirm delivery date
        </Button>
      </div>
      <output>
        {confirmedDate ? `Confirmed locally: ${englishDates.fullDateLabel(confirmedDate)}` : "Choose a date, then confirm it."}
      </output>
    </div>
  )
}
