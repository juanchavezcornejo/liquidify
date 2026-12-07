import { Text } from "@liquidify/react/text"
import { TextField } from "@liquidify/react/text-field"
import { Button } from "@liquidify/react/button"
import { useId, useState } from "react"
import { ContextMenu } from "@liquidify/react/context-menu"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"
export default function Example() {
  const titleId = useId()
  const [draft, setDraft] = useState("Travel notes"),
    [saved, setSaved] = useState("No draft saved yet.")
  return (
    <div className="context-example" data-doc-example data-preview="overlay">
      <form
        onSubmit={(event) => {
          event.preventDefault()
          setSaved(`Saved: ${draft}`)
        }}
      >
        <ContextMenu
          aria-label="Draft actions"
          items={[
            {
              id: "duplicate",
              label: "Duplicate draft",
              onClick: () => setDraft((value) => `${value} (copy)`),
            },
          ]}
        >
          <div className="context-card context-draft">
            <label htmlFor={titleId}><Text variant="inherit" color="inherit">Draft title</Text></label>
            <TextField id={titleId} name="title" value={draft} onChange={setDraft} />
            <Button variant="plain" type="submit" aria-label="Save draft">
              Save draft
            </Button>
          </div>
        </ContextMenu>
      </form>
      <Text as="p" role="status">{saved}</Text>
    </div>
  )
}
