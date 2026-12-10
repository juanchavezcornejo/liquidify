import { useId, useRef, useState } from "react"
import { Button } from "@liquidify/react/button"
import { Popover } from "@liquidify/react/popover"
import { Text } from "@liquidify/react/text"
import { TextField } from "@liquidify/react/text-field"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function Example() {
  const [open, setOpen] = useState(true)
  const [saved, setSaved] = useState("East pier")
  const [draft, setDraft] = useState("East pier at dawn")
  const trigger = useRef<HTMLButtonElement>(null)
  const titleId = useId()
  const fieldId = useId()

  function finish(save: boolean) {
    const nextTitle = save ? draft.trim() : saved
    if (save) setSaved(nextTitle)
    setDraft(nextTitle)
    setOpen(false)
    trigger.current?.focus()
  }

  return (
    <div className="popover-editor" data-doc-example="popover" data-preview="overlay">
      <div className="popover-record">
        <Text as="p" variant="caption">Audio guide · Track 04</Text>
        <Text as="p" variant="title2" role="status">{saved}</Text>
        <Popover
          open={open}
          onOpenChange={setOpen}
          aria-labelledby={titleId}
          align="start"
          trigger={<Button ref={trigger} aria-label="Edit title" variant="bordered">Edit title</Button>}
        >
          <form className="popover-body" onSubmit={event => {
            event.preventDefault()
            if (draft.trim()) finish(true)
          }}>
            <Text as="h3" id={titleId} variant="headline">Edit recording title</Text>
            <label htmlFor={fieldId}><Text variant="inherit" color="inherit">Draft title</Text></label>
            <TextField id={fieldId} value={draft} onChange={setDraft} />
            <div className="popover-actions">
              <Button type="submit" aria-label="Save" variant="bordered" disabled={!draft.trim()}>Save</Button>
              <Button type="button" aria-label="Cancel" variant="bordered" onClick={() => finish(false)}>Cancel</Button>
            </div>
          </form>
        </Popover>
      </div>
      <div className="popover-key">
        <Text as="p" variant="headline">Saved title and draft</Text>
        <Text as="p">The track keeps its saved title while you edit. Close with Escape, then reopen to resume the draft.</Text>
        <Text as="p">Save updates the track. Cancel restores the saved title in the field.</Text>
      </div>
    </div>
  )
}
