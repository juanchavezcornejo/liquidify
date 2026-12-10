"use client"

import { ActionSheet } from "@liquidify/react/action-sheet"
import { Button } from "@liquidify/react/button"
import { Text } from "@liquidify/react/text"
import { useState } from "react"
import "@liquidify/react/styles.css"

export default function PrintCopies() {
  const [open, setOpen] = useState(false)
  const [copies, setCopies] = useState(1)
  const [queued, setQueued] = useState(0)
  const quantity = copies === 1 ? "1 copy" : `${copies} copies`

  return (
    <div style={{ display: "grid", justifyItems: "start", alignContent: "start", gap: "var(--lq-space-12)" }}>
      <ActionSheet
        aria-label="Print proof options"
        trigger={<Button aria-label="Print proof">Print proof</Button>}
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen)
          if (!nextOpen) setCopies(1)
        }}
        title="Print a proof"
        message={quantity}
        titleVisibility="visible"
        actions={[
          {
            id: "add",
            label: "Add one copy",
            disabled: copies >= 3,
            onClick: (event) => {
              event.preventDefault()
              setCopies((count) => count + 1)
            },
          },
          {
            id: "queue",
            label: `Queue ${quantity}`,
            onClick: () => {
              setQueued((count) => count + copies)
            },
          },
          { id: "cancel", label: "Cancel", role: "cancel" },
        ]}
      />
      <Text as="p" role="status">
        Proof copies in the local queue: {queued}
      </Text>
    </div>
  )
}
