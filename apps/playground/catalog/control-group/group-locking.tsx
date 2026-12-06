"use client"
import { Button, ControlGroup, Text } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

export default function LayerOrder() {
  const [locked, setLocked] = useState(false)
  const [level, setLevel] = useState(2)
  const lockAction = locked ? "Unlock layer" : "Lock layer"
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
      <ControlGroup label="Layer order" prominent tint="indigo" disabled={locked}>
        <Button
          type="button"
          aria-label="Move layer backward"
          disabled={level === 1}
          onClick={() => setLevel((current) => Math.max(1, current - 1))}
        >
          Backward
        </Button>
        <Button
          type="button"
          aria-label="Move layer forward"
          disabled={level === 3}
          onClick={() => setLevel((current) => Math.min(3, current + 1))}
        >
          Forward
        </Button>
      </ControlGroup>
      <Button type="button" variant="bordered" aria-label={lockAction} onClick={() => setLocked((value) => !value)}>
        {lockAction}
      </Button>
      <Text as="p" role="status">
        Layer {level} of 3 · {locked ? "Locked" : "Unlocked"}
      </Text>
    </div>
  )
}
