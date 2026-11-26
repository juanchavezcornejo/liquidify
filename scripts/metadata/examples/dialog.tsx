import { useState } from "react"
import { Button } from "@liquidify/react/button"
import { Dialog } from "@liquidify/react/dialog"
import "@liquidify/react/styles.css"
export function ReviewDialog() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button aria-label="Review changes" variant="borderedProminent" tint="indigo" onClick={() => setOpen(true)}>
        Review changes
      </Button>
      <Dialog
        title="Review changes"
        description="Confirm your selection."
        open={open}
        onOpenChange={setOpen}
        actions={[
          { id: "cancel", label: "Cancel", role: "cancel" },
          { id: "confirm", label: "Confirm" },
        ]}
      />
    </>
  )
}
