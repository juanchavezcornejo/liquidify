import { Text } from "@liquidify/react/text"
import { useState } from "react"
import { Button } from "@liquidify/react/button"
import { Dialog, type DialogSize } from "@liquidify/react/dialog"
import "@liquidify/react/styles.css"
import "./preview.css"

export default function Example() {
  const [size, setSize] = useState<DialogSize>("regular")
  const [open, setOpen] = useState(false)
  const sizes = ["small", "regular", "large"] as const

  return (
    <div className="dialog-example" data-doc-example data-preview="overlay">
      <div className="dialog-example-actions">
        {sizes.map((value) => (
          <Button
            aria-label={value}
            key={value}
            variant="bordered"
            onClick={() => {
              setSize(value)
              setOpen(true)
            }}
          >
            {value}
          </Button>
        ))}
      </div>
      <Text as="p">Open a size to compare the same content.</Text>
      <Dialog
        title="Review the export"
        descriptionProps={{ color: "primary" }}
        description="Your export includes the current project and its attachments."
        size={size}
        open={open}
        onOpenChange={setOpen}
        actions={[{ id: "close", label: "Close preview", role: "cancel" }]}
      />
    </div>
  )
}
