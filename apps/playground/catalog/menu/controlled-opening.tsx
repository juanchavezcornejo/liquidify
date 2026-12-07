"use client"
import { Button, Menu, Text } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"
export default function Example() {
  const [open, setOpen] = useState(false)
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--lq-space-8)" }}>
        <div style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
          <Menu
            style="button"
            label="Controlled commands"
            open={open}
            onOpenChange={setOpen}
            items={[{ kind: "item", id: "done", label: "Done" }]}
          />
        </div>
        <Button type="button" variant="bordered" aria-label="Show commands" onClick={() => setOpen(true)}>
          Show commands
        </Button>
      </div>
      <Text as="p" role="status">
        {open ? "Commands are open." : "Commands are closed."}
      </Text>
    </div>
  )
}
