"use client"
import { Button, Text, TextEditor } from "@liquidify/react"
import { useId, useState } from "react"
import "@liquidify/react/styles.css"

const initialNotes = "Bring the latest prototype to the review."

export default function Example({ readOnly = false }: { readOnly?: boolean } = {}) {
  const id = useId()
  const [notes, setNotes] = useState(initialNotes)

  return (
    <form style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }} onReset={() => setNotes(initialNotes)}>
      <div style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
        <Text id={id}>Review notes</Text>
        <TextEditor
          readOnly={readOnly}
          aria-labelledby={id}
          value={notes}
          onChange={setNotes}
          minLines={3}
          maxLines={6}
        />
      </div>
      <Text as="p">Draft preview: {notes || "No notes entered"}</Text>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--lq-space-8)" }}>
        <Button variant="plain" type="reset" aria-label="Restore review notes">
          Restore review notes
        </Button>
      </div>
    </form>
  )
}
