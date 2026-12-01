"use client";

import { useState } from "react";
import { IncreaseContrast } from "@liquidify/glass";
import { Gauge, LabeledContent, Toggle } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function ContrastPreference() {
  const [increased, setIncreased] = useState(false);

  return (
    <div data-doc-example className="gauge-example-stack gauge-example-scope">
      <LabeledContent label="Increase contrast">
        <Toggle aria-label="Increase contrast" checked={increased} onChange={setIncreased} />
      </LabeledContent>
      <IncreaseContrast level={increased ? "on" : "auto"}>
        <Gauge label="Storage used · 68 GB" aria-label="Storage used" value={68}
          min={0} max={100} aria-valuetext="68 of 100 gigabytes used"
          tint="blue" labelProps={{ weight: "bold" }} />
      </IncreaseContrast>
    </div>
  );
}
