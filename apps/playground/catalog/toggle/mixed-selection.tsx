"use client"

import { GroupBox, Toggle } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

const layers = ["Paths", "Landmarks", "Contours"]

export default function MapLayers() {
  const [selected, setSelected] = useState([true, false, true])
  const all = selected.every(Boolean)
  const mixed = !all && selected.some(Boolean)

  return (
    <GroupBox label="Map layers">
      <div style={{ display: "grid", justifyItems: "start", gap: "var(--lq-space-12)" }}>
        <Toggle
          variant="checkbox"
          checked={all}
          indeterminate={mixed}
          onChange={(next) => setSelected(layers.map(() => next))}
        >
          All layers
        </Toggle>
        {layers.map((layer, index) => (
          <Toggle
            key={layer}
            variant="checkbox"
            checked={selected[index]}
            onChange={(next) => setSelected((current) => current.map((value, i) => (i === index ? next : value)))}
          >
            {layer}
          </Toggle>
        ))}
      </div>
    </GroupBox>
  )
}
