"use client"

import { GroupBox, LabeledContent, Text, Toggle } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

export default function MapPreferences() {
  const [bold, setBold] = useState(false)
  return (
    <GroupBox label="Map preferences">
      <div style={{ display: "grid", gap: "var(--lq-space-12)" }}>
        <LabeledContent label="Show guides">
          <Toggle aria-label="Show guides" defaultChecked />
        </LabeledContent>
        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "var(--lq-space-8)" }}>
          <Toggle variant="button" checked={bold} onChange={setBold}>
            Bold labels
          </Toggle>
          <Text>{bold ? "Bold" : "Regular"}</Text>
        </div>
        <Toggle variant="checkbox" defaultChecked>
          Include notes
        </Toggle>
      </div>
    </GroupBox>
  )
}
