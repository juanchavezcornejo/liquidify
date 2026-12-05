import { Heading } from "@liquidify/react/heading"
import { Text } from "@liquidify/react/text"
import { DatePicker } from "@liquidify/react/date-picker"
import { useId } from "react"
import { englishDates, englishLabels } from "./calendar-text"
import "./layout.css"

export default function NarrowDate() {
  const title = useId()
  return (
    <div data-doc-example="date-picker">
      <Heading as="h3" id={title}>Departure date</Heading>
      <Text as="p">Move through the week with the arrow keys in this narrow calendar.</Text>
      <div className="date-picker-example-narrow">
        <DatePicker
          aria-labelledby={title}
          defaultValue={new Date(2026, 10, 27)}
          labels={englishLabels}
          formatters={englishDates}
        />
      </div>
    </div>
  )
}
