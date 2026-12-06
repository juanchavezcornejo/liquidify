"use client"

import "@liquidify/react/styles.css"

import { Text, TextField } from "@liquidify/react"

import { useId } from "react"

export default function Appearances() {
  const fieldId = useId()
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-16)", gridTemplateColumns: "minmax(0, 1fr)" }}>
      {(["automatic", "plain", "rounded", "prominent"] as const).map((variant) => (
        <div key={variant} style={{ display: "grid", gap: "var(--lq-space-4)", minInlineSize: 0 }}>
          <label htmlFor={`${fieldId}-${variant}`}>
            <Text variant="subheadline" weight="medium">
              {variant}
            </Text>
          </label>
          <TextField id={`${fieldId}-${variant}`} variant={variant} defaultValue="Alex Morgan" />
        </div>
      ))}
    </div>
  )
}
