"use client"

import "@liquidify/react/styles.css"

import { Text, TextField, type TextFieldVariant } from "@liquidify/react"

import { useId } from "react"

export default function DisplayName({
  variant = "rounded",
  readOnly = false,
}: {
  variant?: TextFieldVariant
  readOnly?: boolean
}) {
  const fieldId = useId()
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-4)", minInlineSize: 0 }}>
      <label htmlFor={fieldId}>
        <Text variant="subheadline" weight="medium">
          Display name
        </Text>
      </label>
      <TextField id={fieldId} variant={variant} readOnly={readOnly} defaultValue="Alex Morgan" />
    </div>
  )
}
