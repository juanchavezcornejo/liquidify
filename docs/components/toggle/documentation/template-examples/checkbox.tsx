"use client"

import { Text } from "@liquidify/react/text"
import { Button, Toggle } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"
import "./layout.css"

const layers = ["Paths", "Landmarks", "Contours"]

const initialSelection = [true, false, true]

export default function MapLayers() {
  const [selected, setSelected] = useState(initialSelection)
  const [savedLayers, setSavedLayers] = useState<string[] | null>(null)
  const all = selected.every(Boolean)
  const mixed = !all && selected.some(Boolean)

  return (
    <form
      data-doc-example
      className="toggle-example"
      onSubmit={event => {
        event.preventDefault()
        setSavedLayers(layers.filter((_, index) => selected[index]))
      }}
      onReset={() => setSelected(initialSelection)}
    >
      <fieldset className="toggle-example toggle-layers">
        <legend><Text variant="inherit" color="inherit">Map export</Text></legend>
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
      <div className="toggle-actions">
        <Button type="submit" variant="plain" aria-label="Apply layers">Apply layers</Button>
        <Button type="reset" variant="plain" aria-label="Reset layers">Reset layers</Button>
      </div>
      <Text as="p" role="status">
        {savedLayers === null ? "No export applied yet." : `Applied layers: ${savedLayers.join(", ") || "None"}.`}
      </Text>
    </form>
  )
}
