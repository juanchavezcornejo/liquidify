"use client"

import { Button, Text } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

const deleteRole = "destructive"
const cancelRole = "cancel"

export default function DraftActions() {
  const [result, setResult] = useState<"pending" | "kept" | "deleted">("pending")
  const deleted = result === "deleted"
  return (
    <section aria-label="Draft actions" style={{ display: "grid", justifyItems: "start", gap: "var(--lq-space-12)" }}>
      <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "var(--lq-space-8)" }}>
        <Button
          variant="bordered"
          role={deleteRole}
          disabled={deleted}
          aria-label="Delete draft"
          onClick={() => setResult("deleted")}
        >
          Delete draft
        </Button>
        <Button
          variant="bordered"
          role={cancelRole}
          disabled={deleted}
          aria-label="Keep draft"
          onClick={() => setResult("kept")}
        >
          Keep draft
        </Button>
        {deleted && (
          <Button variant="plain" aria-label="Undo deletion" onClick={() => setResult("kept")}>
            Undo deletion
          </Button>
        )}
      </div>
      <Text as="p" role="status">
        {result === "pending" ? "Draft available." : deleted ? "Draft deleted." : "Draft kept."}
      </Text>
    </section>
  )
}
