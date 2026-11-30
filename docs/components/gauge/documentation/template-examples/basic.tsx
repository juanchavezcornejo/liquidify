import { useState } from "react"
import { Gauge } from "@liquidify/react/gauge"
import "@liquidify/react/styles.css"
import "./examples.css"
export default function BatteryLevel() {
  const [level, setLevel] = useState(68)
  return <div data-doc-example className="gauge-example-stack gauge-example-scope">
    <Gauge aria-valuetext={String(level)} label="Battery level" value={level} min={0} max={100} currentValueLabel={`${level}%`} />
    <label>Simulated battery level
      <input type="range" min={0} max={100} value={level} onChange={event => setLevel(Number(event.target.value))} />
    </label>
    <p>The application supplies the reading. The gauge only displays it.</p>
  </div>
}
