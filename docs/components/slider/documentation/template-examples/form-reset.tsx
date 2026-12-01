import { useId, useState } from "react"
import { Button, Slider, Text } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"

const initialBrightness = 50

export default function BrightnessForm() {
  const labelId = useId()
  const [brightness, setBrightness] = useState(initialBrightness)
  const [saved, setSaved] = useState<string | null>(null)

  return (
    <form
      data-doc-example="brightness-form"
      className="slider-example"
      onReset={() => setBrightness(initialBrightness)}
      onSubmit={(event) => {
        event.preventDefault()
        const value = new FormData(event.currentTarget).get("brightness")
        if (typeof value === "string") setSaved(value)
      }}
    >
      <div className="slider-readout">
        <Text id={labelId} variant="headline">Brightness</Text>
        <Text>{brightness}%</Text>
      </div>
      <Slider
        aria-labelledby={labelId}
        aria-valuetext={`${brightness} percent`}
        min={0}
        max={100}
        step={5}
        value={brightness}
        onChange={setBrightness}
      />
      <input type="hidden" name="brightness" value={brightness} />
      <div className="brightness-actions">
        <Button aria-label="Reset" type="reset" variant="plain">Reset</Button>
        <Button aria-label="Save" type="submit" variant="plain">Save</Button>
      </div>
      <output aria-live="polite">{saved === null ? "" : `Saved brightness: ${saved}%`}</output>
    </form>
  )
}
