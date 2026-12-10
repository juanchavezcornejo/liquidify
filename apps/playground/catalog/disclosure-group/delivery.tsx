"use client"

import "@liquidify/react/styles.css"
import { Button } from "@liquidify/react/button"
import { DisclosureGroup } from "@liquidify/react/disclosure-group"
import { Text } from "@liquidify/react/text"
import { TextField } from "@liquidify/react/text-field"
import { useId, useState } from "react"

export default function DeliveryNote() {
  const fieldId = useId()
  const [expanded, setExpanded] = useState(false)
  const [note, setNote] = useState("")

  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
      <DisclosureGroup label="Delivery note" expanded={expanded} onExpandedChange={setExpanded}>
        <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
          <Text id={fieldId}>Instructions for the courier</Text>
          <TextField aria-labelledby={fieldId} value={note} onChange={setNote} />
          <Button type="button" aria-label="Done editing" variant="bordered" onClick={() => setExpanded(false)}>
            Done editing
          </Button>
        </div>
      </DisclosureGroup>
    </div>
  )
}
