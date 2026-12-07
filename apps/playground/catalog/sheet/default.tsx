"use client"

import { Button, Sheet, Text } from "@liquidify/react"
import { useId, useState } from "react"
import "@liquidify/react/styles.css"

const percent = new Intl.NumberFormat("en", { style: "percent" })

export default function TicketDetails({ title = "Item details" }: { title?: string } = {}) {
  const titleId = useId()
  const [open, setOpen] = useState(false)

  return (
    <div style={{ display: "grid", justifyItems: "start", alignContent: "start", gap: "var(--lq-space-12)" }}>
      <Text as="p" variant="headline">
        Museum pass
      </Text>
      <Button aria-label="Show details" variant="plain" onClick={() => setOpen(true)}>
        Show details
      </Button>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        aria-labelledby={titleId}
        detents={["medium", { fraction: 0.75 }, "large"]}
        resizeLabel="Resize details"
        getResizeValueText={(vh) => `Sheet height is ${percent.format(vh / 100)} of the viewport.`}
      >
        <div
          style={{
            display: "grid",
            justifyItems: "start",
            alignContent: "start",
            gap: "var(--lq-space-12)",
            maxInlineSize: "36ch",
          }}
        >
          <Text as="h2" variant="title3" id={titleId}>
            {title}
          </Text>
          <Text as="p">Museum pass for two. Collect your tickets at the north entrance.</Text>
          <Text as="p">Bring your booking reference and arrive before the last entry at 4 pm.</Text>
          <Button aria-label="Close details" variant="plain" onClick={() => setOpen(false)}>
            Close
          </Button>
        </div>
      </Sheet>
    </div>
  )
}
