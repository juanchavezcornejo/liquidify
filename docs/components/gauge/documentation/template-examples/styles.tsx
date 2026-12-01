import { Gauge, Text } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function GaugeStyles() {
  return (
    <div data-doc-example className="gauge-example-grid">
      <section>
        <Text weight="semibold">Storage used</Text>
        <Gauge variant="linearCapacity" label="68 GB used" aria-label="Storage used"
          value={68} min={0} max={100} currentValueLabel="68 of 100 gigabytes" tint="blue" />
      </section>
      <section>
        <Text weight="semibold">Battery level</Text>
        <Gauge variant="accessoryCircularCapacity" label="68%" aria-label="Battery level"
          value={68} min={0} max={100} currentValueLabel="68 percent" tint="green" />
      </section>
      <section>
        <Text weight="semibold">Room temperature</Text>
        <Gauge variant="accessoryLinear" label="Room temperature" value={21}
          min={10} max={30} currentValueLabel="21 °C" />
      </section>
      <section>
        <Text weight="semibold">Fan speed</Text>
        <Gauge variant="accessoryCircular" label="Fan speed" value={3}
          min={0} max={5} currentValueLabel="3" aria-valuetext="Level 3 of 5"
          minimumValueLabel="Off" maximumValueLabel="Max" />
      </section>
    </div>
  );
}
