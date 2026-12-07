"use client"

import { SegmentedControl, Text } from "@liquidify/react"
import { useId, useState } from "react"
import "@liquidify/react/styles.css"

export default function ReviewQueue({ disabled = false }: { disabled?: boolean } = {}) {
  const label = useId()
  const [queue, setQueue] = useState("open")
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
      <div style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
        <Text as="h2" variant="headline" id={label}>
          Review queue
        </Text>
        <SegmentedControl
          disabled={disabled}
          labelProps={{ color: "primary" }}
          aria-labelledby={label}
          value={queue}
          onChange={setQueue}
        >
          <SegmentedControl.Item key="open" value="open">
            Open
          </SegmentedControl.Item>
          <SegmentedControl.Item key="resolved" value="resolved">
            Resolved
          </SegmentedControl.Item>
        </SegmentedControl>
        <Text as="p">
          {queue === "open" ? "2 open reviews · Cover proof and index" : "1 resolved review · Page numbering"}
        </Text>
      </div>
    </div>
  )
}
