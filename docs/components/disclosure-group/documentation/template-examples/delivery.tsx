import { Text } from "@liquidify/react/text"
import { useId, useState } from "react"
import { Button } from "@liquidify/react/button"
import { DisclosureGroup } from "@liquidify/react/disclosure-group"
import { TextField } from "@liquidify/react/text-field"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"

export default function DeliveryNote() {
  const fieldId = useId()
  const [expanded, setExpanded] = useState(false)
  const [note, setNote] = useState("")

  return (
    <div className="disclosure-example" data-doc-example>
      <DisclosureGroup label="Delivery note" expanded={expanded} onExpandedChange={setExpanded}>
        <div className="disclosure-editor">
          <label htmlFor={fieldId}><Text variant="inherit" color="inherit">Instructions for the courier</Text></label>
          <TextField id={fieldId} value={note} onChange={setNote} />
          <Button type="button" aria-label="Done editing" variant="bordered" onClick={() => setExpanded(false)}>
            Done editing
          </Button>
        </div>
      </DisclosureGroup>
    </div>
  )
}
