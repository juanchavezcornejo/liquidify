"use client";

import { useState } from "react";
import { Gauge, Slider, Text } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function BatteryLevel() {
  const [level, setLevel] = useState(68);
  const percent = `${level}%`;

  return (
    <div data-doc-example className="gauge-example-stack gauge-example-scope">
      <Gauge
        label={`Battery level · ${percent}`}
        aria-label="Battery level"
        value={level}
        min={0}
        max={100}
        currentValueLabel={percent}
      />
      <div className="gauge-example-field">
        <Text>Simulated battery level</Text>
        <Slider aria-label="Simulated battery level" aria-valuetext={percent}
          value={level} onChange={setLevel} min={0} max={100} step={1} />
      </div>
    </div>
  );
}
