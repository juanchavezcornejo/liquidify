import { useId, useState } from "react"
import { Picker } from "@liquidify/react/picker"
import "./layout.css"
const items = [{ value: "standard", label: "Standard" }, { value: "priority", label: "Priority (unavailable)", disabled: true }, { value: "express", label: "Express" }]
export default function DisabledPicker() {
  const heading = useId()
  const [enabled, setEnabled] = useState(true)
  const [value, setValue] = useState("standard")
  const [requests, setRequests] = useState(0)
  return <div data-doc-example="picker">
    <h3 id={heading}>Delivery service</h3>
    <label><input type="checkbox" checked={enabled} onChange={event => setEnabled(event.target.checked)} /> Selection available</label>
    <div className="picker-example-wheel"><Picker variant="wheel" aria-labelledby={heading} disabled={!enabled} items={items} value={value} onChange={next => { setValue(next); setRequests(count => count + 1) }} /></div>
    <p>Accepted service: {value}. Selection requests: {requests}.</p>
  </div>
}
