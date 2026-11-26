import { useState } from "react"
import { Button, Dialog } from "@liquidify/react"

export default function Example() {
  const [open, setOpen] = useState(false)
  const [result, setResult] = useState("Draft kept")
  return (
    <div data-doc-example data-preview="overlay">
      <Button aria-label="Delete draft" variant="bordered" onClick={() => setOpen(true)}>
        Delete draft
      </Button>
      <p role="status">{result}</p>
      <Dialog
        title="Delete this draft?"
        description="This draft will be removed from this device."
        open={open}
        onOpenChange={setOpen}
        actions={[
          { id: "cancel", label: "Keep draft", role: "cancel" },
          {
            id: "delete",
            label: "Delete draft",
            role: "destructive",
            onClick: () => setResult("Draft deleted"),
          },
        ]}
      />
    </div>
  )
}
