import { DatePicker, type DatePickerFormatters } from "@liquidify/react/date-picker"
import "./layout.css"
const months = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
const shortDays = ["dim", "lun", "mar", "mer", "jeu", "ven", "sam"]
const longDays = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"]
const fullDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "full" })
const formatters: DatePickerFormatters = {
  monthYearLabel: (year, month) => `${months[month]} ${year}`,
  monthName: (month) => months[month]!,
  weekdayAbbr: (weekday) => shortDays[weekday]!,
  weekdayLong: (weekday) => longDays[weekday]!,
  dayLabel: (date) => String(date.getDate()),
  yearLabel: (year) => String(year),
  fullDateLabel: (date) => fullDate.format(date),
}
export default function CallerDateText() {
  return <div data-doc-example="date-picker" lang="fr"><h3 id="date-du-rendez-vous">Date du rendez-vous</h3><DatePicker aria-labelledby="date-du-rendez-vous" defaultValue={new Date(2026, 10, 27)} locale="fr-FR" firstDayOfWeek={1} formatters={formatters} labels={{ previousMonth: "Mois précédent", nextMonth: "Mois suivant", monthAndYear: "Mois et année", month: "Mois", year: "Année" }} /></div>
}
