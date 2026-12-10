import { useId, useState } from "react"
import { Button, Sheet, Text, TextField } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function PickupNote() {
  const titleId = useId()
  const fieldId = useId()
  const [saved, setSaved] = useState("Meet at the north entrance.")
  const [draft, setDraft] = useState(saved)
  const [open, setOpen] = useState(false)
  const dirty = draft !== saved

  return (
    <div className="sheet-example" data-doc-example="sheet" data-preview="overlay">
      <Text as="p" variant="headline">Ticket pickup</Text>
      <Text as="p" role="status">{saved}</Text>
      <Button aria-label="Edit pickup note" variant="plain" onClick={() => {
        setDraft(saved)
        setOpen(true)
      }}>Edit pickup note</Button>
      <Sheet open={open} onOpenChange={setOpen} height="content" dismissible={!dirty} aria-labelledby={titleId}>
        <form className="sheet-detail" onSubmit={event => {
          event.preventDefault()
          if (draft.trim()) {
            setSaved(draft.trim())
            setOpen(false)
          }
        }}>
          <Text as="h2" variant="title3" id={titleId}>Edit pickup note</Text>
          <label htmlFor={fieldId}><Text variant="inherit" color="inherit">Pickup note</Text></label>
          <TextField id={fieldId} value={draft} onChange={setDraft} />
          <Text as="p">Save your note or cancel to keep the previous one.</Text>
          <div className="sheet-actions">
            <Button aria-label="Cancel" variant="plain" type="button" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button aria-label="Save note" variant="plain" type="submit" disabled={!draft.trim()}>
              Save note
            </Button>
          </div>
        </form>
      </Sheet>
    </div>
  )
}
