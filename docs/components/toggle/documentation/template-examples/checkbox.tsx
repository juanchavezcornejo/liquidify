"use client"

import { Toggle } from "@liquidify/react/toggle"
import { useState } from "react"
import "@liquidify/react/styles.css"
import "./layout.css"

const layers = ["Paths", "Landmarks", "Contours"]

export default function MapLayers() {
  const [selected, setSelected] = useState([true, false, true])
  const all = selected.every(Boolean)
  const mixed = !all && selected.some(Boolean)

  return (
    <fieldset data-doc-example className="toggle-example toggle-layers">
      <legend>Map export</legend>
      <Toggle
        variant="checkbox"
        checked={all}
        indeterminate={mixed}
        onChange={next => setSelected(layers.map(() => next))}
      >
        All layers
      </Toggle>
      <div className="toggle-children">
        {layers.map((layer, index) => (
          <Toggle
            key={layer}
            variant="checkbox"
            checked={selected[index]}
            onChange={next => setSelected(current =>
              current.map((value, i) => i === index ? next : value)
            )}
          >
            {layer}
          </Toggle>
        ))}
      </div>
    </fieldset>
  )
}
