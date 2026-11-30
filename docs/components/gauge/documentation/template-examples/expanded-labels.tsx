import { Gauge } from "@liquidify/react/gauge"
import "@liquidify/react/styles.css"
import "./examples.css"
export default function ExpandedLabels() {
  return <div data-doc-example className="gauge-example-grid">
    <section lang="de"><Gauge aria-valuetext={"68%"} variant="accessoryCircularCapacity" label="Verbleibende Speicherkapazität" value={.68} currentValueLabel="68%" /></section>
    <section><Gauge aria-valuetext={"68%"} variant="accessoryCircular" label="Available capacity" value={68} max={100} currentValueLabel="68%" minimumValueLabel="Minimum available capacity" maximumValueLabel="Maximum available capacity" /></section>
    <section dir="rtl" lang="ar"><Gauge aria-valuetext={"٦٨٪"} label="مستوى البطارية" value={68} max={100} currentValueLabel="٦٨٪" /></section>
  </div>
}
