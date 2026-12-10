"use client"

import { LabeledContent, Text, Toggle, type ToggleProps } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

type PreviewProps = Pick<ToggleProps, "size" | "disabled" | "tint">

export default function MessagePreview({ size = "regular", disabled = false, tint = "green" }: PreviewProps) {
  const [visible, setVisible] = useState(true)

  return (
    <section aria-label="Notification preferences" style={{ display: "grid", gap: "var(--lq-space-12)" }}>
      <LabeledContent label="Show message preview" align="center">
        <Toggle
          aria-label="Show message preview"
          size={size}
          disabled={disabled}
          tint={tint}
          checked={visible}
          onChange={setVisible}
        />
      </LabeledContent>
      {visible && <Text as="p">The new trail map is ready for review.</Text>}
    </section>
  )
}
