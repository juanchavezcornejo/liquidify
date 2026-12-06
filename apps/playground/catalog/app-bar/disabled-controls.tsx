"use client"

import "@liquidify/react/styles.css"

import { AppBar, Button, TextField } from "@liquidify/react"
import { useState } from "react"

export default function ReviewControls() {
  const [locked, setLocked] = useState(true)
  const action = locked ? "Unlock editing" : "Lock editing"
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-16)", gridTemplateColumns: "minmax(0, 1fr)" }}>
      <div>
        <Button aria-label={action} onClick={() => setLocked(!locked)}>
          {action}
        </Button>
      </div>
      <div style={{ position: "relative", minBlockSize: "10rem" }}>
        <AppBar
          placement="top"
          style={{ insetInline: 0, insetBlockStart: 0 }}
          aria-label="Review tools"
          slots={{
            center: <TextField aria-label="Review title" disabled={locked} defaultValue="Field guide" />,
          }}
        />
      </div>
    </div>
  )
}
