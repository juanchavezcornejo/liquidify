import { useState } from "react"
import { Button, TextField, Dialog } from "@liquidify/react"

export default function Example() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("Untitled project")
  const [saved, setSaved] = useState("No project created")
  return (
    <div data-doc-example data-preview="overlay">
      <Button aria-label="New project" onClick={() => setOpen(true)} variant="bordered">
        New project
      </Button>
      <p role="status">{saved}</p>
      <Dialog
        title="Create a project"
        description="Choose a name you can recognize later."
        open={open}
        onOpenChange={setOpen}
        actions={[
          { id: "cancel", label: "Cancel", role: "cancel" },
          {
            id: "create",
            label: "Create project",
            disabled: !name.trim(),
            onClick: () => setSaved(`Created ${name}`),
          },
        ]}
      >
        <div className="example-field">
          <label htmlFor="dialog-project">Project name</label>
          <TextField id="dialog-project" value={name} onChange={setName} />
        </div>
      </Dialog>
    </div>
  )
}
