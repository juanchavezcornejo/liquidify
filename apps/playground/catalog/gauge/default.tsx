"use client"

import { Gauge, Slider, Text } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

export default function BatteryLevel({
  variant = "linearCapacity",
}: {
  variant?: "linearCapacity" | "accessoryCircularCapacity" | "accessoryLinear" | "accessoryCircular"
} = {}) {
  const [level, setLevel] = useState(68)
  const percent = `${level}%`

  return (
    <div style={{ display: "grid", maxInlineSize: "26rem", gap: "var(--lq-space-16)" }}>
      <Gauge
        variant={variant}
        label={`Battery level · ${percent}`}
        aria-label="Battery level"
        value={level}
        min={0}
        max={100}
        currentValueLabel={percent}
      />
      <div style={{ display: "grid", gap: "var(--lq-space-8)" }}>
        <Text>Simulated battery level</Text>
        <Slider
          aria-label="Simulated battery level"
          aria-valuetext={percent}
          value={level}
          onChange={setLevel}
          min={0}
          max={100}
          step={1}
        />
      </div>
    </div>
  )
}
