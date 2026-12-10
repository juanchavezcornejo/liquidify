import { useId, useState } from "react"
import { Button } from "@liquidify/react/button"
import { Dialog } from "@liquidify/react/dialog"
import { TextField } from "@liquidify/react/text-field"
import "@liquidify/react/styles.css"
import "./preview.css"

export default function Example() {
  const nameId = useId()
  const hintId = useId()
  const [open, setOpen] = useState(true)
  const [name, setName] = useState("Untitled project")
  const [result, setResult] = useState("No project created.")

  return (
    <div className="dialog-example" data-doc-example data-capture-isolate="[role=dialog]" data-preview="overlay">
      <Button
        aria-label="New project"
        variant="bordered"
        onClick={() => {
          setName("Untitled project")
          setOpen(true)
        }}
      >
        New project
      </Button>
      <p role="status">{result}</p>
      <Dialog
        title="Create a project"
        size="small"
        descriptionProps={{ color: "primary" }}
        description="Choose a name you can recognize later."
        open={open}
        onOpenChange={setOpen}
        actions={[
          { id: "cancel", label: "Cancel", role: "cancel" },
          {
            id: "create",
            label: "Create project",
            disabled: !name.trim(),
            onClick: () => setResult(`Created ${name.trim()}.`),
          },
        ]}
      >
        <div className="dialog-example-field">
          <label htmlFor={nameId}>Project name</label>
          <TextField id={nameId} value={name} onChange={setName} aria-describedby={hintId} />
          <p id={hintId} className="dialog-example-hint">
            Enter a name to enable Create project.
          </p>
        </div>
      </Dialog>
    </div>
  )
}
