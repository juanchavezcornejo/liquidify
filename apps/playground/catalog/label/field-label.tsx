"use client"

import "@liquidify/react/styles.css"
import { Label } from "@liquidify/react/label"
import { TextField } from "@liquidify/react/text-field"
import { useId } from "react"

export default function CollectionName() {
  const fieldId = useId()

  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
      <div id={fieldId}>
        <Label title="Collection name" variant="titleOnly" labelProps={{ weight: "semibold" }} />
      </div>
      <TextField aria-labelledby={fieldId} name="collectionName" defaultValue="Weekend reading" />
    </div>
  )
}
