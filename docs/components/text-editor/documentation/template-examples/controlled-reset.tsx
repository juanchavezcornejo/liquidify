import { useId, useState } from "react"
import { Button } from "@liquidify/react/button"
import { TextEditor } from "@liquidify/react/text-editor"
import "@liquidify/react/styles.css"
import "./styles.css"

const initialNotes = "Bring the latest prototype to the review."

export default function Example() {
  const id = useId()
  const [notes, setNotes] = useState(initialNotes)

  return (
    <form data-doc-example className="docs-text-editor-example" onReset={() => setNotes(initialNotes)}>
      <div className="docs-text-editor-group">
        <label htmlFor={id}>Review notes</label>
        <TextEditor id={id} value={notes} onChange={setNotes} minLines={3} maxLines={6} />
      </div>
      <p className="docs-text-editor-preview">Draft preview: {notes || "No notes entered"}</p>
      <div className="docs-text-editor-actions">
        <Button variant="plain" type="reset" aria-label="Restore review notes">Restore review notes</Button>
      </div>
    </form>
  )
}
