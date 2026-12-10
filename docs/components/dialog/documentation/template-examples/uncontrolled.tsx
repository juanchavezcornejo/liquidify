import { Text } from "@liquidify/react/text"
import { useState } from "react"
import { Button } from "@liquidify/react/button"
import { Dialog } from "@liquidify/react/dialog"
import "@liquidify/react/styles.css"
import "./preview.css"

export default function Example() {
  const [mounted, setMounted] = useState(false)
  const [result, setResult] = useState("No reminder shown.")

  return (
    <div className="dialog-example" data-doc-example data-preview="overlay">
      <Button aria-label="Show reminder" variant="bordered" onClick={() => setMounted(true)}>
        Show reminder
      </Button>
      <Text as="p" role="status">{result}</Text>
      {mounted && (
        <Dialog
          size="small"
          defaultOpen
          title="Your session expires soon"
          descriptionProps={{ color: "primary" }}
          description="Save your work before leaving this device."
          onOpenChange={(next) => {
            if (!next) {
              setMounted(false)
              setResult("Reminder closed.")
            }
          }}
          actions={[{ id: "understood", label: "Got it" }]}
        />
      )}
    </div>
  )
}
