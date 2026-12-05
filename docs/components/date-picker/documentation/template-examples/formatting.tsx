import { Heading } from "@liquidify/react/heading"
import { DatePicker, type DatePickerLabels } from "@liquidify/react/date-picker"
import { useId } from "react"
import { calendarText } from "./calendar-text"
import "./layout.css"

const frenchDates = calendarText("fr-FR")
const frenchLabels: DatePickerLabels = {
  previousMonth: "Mois précédent",
  nextMonth: "Mois suivant",
  monthAndYear: "Mois et année",
  month: "Mois",
  year: "Année",
}

export default function CallerDateText() {
  const title = useId()
  return (
    <div data-doc-example="date-picker" lang="fr">
      <Heading as="h3" id={title}>Date du rendez-vous</Heading>
      <DatePicker
        aria-labelledby={title}
        defaultValue={new Date(2026, 10, 27)}
        firstDayOfWeek={1}
        formatters={frenchDates}
        labels={frenchLabels}
      />
    </div>
  )
}
