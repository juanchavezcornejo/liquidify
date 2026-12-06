"use client"

import "@liquidify/react/styles.css"
import { LabeledContent } from "@liquidify/react/labeled-content"
import { Text } from "@liquidify/react/text"
import { Toggle } from "@liquidify/react/toggle"
import { useId, useState } from "react"

export default function BackupPreference() {
  const labelId = useId()
  const [enabled, setEnabled] = useState(false)

  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
      <LabeledContent align="center" label={<Text id={labelId}>Automatic backups</Text>}>
        <Toggle variant="switch" size="regular" aria-labelledby={labelId} checked={enabled} onChange={setEnabled} />
      </LabeledContent>
    </div>
  )
}
