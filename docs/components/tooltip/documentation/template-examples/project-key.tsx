"use client"

import { Button } from "@liquidify/react/button"
import { TextField } from "@liquidify/react/text-field"
import { Tooltip } from "@liquidify/react/tooltip"
import { useId, useRef, useState } from "react"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function ProjectKey() {
  const fieldId = useId()
  const hintId = useId()
  const field = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)

  function explain() {
    field.current?.focus()
    setOpen(true)
  }

  return (
    <div data-doc-example data-preview="overlay" className="tooltip-example">
      <label className="tooltip-field-label" htmlFor={fieldId}>Project key</label>
      <Tooltip
        label="Appears in links to this project"
        placement="top"
        align="start"
        open={open}
        onOpenChange={setOpen}
        trigger={<TextField id={fieldId} ref={field} aria-describedby={hintId} defaultValue="field-notes" />}
      />
      <p id={hintId}>Use lowercase letters and hyphens.</p>
      <Button aria-label="Explain project key" variant="plain" onClick={explain}>Explain project key</Button>
    </div>
  )
}
