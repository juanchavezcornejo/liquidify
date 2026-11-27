import { useState } from "react"
import { Button } from "@liquidify/react/button"
import { DatePicker } from "@liquidify/react/date-picker"
import "./layout.css"
export default function ControlledDate() {
  const [date, setDate] = useState(new Date(2026, 10, 27))
  const [saved, setSaved] = useState("")
  return <div data-doc-example="date-picker"><h3 id="delivery-date">Delivery date</h3><DatePicker aria-labelledby="delivery-date" value={date} onChange={setDate} /><p>Selected: {date.toLocaleDateString("en-US")}</p><div><Button aria-label="Confirm delivery date" onClick={() => setSaved(date.toLocaleDateString("en-US"))}>Confirm delivery date</Button></div><output aria-live="polite">{saved ? `Confirmed locally: ${saved}` : "Choose a date, then confirm it."}</output></div>
}
