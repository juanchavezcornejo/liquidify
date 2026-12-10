"use client"

import "@liquidify/react/styles.css"

import { Text, TextField } from "@liquidify/react"
import { useId, useState } from "react"

export default function ControlledName() {
  const [name, setName] = useState("Alex Morgan")
  const fieldId = useId()
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-16)", gridTemplateColumns: "minmax(0, 1fr)" }}>
      <div style={{ display: "grid", gap: "var(--lq-space-4)", minInlineSize: 0 }}>
        <label htmlFor={fieldId}>
          <Text variant="subheadline" weight="medium">
            Display name
          </Text>
        </label>
        <TextField id={fieldId} value={name} onChange={setName} />
      </div>
      <Text as="p">Profile preview: {name || "Unnamed"}</Text>
    </div>
  )
}
