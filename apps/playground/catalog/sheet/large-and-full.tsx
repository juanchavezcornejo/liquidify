"use client"

import { Button, Sheet, Text } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

export default function MuseumPass() {
  const [detent, setDetent] = useState<"large" | "full">("large")
  const [open, setOpen] = useState(false)

  function showPass(size: "large" | "full") {
    setDetent(size)
    setOpen(true)
  }

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--lq-space-8)" }}>
      <Button aria-label="Large" onClick={() => showPass("large")}>
        Large
      </Button>
      <Button aria-label="Full" onClick={() => showPass("full")}>
        Full
      </Button>
      <Sheet aria-label="Museum pass" open={open} onOpenChange={setOpen} detents={[detent]}>
        <div style={{ display: "grid", justifyItems: "center", gap: "var(--lq-space-12)" }}>
          <Text as="h2" variant="title3">
            Museum pass
          </Text>
          <Text as="p">Admit two at the north entrance.</Text>
          <Button aria-label="Close" variant="plain" onClick={() => setOpen(false)}>
            Close
          </Button>
        </div>
      </Sheet>
    </div>
  )
}
