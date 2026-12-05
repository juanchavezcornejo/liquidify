import { Text } from "@liquidify/react/text"
import { useId, useState, type FormEvent } from "react"
import { Button } from "@liquidify/react/button"
import { TextField } from "@liquidify/react/text-field"
import "@liquidify/react/styles.css"
import "./tasks.css"

export default function SaveTitle() {
  const titleId = useId()
  const [title, setTitle] = useState("Harbor study")
  const [savedTitle, setSavedTitle] = useState("")
  const [saving, setSaving] = useState(false)

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextTitle = title.trim()
    if (saving || !nextTitle) return
    setSaving(true)
    // Simulate a request. The saved title lives only in this example.
    await new Promise(resolve => setTimeout(resolve, 900))
    setSavedTitle(nextTitle)
    setSaving(false)
  }

  return (
    <form data-doc-example className="button-task" onSubmit={save}>
      <label htmlFor={titleId}><Text variant="inherit" color="inherit">Study title</Text></label>
      <TextField id={titleId} value={title} onChange={setTitle} />
      <Button
        type="submit"
        variant="borderedProminent"
        aria-label="Save title"
        disabled={!title.trim() && !saving}
        loading={saving}
        loadingLabel="Saving title"
      >
        Save title
      </Button>
      <Text as="p" role="status">{saving ? "Saving…" : savedTitle ? `Saved title: ${savedTitle}` : "No title saved yet."}</Text>
    </form>
  )
}
