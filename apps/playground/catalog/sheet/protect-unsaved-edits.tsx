"use client"

import { Button, Sheet, Text, TextField } from "@liquidify/react"
import { useId, useState } from "react"
import "@liquidify/react/styles.css"

export default function PickupNote() {
  const titleId = useId()
  const fieldId = useId()
  const [saved, setSaved] = useState("Meet at the north entrance.")
  const [draft, setDraft] = useState(saved)
  const [open, setOpen] = useState(false)
  const dirty = draft !== saved

  return (
    <div style={{ display: "grid", justifyItems: "start", alignContent: "start", gap: "var(--lq-space-12)" }}>
      <Text as="p" variant="headline">
        Ticket pickup
      </Text>
      <Text as="p" role="status">
        {saved}
      </Text>
      <Button
        aria-label="Edit pickup note"
        variant="plain"
        onClick={() => {
          setDraft(saved)
          setOpen(true)
        }}
      >
        Edit pickup note
      </Button>
      <Sheet open={open} onOpenChange={setOpen} height="content" dismissible={!dirty} aria-labelledby={titleId}>
        <form
          style={{
            display: "grid",
            justifyItems: "start",
            alignContent: "start",
            gap: "var(--lq-space-12)",
            maxInlineSize: "36ch",
            gridTemplateColumns: "minmax(0, 1fr)",
            padding: "var(--lq-space-8) var(--lq-space-16)",
            textAlign: "start",
          }}
          onSubmit={(event) => {
            event.preventDefault()
            if (draft.trim()) {
              setSaved(draft.trim())
              setOpen(false)
            }
          }}
        >
          <Text as="h2" variant="title3" id={titleId}>
            Edit pickup note
          </Text>
          <label htmlFor={fieldId}>
            <Text>Pickup note</Text>
          </label>
          <TextField id={fieldId} value={draft} onChange={setDraft} />
          <Text as="p">Save your note or cancel to keep the previous one.</Text>
          <div style={{ display: "flex", gap: "var(--lq-space-8)", flexWrap: "wrap" }}>
            <Button aria-label="Cancel" variant="plain" type="button" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button aria-label="Save note" variant="plain" type="submit" disabled={!draft.trim()}>
              Save note
            </Button>
          </div>
        </form>
      </Sheet>
    </div>
  )
}
