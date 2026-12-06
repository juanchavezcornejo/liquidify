"use client"

import "@liquidify/react/styles.css"

import { Banner, Button, Text } from "@liquidify/react"
import { useRef, useState } from "react"

export default function ArchiveNotice() {
  const [archived, setArchived] = useState(false)
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const action = archived ? "Restore field notes" : "Archive field notes"
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-16)", gridTemplateColumns: "minmax(0, 1fr)" }}>
      <Text as="p">Field notes · {archived ? "Archived" : "Current files"}</Text>
      <div>
        <Button
          aria-label={action}
          ref={trigger}
          onClick={() => {
            setArchived(!archived)
            setOpen(!archived)
          }}
        >
          {action}
        </Button>
      </div>
      <Banner
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) trigger.current?.focus()
        }}
        title="Field notes archived"
        message="You can restore this file at any time."
        status="success"
        dismissible
        dismissLabel="Dismiss archive notice"
        actions={[{ id: "undo", label: "Undo archive", closesOnClick: true, onClick: () => setArchived(false) }]}
      />
    </div>
  )
}
