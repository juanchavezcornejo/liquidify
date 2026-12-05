import { Text } from "@liquidify/react/text"
import { useRef, useState } from "react"
import { Link, TextField } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"
export default function Example() {
  const input = useRef<HTMLInputElement>(null)
  const submit = useRef<HTMLButtonElement>(null)
  const [saved, setSaved] = useState("")
  return (
    <div data-doc-example="link" className="link-example">
      <form
        id="link-draft-form"
        onSubmit={(event) => {
          event.preventDefault()
          setSaved(String(new FormData(event.currentTarget).get("draft")))
        }}
        onReset={() => setSaved("")}
      >
        <label htmlFor="link-draft"><Text variant="inherit" color="inherit">Reading-list title</Text></label>
        <TextField
          id="link-draft"
          ref={input}
          name="draft"
          required
          defaultValue="Weekend reading"
          aria-label="Reading-list title"
        />
        <div className="link-example-row">
          <Link
            variant="bordered"
            type="submit"
            name="operation"
            value="save"
            ref={submit}
            aria-label="Save reading list"
          >
            Save reading list
          </Link>
          <Link tint="indigo" type="reset" aria-label="Reset reading list">
            Reset reading list
          </Link>
          <Link variant="bordered" aria-label="Focus title" onClick={() => input.current?.focus()}>
            Focus title
          </Link>
          <Link tint="indigo" aria-label="Focus save button" onClick={() => submit.current?.focus()}>
            Focus save button
          </Link>
        </div>
      </form>
      <Link variant="bordered" type="submit" form="link-draft-form" aria-label="Save from outside the form">
        Save from outside the form
      </Link>
      <Text as="p" role="status">{saved ? `Saved: ${saved}` : "No submission yet."}</Text>
    </div>
  )
}
