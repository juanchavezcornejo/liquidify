"use client"
import { Button, ContextMenu, Heading, Text } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"
export default function Example() {
  const [archived, setArchived] = useState(false)
  const [open, setOpen] = useState(false)
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
      <ContextMenu
        open={open}
        onOpenChange={setOpen}
        aria-label="Document actions"
        items={[
          {
            id: "archive",
            label: archived ? "Restore document" : "Archive document",
            onClick: () => setArchived((value) => !value),
          },
          { id: "done", label: "Done" },
        ]}
      >
        <article style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
          <Heading as="h2">Travel notes</Heading>
          <Text as="p">{archived ? "Archived" : "In your documents"}</Text>
        </article>
      </ContextMenu>
      <Button variant="plain" type="button" aria-label="Show document actions" onClick={() => setOpen(true)}>
        Show document actions
      </Button>
      <Text as="p" role="status">
        {open ? "Actions open" : "Actions closed"}
      </Text>
    </div>
  )
}
