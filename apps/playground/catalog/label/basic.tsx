"use client"

import "@liquidify/react/styles.css"
import { Icon } from "@liquidify/react/icon"
import { Label } from "@liquidify/react/label"

export default function Favorites({ title = "Favorites" }: { title?: string }) {
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
      <Label title={title} icon={<Icon name="bookmark" size="regular" />} />
    </div>
  )
}
