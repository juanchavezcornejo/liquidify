import { Gauge, Text } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function FormattedBattery() {
  return (
    <div data-doc-example className="gauge-example-stack gauge-example-scope">
      <Text weight="semibold">Backup battery</Text>
      <Gauge variant="accessoryLinear" label="Backup battery" aria-label="Backup battery"
        value={68} min={0} max={100}
        currentValueLabel={<span><strong>68</strong>%</span>}
        aria-valuetext="68 percent, about six hours remaining" />
    </div>
  );
}
