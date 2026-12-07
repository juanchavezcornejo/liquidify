import { Text } from "@liquidify/react/text"
import { Button } from "@liquidify/react/button"
import { Dialog } from "@liquidify/react/dialog"
import { TextField } from "@liquidify/react/text-field"
import { useId, useRef, useState } from "react"
import "@liquidify/react/styles.css"
import "./preview.css"

export default function Example() {
  const nameId = useId()
  const hintId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("Untitled project")
  const [error, setError] = useState("")
  const [result, setResult] = useState("No project created.")

  function startProject() {
    setName("Untitled project")
    setError("")
    setOpen(true)
  }

  return (
    <div className="dialog-example" data-doc-example data-preview="overlay">
      <Button aria-label="New project" variant="bordered" onClick={startProject}>
        New project
      </Button>
      <Text as="p" role="status">{result}</Text>
      <Dialog
        size="small"
        title="Create a project"
        description="Choose a name you can recognize later."
        descriptionProps={{ color: "primary" }}
        open={open}
        onOpenChange={setOpen}
        actions={[
          { id: "cancel", label: "Cancel", role: "cancel" },
          {
            id: "create",
            label: "Create project",
            disabled: !name.trim(),
            onClick: (event) => {
              const projectName = name.trim()
              if (projectName.toLowerCase() === "archive") {
                event.preventDefault()
                setError("Archive is already in use. Choose a different name.")
                inputRef.current?.focus()
                return
              }
              setResult(`Created ${projectName}.`)
            },
          },
        ]}
      >
        <div className="dialog-example-field">
          <label htmlFor={nameId}><Text variant="inherit" color="inherit">Project name</Text></label>
          <TextField
            id={nameId}
            ref={inputRef}
            value={name}
            onChange={(next) => {
              setName(next)
              setError("")
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={hintId}
          />
          <Text as="p" id={hintId} aria-live="polite">
            {error || "Enter a unique name. Try Archive to check a name already in use."}
          </Text>
        </div>
      </Dialog>
    </div>
  )
}
