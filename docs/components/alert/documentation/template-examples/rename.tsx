import { Text } from "@liquidify/react/text"
import { useId, useState } from "react"
import { Alert } from "@liquidify/react/alert"
import { Button } from "@liquidify/react/button"
import { TextField } from "@liquidify/react/text-field"
import "@liquidify/react/styles.css"
import "./rename.css"

export default function RenameCollection() {
  const fieldId = useId()
  const errorId = useId()
  const [name, setName] = useState("Field recordings")
  const [draft, setDraft] = useState(name)
  const [open, setOpen] = useState(true)
  const [error, setError] = useState("")

  function beginRename() {
    setDraft(name)
    setError("")
    setOpen(true)
  }

  return (
    <div data-doc-example data-preview="overlay">
      <Text as="p" role="status">Collection name: {name}</Text>
      <Button aria-label="Rename collection" onClick={beginRename}>Rename collection</Button>
      <Alert
        open={open}
        onOpenChange={setOpen}
        title="Rename collection"
        message="The new name appears in your library."
        actions={[
          { id: "cancel", label: "Cancel", role: "cancel" },
          {
            id: "rename",
            label: "Rename",
            onClick: (event) => {
              if (!draft.trim()) {
                event.preventDefault()
                setError("Enter a collection name.")
                return
              }
              setName(draft.trim())
            },
          },
        ]}
      >
        <div className="collection-name-field">
          <label htmlFor={fieldId}><Text variant="inherit" color="inherit">Collection name</Text></label>
          <TextField
            id={fieldId}
            value={draft}
            onChange={(text) => { setDraft(text); setError("") }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
          />
          {error && <Text as="p" role="alert" id={errorId}>{error}</Text>}
        </div>
      </Alert>
    </div>
  )
}
