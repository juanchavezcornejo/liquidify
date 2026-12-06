"use client"

import "@liquidify/react/styles.css"
import { LabeledContent } from "@liquidify/react/labeled-content"

export default function SoftwareVersion({ value = "2.4.0" }: { value?: string }) {
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
      <LabeledContent
        label="Version"
        value={value}
        valueProps={{ color: "primary" }}
        labelProps={{ weight: "semibold" }}
      />
    </div>
  )
}
