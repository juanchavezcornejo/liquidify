import { Text } from "@liquidify/react/text"
import { useState } from "react"
import { Button } from "@liquidify/react/button"
import { Dialog } from "@liquidify/react/dialog"
import "@liquidify/react/styles.css"
import "./preview.css"

export default function Example() {
  const [open, setOpen] = useState(false)
  const [result, setResult] = useState("Your draft is kept.")

  return (
    <div className="dialog-example" data-doc-example data-preview="overlay">
      <Button aria-label="Delete draft" variant="bordered" onClick={() => setOpen(true)}>
        Delete draft
      </Button>
      <Text as="p" role="status">{result}</Text>
      <Dialog
        size="small"
        title="Delete this draft?"
        descriptionProps={{ color: "primary" }}
        description="This draft will be permanently removed. You cannot undo this action."
        open={open}
        onOpenChange={setOpen}
        actions={[
          { id: "keep", label: "Keep draft", role: "cancel" },
          {
            id: "delete",
            label: "Delete draft",
            role: "destructive",
            onClick: () => setResult("Draft deleted."),
          },
        ]}
      />
    </div>
  )
}
