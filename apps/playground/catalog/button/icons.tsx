"use client"

import { Button, Icon, Text } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

export default function TaskList() {
  const [completed, setCompleted] = useState(false)
  const [details, setDetails] = useState(false)
  return (
    <section
      aria-label="Trail map review"
      style={{ display: "grid", justifyItems: "start", gap: "var(--lq-space-12)" }}
    >
      <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "var(--lq-space-8)" }}>
        <Button
          variant="bordered"
          aria-label="Mark complete"
          leadingIcon={<Icon name="checkmark" />}
          disabled={completed}
          onClick={() => setCompleted(true)}
        >
          Mark complete
        </Button>
        <Button
          variant="bordered"
          aria-label="Show task details"
          leadingIcon={<Icon name="list-bullet" />}
          onClick={() => setDetails(true)}
        />
      </div>
      <Text as="p" role="status">
        {completed ? "Review complete." : "Review pending."}
      </Text>
      {details && <Text as="p">Review the shoreline labels on the trail map.</Text>}
    </section>
  )
}
