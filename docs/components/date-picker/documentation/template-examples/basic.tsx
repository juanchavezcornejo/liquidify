import { Heading } from "@liquidify/react/heading"
import { DatePicker } from "@liquidify/react/date-picker"
import { useId } from "react"
import { englishDates, englishLabels } from "./calendar-text"
import "./layout.css"

export default function BasicDate() {
  const title = useId()
  return (
    <div data-doc-example="date-picker">
      <Heading as="h3" id={title}>Appointment date</Heading>
      <DatePicker
        aria-labelledby={title}
        defaultValue={new Date(2026, 10, 27)}
        labels={englishLabels}
        formatters={englishDates}
      />
    </div>
  )
}
