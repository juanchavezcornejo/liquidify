"use client"

import "@liquidify/react/styles.css"
import { BarLayout, Button, Text, TextField, Toggle } from "@liquidify/react"
import { useState } from "react"
export default function ProofTitle() {
  const [locked, setLocked] = useState(true)
  const [draft, setDraft] = useState("Harbor")
  const [saved, setSaved] = useState(draft)
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)" }}>
      <Toggle checked={locked} onChange={setLocked} aria-label="Lock editing">
        Lock editing
      </Toggle>
      <BarLayout
        role="group"
        aria-label="Edit proof"
        center={<TextField aria-label="Proof title" disabled={locked} value={draft} onChange={setDraft} />}
        end={
          <Button aria-label="Save proof title" disabled={locked} onClick={() => setSaved(draft)}>
            Save
          </Button>
        }
      />
      <Text role="status">Saved title: {saved}</Text>
    </div>
  )
}
