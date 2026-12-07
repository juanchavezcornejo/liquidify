"use client"

import "@liquidify/react/styles.css"
import { Panel, Text, Toggle } from "@liquidify/react"
import { useState } from "react"

export default function App({ label = "Contact sheet captions" }: { label?: string }) {
  const [fileName, setFileName] = useState(true)
  const [captureTime, setCaptureTime] = useState(false)
  const caption = [fileName && "Tide pool.jpg", captureTime && "07:42"].filter(Boolean).join(" · ")

  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
      <Panel label={label} labelProps={{ color: "primary" }}>
        <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
          <Toggle variant="checkbox" checked={fileName} onChange={setFileName}>
            File name
          </Toggle>
          <Toggle variant="checkbox" checked={captureTime} onChange={setCaptureTime}>
            Capture time
          </Toggle>
        </div>
      </Panel>
      <Text as="p" variant="callout">
        Sample caption: {caption || "Hidden"}
      </Text>
    </div>
  )
}
