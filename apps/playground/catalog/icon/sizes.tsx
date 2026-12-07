"use client"

import "@liquidify/react/styles.css"
import { Icon, Text } from "@liquidify/react"
export default function BookmarkSizes() {
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
      {(["small", "regular", "large"] as const).map((size) => (
        <div key={size} style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "var(--lq-space-8)" }}>
          <Icon name="bookmark" size={size} />
          <Text>{size}</Text>
        </div>
      ))}
    </div>
  )
}
