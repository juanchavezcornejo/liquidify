"use client"

import { Button, Form, Text, Toggle } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

export default function ExportPreferences() {
  const [notes, setNotes] = useState(true)
  const [result, setResult] = useState("")

  return (
    <form
      aria-label="Export preferences"
      onSubmit={(event) => {
        event.preventDefault()
        setResult(notes ? "Export includes notes." : "Export omits notes.")
      }}
      onReset={() => {
        setNotes(true)
        setResult("")
      }}
    >
      <Form>
        <Form.Body>
          <div style={{ display: "grid", justifyItems: "start", gap: "var(--lq-space-12)" }}>
            <Toggle variant="checkbox" checked={notes} onChange={setNotes}>
              Include notes
            </Toggle>
            <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "var(--lq-space-8)" }}>
              <Button variant="bordered" type="submit" aria-label="Apply">
                Apply
              </Button>
              <Button variant="plain" type="reset" aria-label="Reset">
                Reset
              </Button>
            </div>
            <Text as="p" role="status">
              {result}
            </Text>
          </div>
        </Form.Body>
      </Form>
    </form>
  )
}
