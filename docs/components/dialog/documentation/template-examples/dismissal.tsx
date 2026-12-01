import { useState } from "react"
import { Button } from "@liquidify/react/button"
import { Dialog } from "@liquidify/react/dialog"
import "@liquidify/react/styles.css"
import "./preview.css"

export default function Example() {
  const [open, setOpen] = useState(false)
  const [dismissible, setDismissible] = useState(true)

  return (
    <div className="dialog-example" data-doc-example data-preview="overlay">
      <div className="dialog-example-actions">
        <Button
          aria-label="Allow dismissal"
          variant="bordered"
          onClick={() => {
            setDismissible(true)
            setOpen(true)
          }}
        >
          Allow dismissal
        </Button>
        <Button
          aria-label="Require an action"
          variant="bordered"
          onClick={() => {
            setDismissible(false)
            setOpen(true)
          }}
        >
          Require an action
        </Button>
      </div>
      <Dialog
        size="small"
        title="Leave the workspace?"
        descriptionProps={{ color: "primary" }}
        description={
          dismissible
            ? "Try Escape, clicking outside, or choosing an action."
            : "Escape and outside clicks stay here. Choose an action to close."
        }
        dismissible={dismissible}
        open={open}
        onOpenChange={setOpen}
        actions={[
          { id: "stay", label: "Stay here", role: "cancel" },
          { id: "leave", label: "Leave workspace" },
        ]}
      />
    </div>
  )
}
