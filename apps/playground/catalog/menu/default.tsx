"use client"
import { Menu, Text } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"
export default function Example({ label = "Project actions" }: { label?: string } = {}) {
  const [copies, setCopies] = useState(0)
  const [pinned, setPinned] = useState(false)
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
      <div style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
        <Menu
          style="button"
          label={label}
          items={[
            {
              kind: "item",
              id: "duplicate",
              label: "Duplicate project",
              onClick: () => setCopies((count) => count + 1),
            },
            {
              kind: "item",
              id: "pin",
              label: pinned ? "Unpin project" : "Pin project",
              onClick: () => setPinned((current) => !current),
            },
          ]}
        />
      </div>
      <Text as="p" role="status">
        {copies} project {copies === 1 ? "copy" : "copies"}. {pinned ? "Pinned." : "Unpinned."}
      </Text>
    </div>
  )
}
