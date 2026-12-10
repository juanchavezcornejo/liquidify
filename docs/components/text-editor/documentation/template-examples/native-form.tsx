import { Text } from "@liquidify/react/text"
import { useId, useState, type FormEvent } from "react"
import { Button } from "@liquidify/react/button"
import { TextEditor } from "@liquidify/react/text-editor"
import "@liquidify/react/styles.css"
import "./styles.css"

export default function Example() {
  const id = useId()
  const [submitted, setSubmitted] = useState<string | null>(null)

  function readNotes(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setSubmitted(String(data.get("notes") ?? ""))
  }

  return (
    <div data-doc-example className="docs-text-editor-example">
      <form className="docs-text-editor-group" onSubmit={readNotes}>
        <label htmlFor={id}><Text variant="inherit" color="inherit">Meeting notes</Text></label>
        <TextEditor
          id={id}
          name="notes"
          defaultValue="Decide on the next milestone."
          minLines={3}
          maxLines={6}
          aria-describedby={`${id}-help`}
        />
        <Text as="p" id={`${id}-help`}>Keep decisions and next steps together. Enter starts a new line.</Text>
        <div className="docs-text-editor-actions">
          <Button variant="plain" type="submit" aria-label="Read form data">Read form data</Button>
          <Button variant="plain" type="reset" aria-label="Reset notes">Reset notes</Button>
        </div>
      </form>
      <output>
        <Text variant="inherit" color="inherit">{submitted === null ? "Edit the notes, then read their form value."
          : submitted === "" ? "The submitted notes were empty."
          : `Form value: ${submitted}`}</Text>
      </output>
    </div>
  )
}
