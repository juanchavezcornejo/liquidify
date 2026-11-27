import { useState } from "react"
import { DatePicker } from "@liquidify/react/date-picker"
import "./layout.css"
export default function BoundedDate() {
  const [date, setDate] = useState(new Date(2026, 10, 27))
  return <div data-doc-example="date-picker"><h3 id="visit-date">Visit date</h3><p>Choose November 25–30, 2026.</p><DatePicker aria-labelledby="visit-date" value={date} onChange={setDate} min={new Date(2026, 10, 25, 12)} max={new Date(2026, 10, 30, 18)} /><output>Visit: {date.toLocaleDateString("en-US")}</output></div>
}
