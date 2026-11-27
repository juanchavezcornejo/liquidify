import { DatePicker } from "@liquidify/react/date-picker"
import "./layout.css"
export default function NarrowDate() {
  return <div data-doc-example="date-picker"><h3 id="departure-date">Departure date</h3><p>The calendar adapts to this narrow container. At smaller widths, scroll stays inside the card.</p><div className="date-picker-example-narrow"><DatePicker aria-labelledby="departure-date" defaultValue={new Date(2026, 10, 27)} /></div></div>
}
