import { DatePicker } from "@liquidify/react/date-picker"
import "./layout.css"
export default function BasicDate() {
  return <div data-doc-example="date-picker"><h3 id="appointment-date">Appointment date</h3><DatePicker aria-labelledby="appointment-date" defaultValue={new Date(2026, 10, 27)} /></div>
}
