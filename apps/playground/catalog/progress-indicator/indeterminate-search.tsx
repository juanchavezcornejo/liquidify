"use client"

import { Button } from "@liquidify/react/button"
import { ProgressIndicator } from "@liquidify/react/progress-indicator"
import { Text } from "@liquidify/react/text"
import { useState } from "react"
import "@liquidify/react/styles.css"

export default function Example() {
  const [found, setFound] = useState(false)
  const task = "Finding audio inputs"
  const action = found ? "Search again" : "Simulate device response"

  return (
    <div style={{ display: "grid", justifyItems: "start", alignContent: "start", gap: "var(--lq-space-12)" }}>
      {found ? null : (
        <ProgressIndicator aria-label={task} size="small" labelProps={{ color: "primary" }}>
          {task}
        </ProgressIndicator>
      )}
      <Text as="p" role="status">
        {found ? "Studio microphone found." : ""}
      </Text>
      <Button type="button" variant="bordered" aria-label={action} onClick={() => setFound(!found)}>
        {action}
      </Button>
    </div>
  )
}
