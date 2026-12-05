"use client"

import { Text } from "@liquidify/react/text"
import { Button, Toggle } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function ExportForm() {
  const [notes, setNotes] = useState(true)
  const [result, setResult] = useState("")

  return (
    <form
      data-doc-example
      className="toggle-example"
      aria-label="Export preferences"
      onSubmit={event => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        setResult(data.get("notes") === "yes" ? "Export includes notes." : "Export omits notes.")
      }}
      onReset={() => {
        setNotes(true)
        setResult("")
      }}
    >
      <div>
        <Toggle variant="checkbox" checked={notes} onChange={setNotes}>Include notes</Toggle>
        <input type="hidden" name="notes" value={notes ? "yes" : "no"} />
      </div>
      <div>
        <Toggle variant="checkbox" disabled>Include audio</Toggle>
        <Text as="p">Audio is unavailable for printed maps.</Text>
      </div>
      <div className="toggle-actions">
        <Button variant="plain" type="submit" aria-label="Apply">Apply</Button>
        <Button variant="plain" type="reset" aria-label="Reset">Reset</Button>
      </div>
      <Text as="p" role="status">{result}</Text>
    </form>
  )
}
