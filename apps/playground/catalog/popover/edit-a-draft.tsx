"use client"

import { Button } from "@liquidify/react/button"
import { Popover } from "@liquidify/react/popover"
import { Text } from "@liquidify/react/text"
import { TextField } from "@liquidify/react/text-field"
import { useId, useRef, useState } from "react"
import "@liquidify/react/styles.css"

export default function Example() {
  const [open, setOpen] = useState(false)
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
    <div style={{ display: "grid", justifyItems: "start", alignContent: "start", gap: "var(--lq-space-12)" }}>
      <div style={{ display: "grid", justifyItems: "start", alignContent: "start", gap: "var(--lq-space-12)" }}>
        <Text as="p" variant="caption">
          Audio guide · Track 04
        </Text>
        <Text as="p" variant="title2" role="status">
          {saved}
        </Text>
        <Popover
          open={open}
          onOpenChange={setOpen}
          aria-labelledby={titleId}
          align="start"
          trigger={
            <Button ref={trigger} aria-label="Edit title" variant="bordered">
              Edit title
            </Button>
          }
        >
          <form
            style={{
              display: "grid",
              justifyItems: "start",
              alignContent: "start",
              gap: "var(--lq-space-12)",
              maxInlineSize: "32ch",
            }}
            onSubmit={(event) => {
              event.preventDefault()
              if (draft.trim()) finish(true)
            }}
          >
            <Text as="h3" id={titleId} variant="headline">
              Edit recording title
            </Text>
            <label htmlFor={fieldId}>
              <Text>Draft title</Text>
            </label>
            <TextField id={fieldId} value={draft} onChange={setDraft} />
            <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--lq-space-8)" }}>
              <Button type="submit" aria-label="Save" variant="bordered" disabled={!draft.trim()}>
                Save
              </Button>
              <Button type="button" aria-label="Cancel" variant="bordered" onClick={() => finish(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </Popover>
      </div>
      <div style={{ display: "grid", justifyItems: "start", alignContent: "start", gap: "var(--lq-space-12)" }}>
        <Text as="p" variant="headline">
          Saved title and draft
        </Text>
        <Text as="p">
          The track keeps its saved title while you edit. Close with Escape, then reopen to resume the draft.
        </Text>
        <Text as="p">Save updates the track. Cancel restores the saved title in the field.</Text>
      </div>
    </div>
  )
}
