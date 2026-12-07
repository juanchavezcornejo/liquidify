import { Text } from "@liquidify/react/text"
import { useState } from "react"
import { Button } from "@liquidify/react/button"
import { Dialog } from "@liquidify/react/dialog"
import "@liquidify/react/styles.css"
import "./preview.css"

export default function Example() {
  const [open, setOpen] = useState(false)
  const [result, setResult] = useState("No export started.")

  return (
    <div className="dialog-example" data-doc-example data-preview="overlay">
      <Button aria-label="Choose export format" variant="bordered" onClick={() => setOpen(true)}>
        Choose export format
      </Button>
      <Text as="p" role="status">{result}</Text>
      <Dialog
        size="small"
        title="Export the project"
        open={open}
        onOpenChange={setOpen}
        actions={[
          { id: "pdf", label: "Export PDF", onClick: () => setResult("PDF export requested.") },
          { id: "images", label: "Export images", onClick: () => setResult("Image export requested.") },
          { id: "cancel", label: "Cancel", role: "cancel" },
        ]}
      >
        <Text as="p">Choose PDF for one document, or images for a separate file per page.</Text>
      </Dialog>
    </div>
  )
}
