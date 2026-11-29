import { useId, useState } from "react"
import { TextEditor } from "@liquidify/react/text-editor"
import { Button } from "@liquidify/react/button"
import "@liquidify/react/styles.css"
import "./styles.css"

export default function Example() {
  const id = useId()
  const [saved, setSaved] = useState("")
  return <div data-doc-example className="docs-text-editor-example">
    <form className="docs-text-editor-group" onSubmit={(event) => {
      event.preventDefault()
      setSaved(String(new FormData(event.currentTarget).get("notes") ?? ""))
    }}>
      <label htmlFor={id}>Meeting notes</label>
      <TextEditor id={id} name="notes" defaultValue="Decide on the next milestone." minLines={3} maxLines={6} aria-describedby={`${id}-help`} />
      <p id={`${id}-help`}>Keep decisions and next steps together. Enter starts a new line.</p>
      <div className="docs-text-editor-actions">
        <Button type="submit" aria-label="Read form data">Read form data</Button>
        <Button type="reset" aria-label="Reset notes">Reset notes</Button>
      </div>
    </form>
    <output aria-live="polite">{saved ? `Form value: ${saved}` : "Edit the notes, then read their form value."}</output>
  </div>
}
