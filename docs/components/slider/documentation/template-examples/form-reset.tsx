import { useId, useState } from "react"
import { Button, Slider, Text, Toggle } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"
import "./form-reset.css"

const initialBrightness = 50

export default function BrightnessForm() {
  const labelId = useId()
  const [brightness, setBrightness] = useState(initialBrightness)
  const [rightToLeft, setRightToLeft] = useState(false)
  const [pointerEditing, setPointerEditing] = useState<boolean | null>(null)
  const [saved, setSaved] = useState<string | null>(null)

  return (
    <form
      data-doc-example="brightness-form"
      className="slider-example"
      onReset={() => {
        setBrightness(initialBrightness)
        setPointerEditing(null)
        setRightToLeft(false)
      }}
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
      <Toggle variant="checkbox" checked={rightToLeft} onChange={setRightToLeft}>Right-to-left track</Toggle>
      <div className="brightness-track" dir={rightToLeft ? "rtl" : "ltr"}>
        <Slider
          aria-labelledby={labelId}
          aria-valuetext={`${brightness} percent`}
          min={0}
          max={100}
          step={5}
          value={brightness}
          onChange={setBrightness}
          onEditingChanged={setPointerEditing}
        />
      </div>
      <Text as="p">
        {pointerEditing === null ? "No pointer adjustment yet." : pointerEditing ? "Adjusting with the pointer." : "Pointer adjustment ended."}
      </Text>
      <input type="hidden" name="brightness" value={brightness} />
      <div className="brightness-actions">
        <Button aria-label="Reset" type="reset" variant="plain">Reset</Button>
        <Button aria-label="Save" type="submit" variant="plain">Save</Button>
      </div>
      <output aria-live="polite"><Text variant="inherit" color="inherit">{saved === null ? "No brightness saved yet." : `Saved brightness: ${saved}%`}</Text></output>
    </form>
  )
}
