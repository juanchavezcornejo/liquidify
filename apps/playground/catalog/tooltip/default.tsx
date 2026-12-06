"use client"

import { Button } from "@liquidify/react/button"
import { Text } from "@liquidify/react/text"
import { Tooltip } from "@liquidify/react/tooltip"
import { useState } from "react"
import "@liquidify/react/styles.css"

export default function DuplicateReport({
  placement = "bottom",
}: {
  placement?: "bottom" | "top" | "left" | "right"
} = {}) {
  const [count, setCount] = useState(1)

  return (
    <div style={{ display: "grid", justifyItems: "start", alignContent: "start", gap: "var(--lq-space-12)" }}>
      <Text weight="semibold">Quarterly report</Text>
      <Tooltip
        label="Create a copy in this folder"
        placement={placement}
        trigger={
          <Button aria-label="Duplicate" variant="plain" onClick={() => setCount((previous) => previous + 1)}>
            Duplicate
          </Button>
        }
      />
      <Text as="p" role="status">
        Reports in this folder: {count}
      </Text>
    </div>
  )
}
