"use client"

import "@liquidify/react/styles.css"

import { Text, TextField } from "@liquidify/react"
import { useId, useState } from "react"

export default function SearchNotes() {
  const [query, setQuery] = useState("Field guide")
  const [submitted, setSubmitted] = useState("")
  const fieldId = useId()
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-16)", gridTemplateColumns: "minmax(0, 1fr)" }}>
      <div style={{ display: "grid", gap: "var(--lq-space-4)", minInlineSize: 0 }}>
        <label htmlFor={fieldId}>
          <Text variant="subheadline" weight="medium">
            Search notes
          </Text>
        </label>
        <TextField
          id={fieldId}
          type="search"
          clearable
          clearLabel="Clear search"
          value={query}
          onChange={setQuery}
          onSubmit={setSubmitted}
        />
      </div>
      <Text as="p" role="status">
        {submitted ? `Last search: ${submitted}` : "No search submitted"}
      </Text>
    </div>
  )
}
