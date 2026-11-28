import { Gauge } from "@liquidify/react/gauge"
import "@liquidify/react/styles.css"
import "./examples.css"
export default function FormattedBattery() {
  return <div data-doc-example className="gauge-example-stack gauge-example-scope">
    <Gauge variant="accessoryLinear" label="Battery" value={68} min={0} max={100}
      currentValueLabel={<span><strong>68</strong>%</span>}
      aria-valuetext="68 percent, about six hours remaining" />
    <p>The rich visible value has a separate accessible description with units and remaining time.</p>
  </div>
}
