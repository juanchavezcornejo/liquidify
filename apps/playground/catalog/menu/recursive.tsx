"use client"
import { Dialog, Menu, Text } from "@liquidify/react"
import { useRef, useState } from "react"
import "@liquidify/react/styles.css"
export default function Example() {
  const [result, setResult] = useState("Choose a related command.")
  const [confirming, setConfirming] = useState(false)
  const [archived, setArchived] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
      <div style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
        <Menu
          style="button"
          label="Project actions"
          ref={trigger}
          items={[
            {
              kind: "section",
              id: "organize",
              label: "Organize",
              items: [
                {
                  kind: "item",
                  id: "duplicate",
                  label: "Duplicate project",
                  onClick: () => setResult("Project duplicated."),
                },
                { kind: "item", id: "move", label: "Move project", disabled: true },
              ],
            },
            {
              kind: "submenu",
              id: "export",
              label: "Export",
              items: [
                { kind: "item", id: "pdf", label: "Export PDF", onClick: () => setResult("PDF export requested.") },
                { kind: "item", id: "text", label: "Export text", onClick: () => setResult("Text export requested.") },
              ],
            },
            {
              kind: "section",
              id: "danger",
              items: [
                {
                  kind: "item",
                  id: "archive",
                  label: "Archive project…",
                  role: "destructive",
                  disabled: archived,
                  onClick: () => setConfirming(true),
                },
              ],
            },
          ]}
        />
      </div>
      <div style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
        <Text as="p" role="status">
          {result}
        </Text>
      </div>
      <Dialog
        size="small"
        title="Archive project?"
        description="This example will mark the project as archived."
        descriptionProps={{ color: "primary" }}
        open={confirming}
        onOpenChange={(next) => {
          setConfirming(next)
          if (!next) requestAnimationFrame(() => trigger.current?.focus())
        }}
        actions={[
          { id: "cancel", role: "cancel", label: "Cancel" },
          {
            id: "confirm",
            role: "destructive",
            label: "Archive project",
            onClick: () => {
              setArchived(true)
              setResult("Project archived.")
            },
          },
        ]}
      />
    </div>
  )
}
