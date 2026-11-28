import { useEffect, useId, useRef, useState } from "react"
import { Picker } from "@liquidify/react/picker"
import "./layout.css"
const items = [{ value: "morning", label: "Morning" }, { value: "afternoon", label: "Afternoon" }, { value: "evening", label: "Evening" }]
export default function PickerOwnership() {
  const heading = useId()
  const [value, setValue] = useState("afternoon")
  const [requested, setRequested] = useState("")
  const [policy, setPolicy] = useState("accept")
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  return <div data-doc-example="picker">
    <h3 id={heading}>Delivery window</h3>
    <label className="picker-example-policy">Apply a requested selection
      <select value={policy} onChange={event => { clearTimeout(timer.current); setPolicy(event.target.value) }}>
        <option value="accept">Immediately</option>
        <option value="keep">Keep the current value</option>
        <option value="delay">After a short delay</option>
      </select>
    </label>
    <div className="picker-example-ownership">
      <div className="picker-example-wheel"><Picker variant="wheel" aria-labelledby={heading} items={items} value={value} onChange={next => {
        clearTimeout(timer.current)
        setRequested(next)
        if (policy === "accept") setValue(next)
        else if (policy === "delay") timer.current = setTimeout(() => setValue(next), 700)
      }} /></div>
      <div className="picker-example-key">
        <p><strong>Center band</strong><br />Shows the value accepted by the application.</p>
        <p><strong>Neighbor rows</strong><br />Scroll or use the arrow keys to request a different value.</p>
        <p>Accepted: {value}<br />Last request: {requested || "none"}</p>
      </div>
    </div>
  </div>
}
