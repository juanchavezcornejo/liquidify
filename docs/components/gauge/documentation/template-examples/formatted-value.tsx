import { useState } from "react";
import { Gauge, SegmentedControl, Text } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./examples.css";

const readings = [
  { charge: 0, remaining: "no reserve remaining" },
  { charge: 68, remaining: "about six hours remaining" },
  { charge: 100, remaining: "about nine hours remaining" },
];

export default function FormattedBattery() {
  const [reading, setReading] = useState(readings[1]!);
  const { charge, remaining } = reading;
  const valueText = `${charge} percent, ${remaining}`;

  return (
    <div data-doc-example className="gauge-example-stack gauge-example-scope">
      <Text weight="semibold">Simulated battery reading</Text>
      <SegmentedControl aria-label="Simulated battery reading" value={String(charge)}
        onChange={value => {
          const next = readings.find(option => String(option.charge) === value);
          if (next) setReading(next);
        }}>
        {readings.map(reading => (
          <SegmentedControl.Item key={reading.charge} value={String(reading.charge)}>
            {reading.charge}%
          </SegmentedControl.Item>
        ))}
      </SegmentedControl>
      <Gauge
        variant="linearCapacity" label={`Backup battery · ${charge}%`} aria-label="Backup battery capacity"
        value={charge} min={0} max={100} currentValueLabel={valueText}
      />
      <section>
        <Text weight="semibold">Backup battery reading</Text>
        <Gauge
          variant="accessoryLinear" label="Backup battery" aria-label="Backup battery reading"
          value={charge} min={0} max={100}
          currentValueLabel={<Text variant="inherit" color="inherit"><Text as="strong" variant="inherit" color="inherit" weight="bold">{charge}</Text>%</Text>}
          aria-valuetext={valueText}
        />
      </section>
      <Text as="p">Estimated reserve: {remaining}.</Text>
    </div>
  );
}
