import { Heading } from "@liquidify/react/heading"
import { Text } from "@liquidify/react/text"
import { Button } from "@liquidify/react/button"
import { DatePicker } from "@liquidify/react/date-picker"
import { useId, useState } from "react"
import { englishDates, englishLabels } from "./calendar-text"
import "./layout.css"

const firstDelivery = new Date(2026, 10, 27)
const lastDelivery = new Date(2026, 11, 3)

export default function ControlledDate() {
  const title = useId()
  const [date, setDate] = useState(firstDelivery)
  const [confirmedDate, setConfirmedDate] = useState<Date>()

  return (
    <div data-doc-example="date-picker">
      <Heading as="h3" id={title}>Delivery date</Heading>
      <Text as="p">Book from {englishDates.fullDateLabel(firstDelivery)} through {englishDates.fullDateLabel(lastDelivery)}.</Text>
      <DatePicker
        aria-labelledby={title}
        min={firstDelivery}
        max={lastDelivery}
        value={date}
        onChange={setDate}
        labels={englishLabels}
        formatters={englishDates}
      />
      <Text as="p">Selected: {englishDates.fullDateLabel(date)}</Text>
      <div>
        <Button type="button" aria-label="Confirm delivery date" onClick={() => setConfirmedDate(date)}>
          Confirm delivery date
        </Button>
      </div>
      <output>
        <Text variant="inherit" color="inherit">{confirmedDate ? `Confirmed locally: ${englishDates.fullDateLabel(confirmedDate)}` : "Choose a date, then confirm it."}</Text>
      </output>
    </div>
  )
}
