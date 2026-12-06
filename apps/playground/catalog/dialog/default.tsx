"use client"

import { Button, Dialog, type DialogProps, Text } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

export default function DeleteDraft({ size = "small" }: Pick<DialogProps, "size"> = {}) {
  const [open, setOpen] = useState(false)
  const [result, setResult] = useState("Your draft is kept.")
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-16)", justifyItems: "start" }}>
      <Button aria-label="Delete draft" onClick={() => setOpen(true)}>
        Delete draft
      </Button>
      <Text as="p" role="status">
        {result}
      </Text>
      <Dialog
        title="Delete this draft?"
        description="This draft will be permanently removed."
        size={size}
        open={open}
        onOpenChange={setOpen}
        actions={[
          { id: "keep", label: "Keep draft", role: "cancel" },
          { id: "delete", label: "Delete draft", role: "destructive", onClick: () => setResult("Draft deleted.") },
        ]}
      />
    </div>
  )
}
