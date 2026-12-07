"use client"

import "@liquidify/react/styles.css"
import { GroupBox, LabeledContent } from "@liquidify/react"

export default function App({ label = "Backup schedule" }: { label?: string }) {
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
      <GroupBox label={label} labelProps={{ color: "primary" }}>
        <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
          <LabeledContent label="Frequency" value="Daily" valueProps={{ color: "primary" }} />
          <LabeledContent label="Time" value="03:00 UTC" valueProps={{ color: "primary" }} />
        </div>
      </GroupBox>
    </div>
  )
}
