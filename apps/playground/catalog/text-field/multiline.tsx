"use client"

import "@liquidify/react/styles.css"

import { Text, TextField } from "@liquidify/react"

import { useId } from "react"

export default function MultilineNotes() {
  const fieldId = useId()
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-4)", minInlineSize: 0 }}>
      <label htmlFor={fieldId}>
        <Text variant="subheadline" weight="medium">
          Project notes
        </Text>
      </label>
      <TextField
        id={fieldId}
        multiline
        minLines={2}
        maxLines={4}
        sizing="relative"
        defaultValue="Draft the introduction."
      />
    </div>
  )
}
