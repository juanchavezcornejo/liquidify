import { Gauge } from "@liquidify/react/gauge"
import "@liquidify/react/styles.css"
import "./examples.css"
export default function GaugeStyles() {
  return <div data-doc-example className="gauge-example-grid">
    <section><p><code>linearCapacity</code></p><Gauge aria-valuetext={"68%"} label="Storage used" value={.68} currentValueLabel="68%" tint="blue" /></section>
    <section><p><code>accessoryCircularCapacity</code></p><Gauge aria-valuetext={"68%"} variant="accessoryCircularCapacity" label="CPU" value={.68} currentValueLabel="68%" tint="green" /></section>
    <section><p><code>accessoryLinear</code></p><Gauge aria-valuetext={"68%"} variant="accessoryLinear" label="Load" value={.68} currentValueLabel="68%" /></section>
    <section><p><code>accessoryCircular</code></p><Gauge aria-valuetext={"120 BPM"} variant="accessoryCircular" label="Heart rate" value={120} max={220} currentValueLabel="120 BPM" minimumValueLabel="0" maximumValueLabel="220" /></section>
  </div>
}
