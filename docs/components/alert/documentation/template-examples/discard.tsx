import { Text } from "@liquidify/react/text"
import { useState } from "react"
import { Alert } from "@liquidify/react/alert"
import { Button } from "@liquidify/react/button"
import "@liquidify/react/styles.css"

export default function DiscardTake() {
  const [open, setOpen] = useState(false)
  const [hasTake, setHasTake] = useState(true)

  return (
    <div data-doc-example data-preview="overlay">
      <Text as="p" role="status">{hasTake ? "An unsaved take is ready to review." : "The unsaved take was discarded."}</Text>
      {hasTake ? (
        <Button aria-label="Discard take" onClick={() => setOpen(true)}>Discard take</Button>
      ) : (
        <Button aria-label="Record another take" onClick={() => setHasTake(true)}>Record another take</Button>
      )}
      <Alert
        open={open}
        onOpenChange={setOpen}
        title="Discard this take?"
        message="The recording has no saved copy."
        actions={[
          { id: "keep", label: "Keep take", role: "cancel" },
          { id: "discard", label: "Discard take", role: "destructive", onClick: () => setHasTake(false) },
        ]}
      />
    </div>
  )
}
