import { useState } from "react"
import { IncreaseContrast } from "@liquidify/glass"
import { Gauge } from "@liquidify/react/gauge"
import "@liquidify/react/styles.css"
import "./examples.css"
export default function ContrastPreference() {
  const [increased, setIncreased] = useState(false)
  return <div data-doc-example className="gauge-example-stack gauge-example-scope">
    <label><input type="checkbox" checked={increased} onChange={event => setIncreased(event.target.checked)} /> Increase contrast</label>
    <IncreaseContrast level={increased ? "on" : "auto"}>
      <Gauge aria-valuetext={"68%"} label="Storage used" value={.68} currentValueLabel="68%" tint="blue" labelProps={{ weight: "bold" }} />
    </IncreaseContrast>
  </div>
}
