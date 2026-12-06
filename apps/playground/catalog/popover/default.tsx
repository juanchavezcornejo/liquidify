"use client"

import { Button } from "@liquidify/react/button"
import { Popover } from "@liquidify/react/popover"
import { Text } from "@liquidify/react/text"
import { useId } from "react"
import "@liquidify/react/styles.css"

export default function Example({ align = "start" }: { align?: "start" | "center" | "end" } = {}) {
  const titleId = useId()
  return (
    <div style={{ display: "grid", justifyItems: "start", alignContent: "start", gap: "var(--lq-space-12)" }}>
      <Text as="p">Audio guide · Track 04</Text>
      <Popover
        aria-labelledby={titleId}
        align={align}
        trigger={
          <Button aria-label="Show details" variant="bordered">
            Show details
          </Button>
        }
      >
        <div
          style={{
            display: "grid",
            justifyItems: "start",
            alignContent: "start",
            gap: "var(--lq-space-12)",
            maxInlineSize: "32ch",
          }}
        >
          <Text as="h3" variant="headline" id={titleId}>
            Recording details
          </Text>
          <Text as="p">Recorded at the east pier at dawn. Duration: 2 minutes.</Text>
        </div>
      </Popover>
    </div>
  )
}
