"use client"

import "@liquidify/react/styles.css"

import { AppBar, Button, Text } from "@liquidify/react"
import { useState } from "react"

export default function RecordingQueue({
  placement = "top",
  gap = "compact",
}: {
  placement?: "top" | "bottom"
  gap?: "compact" | "regular"
}) {
  const [take, setTake] = useState(1)
  return (
    <div style={{ position: "relative", minBlockSize: "10rem" }}>
      <AppBar
        placement={placement}
        style={{ insetInline: 0, ...(placement === "top" ? { insetBlockStart: 0 } : { insetBlockEnd: 0 }) }}
        gap={gap}
        aria-label="Recording queue"
        slots={{
          start: (
            <Button aria-label="Previous" disabled={take === 1} onClick={() => setTake(take - 1)}>
              Previous
            </Button>
          ),
          center: <Text role="status">Take {take}</Text>,
          end: (
            <Button aria-label="Next" onClick={() => setTake(take + 1)}>
              Next
            </Button>
          ),
        }}
      />
    </div>
  )
}
