"use client"

import { Button, Form, Slider, Text } from "@liquidify/react"
import { useId, useState } from "react"
import "@liquidify/react/styles.css"

const initialBrightness = 50

export default function BrightnessForm() {
  const labelId = useId()
  const [brightness, setBrightness] = useState(initialBrightness)
  const [saved, setSaved] = useState<number | null>(null)
  return (
    <form
      aria-label="Display preferences"
      onReset={() => setBrightness(initialBrightness)}
      onSubmit={(event) => {
        event.preventDefault()
        setSaved(brightness)
      }}
    >
      <Form>
        <Form.Body>
          <div style={{ display: "grid", gap: "var(--lq-space-12)" }}>
            <Text as="p" id={labelId} variant="headline">
              Brightness
            </Text>
            <Slider
              aria-labelledby={labelId}
              aria-valuetext={`${brightness} percent`}
              min={0}
              max={100}
              step={5}
              value={brightness}
              onChange={setBrightness}
            />
            <Text as="p">Current brightness: {brightness}%</Text>
            <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "var(--lq-space-8)" }}>
              <Button aria-label="Reset" type="reset" variant="plain">
                Reset
              </Button>
              <Button aria-label="Save" type="submit" variant="bordered">
                Save
              </Button>
            </div>
            <Text as="p" role="status">
              {saved !== null ? `Saved brightness: ${saved}%` : ""}
            </Text>
          </div>
        </Form.Body>
      </Form>
    </form>
  )
}
